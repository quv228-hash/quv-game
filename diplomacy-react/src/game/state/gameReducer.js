import { homeCenters, seaProvinces } from '../data/board.js';
import { countries } from '../data/countries.js';
import { countForCountry, placementError } from '../rules/position.js';
import { executeTurn } from '../rules/executeTurn.js';
import { chooseOrder, clearedSelection, escapeSelection, selectProvince } from './selection.js';

/** Создаёт начальную позицию с домашними центрами и пустой картой юнитов. */
export function createGame() {
  const regionOwners = Object.fromEntries(
    Object.entries(homeCenters).flatMap(([color, centers]) => centers.map(id => [id, color])),
  );
  return {
    position: { units: {}, regionOwners, turn: 1 },
    orders: {}, history: [], color: 'none', unitType: 'army', mode: 'orders',
    mapMode: 'battle', ...clearedSelection, escapeTarget: null,
    status: 'Кликните на свой юнит, затем на соседнюю провинцию, чтобы отдать приказ.',
  };
}

/** Проверяет лимит войск для всех стран. */
export function hasOverLimit(position) {
  return Object.keys(homeCenters).some(color => {
    const { centers, unitCount } = countForCountry(position, color);
    return unitCount > centers;
  });
}

/** Размещает подкрепление или удаляет лишний юнит. */
function editUnits(state, id) {
  const { color, unitType, position } = state;
  if (color === 'none') return { ...state, status: 'Выберите страну!' };
  const { centers, unitCount } = countForCountry(position, color);
  const units = { ...position.units };
  if (units[id]?.color === color) {
    if (unitCount <= centers) return { ...state, status: 'Удалять юнитов можно только при переборе лимита.' };
    delete units[id];
    return { ...state, position: { ...position, units }, status: `Юнит в ${id} удалён (был перебор).` };
  }

  const name = countries.find(country => country.color === color)?.name;
  if (unitCount >= centers) return { ...state, status: `Лимит! У ${name} только ${centers} центров, а юнитов уже ${unitCount}. Удалите лишних.` };
  const error = placementError(position, id, unitType, color);
  if (error) return { ...state, status: `❌ ${error}` };

  units[id] = { type: unitType, color };
  return { ...state, position: { ...position, units }, status: `${unitType === 'army' ? 'Пешка' : 'Флот'} для ${name}: размещение выполнено!` };
}

/** Меняет владельца сухопутной провинции. */
function captureProvince(state, id) {
  if (seaProvinces.has(id)) return { ...state, status: 'Морские регионы нельзя захватывать или окрашивать: они не принадлежат ни одной стране.' };
  const regionOwners = { ...state.position.regionOwners };
  if (state.color === 'none') delete regionOwners[id];
  else regionOwners[id] = state.color;
  return { ...state, position: { ...state.position, regionOwners } };
}

/** Завершает ход и сохраняет снимок позиции для отмены. */
function advance(state) {
  if (hasOverLimit(state.position)) return { ...state, status: 'Нельзя завершить ход: у кого-то перебор юнитов. Удалите лишних.' };
  if (!Object.keys(state.orders).length) return { ...state, status: 'Нет приказов для выполнения.' };
  const { position, retreatLog } = executeTurn(state.position, state.orders);
  return {
    ...state, ...clearedSelection, position, mode: 'orders', orders: {},
    history: [...state.history, state.position],
    status: retreatLog.length
      ? 'Ход выполнен. Отступления: ' + retreatLog.join('; ')
      : 'Ход выполнен. Поддержки учтены, конфликты разрешены.',
  };
}

/** Обновляет игровое состояние по действиям интерфейса. */
export function gameReducer(state, { type, value }) {
  switch (type) {
    case 'country': return { ...state, color: value.color, status: `Выбрано: ${value.name}` };
    case 'map': return { ...state, mapMode: value };
    case 'unit': return { ...state, unitType: value, status: `Выбран тип: ${value === 'army' ? 'Пешка (круг)' : 'Флот (треугольник)'}` };
    case 'mode': {
      if (state.mode === value) return { ...state, mode: 'orders', status: 'Для приказов выберите свой юнит.' };
      return { ...state, ...clearedSelection, mode: value, status: value === 'capture'
        ? 'Режим захвата включён: выберите страну флагом и нажмите на сухопутную провинцию. Нажмите кнопку ещё раз для выхода.'
        : 'Режим размещения: кликните по провинции.' };
    }
    case 'province':
      if (state.mode === 'placement') return editUnits(state, value);
      if (state.mode === 'capture') return captureProvince(state, value);
      return selectProvince(state, value);
    case 'order': return chooseOrder(state, value);
    case 'escape': return escapeSelection(state);
    case 'advance': return advance(state);
    case 'undo': {
      if (!state.history.length) return { ...state, status: 'Нечего отменять (история пуста).' };
      const history = state.history.slice(0, -1);
      return { ...state, ...clearedSelection, history, orders: {}, position: state.history.at(-1),
        status: `↩ Отмена хода. Осталось отмен: ${history.length}` };
    }
    default: return state;
  }
}