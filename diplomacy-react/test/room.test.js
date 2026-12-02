import assert from 'node:assert/strict';
import test from 'node:test';
import { act, createRoom, joinRoom, readLobby, readRoom } from '../server/room.js';

const red = '#e74c3c';
const green = '#2ecc71';

test('два игрока ведут одну партию и видят только собственные приказы', () => {
  const { room, token: first } = createRoom(2, red);
  const second = joinRoom(room, room.code, green);
  const action = (player, kind, value, selection, turn = 1) => act(room, player, { turn, kind, value, selection });
  assert.throws(() => readRoom(room, 'invalid'), /Сессия/);
  assert.throws(() => joinRoom(room, room.code, red), /занята/);

  action(first, 'placement', { id: 'mos', type: 'army' });
  action(second, 'placement', { id: 'con', type: 'army' });
  assert.throws(() => action(second, 'province', 'mos'), /своей страны/);
  assert.throws(() => action(second, 'order', 'hold', { selected: 'mos' }), /Недопустимый приказ/);

  const selected = action(first, 'province', 'mos').selection;
  action(first, 'province', 'ukr', selected);
  const selectedSecond = action(second, 'province', 'con').selection;
  action(second, 'order', 'hold', selectedSecond);
  assert.deepEqual(readRoom(room, first).orders, { mos: { type: 'M', to: 'ukr' } });
  assert.deepEqual(readRoom(room, second).orders, { con: { type: 'H' } });

  action(first, 'ready');
  assert.equal(readRoom(room, second).position.turn, 1);
  assert.throws(() => action(first, 'cancel', 'mos'), /Снимите отметку/);
  action(second, 'ready');
  assert.equal(readRoom(room, first).position.turn, 2);
  assert.deepEqual(readRoom(room, second).position.units.ukr, { type: 'army', color: red });
  assert.deepEqual(readRoom(room, first).orders, {});
  assert.throws(() => action(second, 'ready'), /Ход уже изменился/);

  const restored = JSON.parse(JSON.stringify(room));
  assert.deepEqual(readRoom(restored, first), readRoom(room, first));
});
test('только ведущий может менять лимит в пределах от одного до семи игроков', () => {
  const { room, token: host } = createRoom(1, red);
  const action = (token, kind, value) => act(room, token, { kind, value, turn: room.position.turn });
  assert.equal(readRoom(room, host).isHost, true);
  assert.throws(() => joinRoom(room, room.code, green), /Все места/);

  action(host, 'ready');
  assert.equal(room.position.turn, 2);

  action(host, 'capacity', 7);
  const guest = joinRoom(room, room.code, green);
  assert.equal(readRoom(room, guest).isHost, false);
  assert.throws(() => action(guest, 'capacity', 3), /только ведущий/);
  assert.throws(() => action(host, 'capacity', 1), /меньше количества игроков/);
  assert.throws(() => action(host, 'capacity', 8), /от 1 до 7/);

  action(host, 'capacity', 2);
  action(guest, 'ready');
  action(host, 'capacity', 3);
  assert.equal(readRoom(room, guest).ready, false);
  assert.equal(readRoom(JSON.parse(JSON.stringify(room)), host).isHost, true);
});
test('ведущий перекрашивает территории, а новые игроки видят только доступные страны', () => {
  const { room, token: host } = createRoom(3, red);
  const guest = joinRoom(room, room.code, '#f39c12');
  const paint = (token, id, color) => act(room, token, { kind: 'capture', turn: 1, value: { id, color } });
  assert.throws(() => paint(guest, 'con', red), /только ведущий/);
  assert.throws(() => paint(host, 'nwg', red), /сухопутную/);
  assert.throws(() => paint(host, 'con', 'invalid'), /цвет страны/);
  assert.throws(() => readLobby(room, 'wrong'), /не найдена/);
  const reason = color => readLobby(room, room.code).countries.find(country => country.color === color).unavailable;

  assert.equal(reason(red), 'занята');
  assert.equal(reason(green), null);
  act(room, guest, { kind: 'placement', turn: 1, value: { id: 'vie', type: 'army' } });
  act(room, guest, { kind: 'order', turn: 1, value: 'hold', selection: { selected: 'vie' } });
  for (const id of ['con', 'ank', 'smy']) paint(host, id, red);
  assert.deepEqual(readRoom(room, guest).orders, { vie: { type: 'H' } });
  assert.equal(room.position.regionOwners.con, red);
  assert.equal(readRoom(room, host).color, red);
  assert.equal(reason(green), 'нет территорий');
  assert.throws(() => joinRoom(room, room.code, green), /нет территорий/);

  paint(host, 'con', 'none');
  assert.equal(room.position.regionOwners.con, undefined);
  paint(host, 'con', green);
  assert.equal(reason(green), null);
  assert.ok(joinRoom(room, room.code, green));
});

test('ведущий меняет страну до первого хода, а переоборудование доступно своим прибрежным юнитам', () => {
  const austria = '#f39c12';
  const { room, token: host } = createRoom(2, red);
  const guest = joinRoom(room, room.code, green);
  const action = (token, kind, value) => act(room, token, { kind, value, turn: room.position.turn });
  assert.throws(() => action(guest, 'host-country', austria), /только ведущий/);
  assert.throws(() => action(host, 'host-country', green), /недоступна/);
  action(host, 'placement', { id: 'mos', type: 'army' });
  assert.throws(() => action(host, 'conversion', 'mos'), /побережье/);
  action(host, 'host-country', austria);
  assert.equal(readRoom(room, host).color, austria);
  assert.equal(room.position.units.mos.color, red);
  action(host, 'placement', { id: 'tri', type: 'army' });
  assert.throws(() => action(guest, 'conversion', 'tri'), /только свой юнит/);
  action(host, 'conversion', 'tri');
  assert.equal(readRoom(room, host).orders.tri.type, 'C');
  assert.equal(readRoom(room, guest).orders.tri, undefined);
  action(host, 'ready');
  action(guest, 'ready');
  assert.equal(room.position.units.tri.conversion.completesAt, 3);
  assert.throws(() => action(host, 'host-country', red), /до завершения первого хода/);
  assert.throws(() => action(host, 'conversion', 'tri'), /уже переоборудуется/);
});