import assert from 'node:assert/strict';
import test from 'node:test';
import { act, createRoom, readRoom } from '../server/room.js';
import { createGame, gameReducer } from '../src/game/state/gameReducer.js';
import { resolveGameTurn } from '../src/game/rules/resolveGameTurn.js';

const red = '#e74c3c';
const green = '#2ecc71';
const army = color => ({ type: 'army', color });
const play = (state, ...actions) => actions.reduce((next, [type, value]) => gameReducer(next, { type, value }), state);

test('на первом ходу пешка появляется сразу, со второго набирается два хода', () => {
  const local = { ...createGame(), color: red, mode: 'placement' };
  const initial = play(local, ['province', 'mos']);
  assert.deepEqual(initial.position.units.mos, army(red));

  const second = { ...initial, position: { ...initial.position, turn: 2 } };
  const queued = play(second, ['province', 'war']);
  assert.equal(queued.position.units.war, undefined);
  assert.deepEqual(queued.position.pendingArmies.war, { color: red, readyAt: 4 });

  const third = play(queued, ['advance']);
  assert.equal(third.position.units.war, undefined);
  assert.equal(third.position.pendingArmies.war.readyAt, 4);
  const fourth = play(third, ['advance']);
  assert.deepEqual(fourth.position.units.war, army(red));
  assert.equal(fourth.position.pendingArmies, undefined);
  assert.deepEqual(play(fourth, ['undo']).position.pendingArmies, third.position.pendingArmies);
});

test('ожидающая пешка занимает место в лимите и её можно отменить', () => {
  const local = { ...createGame(), color: red, mode: 'placement', position: {
    turn: 2, units: { war: army(red) }, regionOwners: { mos: red, stp: red },
  } };
  const queued = play(local, ['province', 'mos']);
  const denied = play(queued, ['unit', 'fleet'], ['province', 'stp']);
  assert.equal(denied.position.units.stp, undefined);
  assert.match(denied.status, /Нет места в лимите/);

  const changed = play(queued, ['province', 'mos'], ['unit', 'fleet'], ['province', 'stp']);
  assert.deepEqual(changed.position.pendingArmies, {});
  assert.deepEqual(changed.position.units.stp, { type: 'fleet', color: red });
});

test('потерянный или занятый центр отменяет набор', () => {
  const position = {
    turn: 3, units: { war: army(green) }, regionOwners: { mos: red, war: green },
    pendingArmies: { war: { color: red, readyAt: 5 }, mos: { color: red, readyAt: 4 } },
  };
  const result = resolveGameTurn(position, { war: { type: 'M', to: 'mos' } });
  assert.equal(result.position.pendingArmies, undefined);
  assert.equal(result.position.units.mos.color, green);
  assert.equal(result.events.filter(message => message.includes('отменён')).length, 2);

  const occupied = resolveGameTurn({ ...position, units: { mos: army(red) } }, {});
  assert.deepEqual(occupied.position.units.mos, army(red));
  assert.ok(occupied.events.some(message => message.includes('уже есть юнит')));
});

test('сетевая комната сохраняет очередь и выставляет пешку на четвёртом ходу', () => {
  const { room, token } = createRoom(1, red);
  const actions = (state, kind, value) => act(state, token, { turn: state.position.turn, kind, value });
  actions(room, 'ready');
  actions(room, 'placement', { id: 'war', type: 'army' });
  assert.equal(readRoom(room, token).position.units.war, undefined);
  const restored = JSON.parse(JSON.stringify(room));
  actions(restored, 'ready');
  assert.equal(readRoom(restored, token).position.units.war, undefined);
  actions(restored, 'ready');
  const view = readRoom(restored, token);
  assert.equal(view.position.turn, 4);
  assert.deepEqual(view.position.units.war, army(red));
});
