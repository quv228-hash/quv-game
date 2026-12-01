import { seaProvinces } from '../src/game/data/board.js';
import { randomBytes } from 'node:crypto';
import { countries } from '../src/game/data/countries.js';
import { createGame, gameReducer, hasOverLimit } from '../src/game/state/gameReducer.js';
import { clearedSelection } from '../src/game/state/selection.js';
import { executeTurn } from '../src/game/rules/executeTurn.js';
import provinces from '../src/map/provinces.json' with { type: 'json' };

const playable = countries.filter(country => country.color !== 'none');
const orderChoices = new Set(['hold', 'move', 'support', 'support-hold', 'support-attack']);
const provinceIds = new Set();

function addProvinces(nodes) {
  for (const node of nodes) {
    if (node.id === 'useless') continue;
    if (node.children) addProvinces(node.children);
    else provinceIds.add(node.id);
  }
}
addProvinces(provinces);

/** Ошибка запроса, сообщение которой можно показать игроку. */
export class RoomError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

function validateCapacity(capacity) {
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > playable.length) {
    throw new RoomError('Выберите от 1 до 7 игроков.');
  }
}

/** Первый вошедший игрок остаётся ведущим после перезапуска сервера. */
function isHost(room, token) {
  return Object.keys(room.players)[0] === token;
}

/** Меняет размер комнаты и просит игроков заново подтвердить готовность. */
function changeCapacity(room, token, capacity) {
  if (!isHost(room, token)) throw new RoomError('Менять число игроков может только ведущий.', 403);
  validateCapacity(capacity);
  const players = Object.values(room.players);
  if (capacity < players.length) {
    throw new RoomError('Число мест не может быть меньше количества игроков в комнате.', 409);
  }
  if (capacity === room.capacity) return;
  room.capacity = capacity;
  for (const player of players) player.ready = false;
}

/** Создаёт лобби и первый приватный ключ игрока. */
export function createRoom(capacity, color) {
  validateCapacity(capacity);

  const room = {
    code: randomBytes(5).toString('hex').toUpperCase(),
    capacity,
    position: createGame().position,
    players: {},
    status: '',
  };
  return { room, token: joinRoom(room, room.code, color) };
}

function checkRoomCode(room, code) {
  if (!room || code !== room.code) throw new RoomError('Комната с таким кодом не найдена.', 404);
}

/** Возвращает причины недоступности стран для формы входа по коду. */
export function readLobby(room, code) {
  checkRoomCode(room, code);
  const owners = new Set(Object.values(room.position.regionOwners));
  const taken = new Set(Object.values(room.players).map(player => player.color));
  return {
    countries: playable.map(({ color }) => ({
      color,
      unavailable: !owners.has(color) ? 'нет территорий' : taken.has(color) ? 'занята' : null,
    })),
  };
}

/** Закрепляет свободную страну за новой сессией. */
export function joinRoom(room, code, color) {
  checkRoomCode(room, code);
  const country = playable.find(item => item.color === color);
  if (!country) throw new RoomError('Выберите страну.');
  if (!Object.values(room.position.regionOwners).includes(color)) {
    throw new RoomError('У этой страны нет территорий. Выберите другую страну.', 409);
  }
  const players = Object.values(room.players);
  if (players.some(player => player.color === color)) throw new RoomError('Эта страна уже занята.', 409);
  if (players.length >= room.capacity) throw new RoomError('Все места в комнате заняты.', 409);
  const token = randomBytes(32).toString('hex');
  room.players[token] = { color, ready: false, orders: {} };
  return token;
}

/** Возвращает общую позицию и только собственные приказы игрока. */
export function readRoom(room, token) {
  const player = getPlayer(room, token);
  const players = Object.values(room.players).map(({ color, ready }) => ({ color, ready }));
  return {
    code: room.code, capacity: room.capacity, position: room.position, status: room.status,
    color: player.color, orders: player.orders, ready: player.ready, players, isHost: isHost(room, token),
    blocked: hasOverLimit(room.position),
  };
}

function getPlayer(room, token) {
  if (typeof token !== 'string' || !/^[0-9a-f]{64}$/.test(token) || !room?.players[token]) {
    throw new RoomError('Сессия не найдена. Войдите в комнату заново.', 401);
  }
  return room.players[token];
}

