import assert from 'node:assert/strict';
import test from 'node:test';
import { act, createRoom, joinRoom, readRoom } from '../server/room.js';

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