function updateReady(room, player) {
  if (Object.keys(room.players).length < room.capacity) throw new RoomError('Дождитесь остальных игроков.');
  if (player.ready) {
    player.ready = false;
    return;
  }
  if (hasOverLimit(room.position)) throw new RoomError('Сначала удалите лишних юнитов.');
  player.ready = true;
  if (!Object.values(room.players).every(item => item.ready)) return;

  const orders = Object.assign({}, ...Object.values(room.players).map(item => item.orders));
  const result = executeTurn(room.position, orders);
  room.position = result.position;
  room.status = result.retreatLog.length
    ? 'Отступления: ' + result.retreatLog.join('; ')
    : 'Ход выполнен. Все игроки могут отдавать новые приказы.';
  for (const item of Object.values(room.players)) {
    item.orders = {};
    item.ready = false;
  }
}

/** Перекрашивает одну сухопутную провинцию по команде ведущего. */
function captureTerritory(room, token, value) {
  if (!isHost(room, token)) throw new RoomError('Менять территории может только ведущий.', 403);
  const { id, color } = value ?? {};
  if (!provinceIds.has(id) || seaProvinces.has(id)) throw new RoomError('Выберите сухопутную провинцию.');
  const country = countries.find(item => item.color === color);
  if (!country) throw new RoomError('Выберите цвет страны.');
  const nextColor = color === 'none' ? undefined : color;
  if (room.position.regionOwners[id] !== nextColor) {
    const next = gameReducer({ ...createGame(), position: room.position, color, mode: 'capture' },
      { type: 'province', value: id });
    room.position = next.position;
    for (const player of Object.values(room.players)) player.ready = false;
  }
  return 'Территория ' + id + ': ' + country.name;
}

/** Проверяет право управления и применяет одно действие к комнате. */
export function act(room, token, body) {
  const player = getPlayer(room, token);
  const { turn, kind, value, selection } = body;
  if (turn !== room.position.turn) throw new RoomError('Ход уже изменился. Карта обновляется.', 409);
  if (kind === 'capture') {
    const status = captureTerritory(room, token, value);
    return { view: readRoom(room, token), status };
  }
  if (kind === 'capacity') {
    changeCapacity(room, token, value);
    return { view: readRoom(room, token), status: 'Число мест в комнате: ' + room.capacity };
  }
  if (kind === 'ready') {
    updateReady(room, player);
    return { view: readRoom(room, token) };
  }
  if (player.ready) throw new RoomError('Снимите отметку «Готов», чтобы изменить приказы.');

  const state = { ...createGame(), position: room.position, color: player.color, orders: player.orders };
  const owned = id => typeof id === 'string' && room.position.units[id]?.color === player.color;
  if (kind === 'placement') {
    if (typeof value?.id !== 'string' || !provinceIds.has(value.id) || !['army', 'fleet'].includes(value.type)) {
      throw new RoomError('Недопустимое размещение.');
    }
    const next = gameReducer({ ...state, mode: 'placement', unitType: value.type }, { type: 'province', value: value.id });
    room.position = next.position;
    if (!room.position.units[value.id] && player.orders[value.id]) delete player.orders[value.id];
    return { view: readRoom(room, token), status: next.status };
  }

  if (selection?.selected && owned(selection.selected)) {
    state.selected = selection.selected;
    state.orderMode = ['move', 'support-select', 'support-choice', 'support-attack'].includes(selection.orderMode)
      ? selection.orderMode : 'move';
    state.supportTarget = owned(selection.supportTarget) ? selection.supportTarget : null;
  }

  if (kind === 'province') {
    if (typeof value !== 'string' || !provinceIds.has(value)) throw new RoomError('Недопустимая провинция.');
    if (!state.selected && !owned(value)) throw new RoomError('Выберите юнит своей страны.');
  } else if (kind === 'order') {
    if (!state.selected || !orderChoices.has(value)) throw new RoomError('Недопустимый приказ.');
    if (['support-hold', 'support-attack'].includes(value) && !state.supportTarget) {
      throw new RoomError('Сначала выберите свой юнит для поддержки.');
    }
  } else if (kind === 'cancel') {
    if (!owned(value)) throw new RoomError('Можно отменить только свой приказ.');
    delete player.orders[value];
    return { view: readRoom(room, token), selection: clearedSelection, status: 'Приказ отменён.' };
  } else {
    throw new RoomError('Неизвестное действие.');
  }

  const next = gameReducer(state, { type: kind, value });
  player.orders = next.orders;
  return { view: readRoom(room, token), status: next.status,
    selection: { selected: next.selected, orderMode: next.orderMode, supportTarget: next.supportTarget } };
}