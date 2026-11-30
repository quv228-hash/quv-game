import assert from 'node:assert/strict';
import test from 'node:test';
import { createGame, gameReducer, hasOverLimit } from '../src/game/state/gameReducer.js';
import { executeTurn } from '../src/game/rules/executeTurn.js';
import { getLegalMoves } from '../src/game/rules/movement.js';

const red = '#e74c3c';
const green = '#2ecc71';
const army = color => ({ type: 'army', color });
const fleet = color => ({ type: 'fleet', color });
const move = to => ({ type: 'M', to });
const initial = () => createGame().position;
const play = (state, ...actions) => actions.reduce((next, [type, value]) => gameReducer(next, { type, value }), state);

test('размещение, приказ мышью, ход и отмена', () => {
  const state = play(createGame(), ['country', { color: red, name: 'Россия' }], ['mode', 'placement'],
    ['province', 'mos'], ['mode', 'placement'], ['province', 'mos'], ['province', 'ukr']);
  assert.deepEqual(state.orders, { mos: move('ukr') });
  const next = play(state, ['advance']);
  assert.deepEqual(next.position.units, { ukr: army(red) });
  assert.equal(next.position.regionOwners.ukr, red);
  assert.equal(next.position.turn, 2);
  assert.deepEqual(play(next, ['undo']).position, state.position);
});

test('выбор поддержки атаки и продвижение поддерживающего юнита', () => {
  const state = play(createGame(), ['country', { color: red, name: 'Россия' }], ['mode', 'placement'],
    ['province', 'mos'], ['province', 'war'], ['mode', 'placement'],
    ['province', 'mos'], ['province', 'ukr'],
    ['province', 'war'], ['order', 'support'], ['province', 'mos'], ['order', 'support-attack'], ['province', 'ukr']);
  assert.deepEqual(state.orders.war, { type: 'SA', supportUnit: 'mos', supportTo: 'ukr' });
  assert.deepEqual(play(state, ['advance']).position.units, { ukr: army(red), mos: army(red) });
});

test('повторный Escape отменяет приказ выбранного юнита', () => {
  const state = { ...createGame(), position: { ...initial(), units: { mos: army(red) } }, orders: { mos: { type: 'H' } } };
  const deselected = play(state, ['province', 'mos'], ['escape']);
  assert.ok(deselected.orders.mos);
  assert.equal(deselected.selected, null);
  assert.deepEqual(play(deselected, ['escape']).orders, {});
});

test('потеря своего центра блокирует ход до удаления лишнего юнита', () => {
  const state = { ...createGame(), color: red, position: { ...initial(), units: { mos: army(red) }, regionOwners: { mos: red } } };
  const captured = play(state, ['country', { color: 'none', name: 'Нейтральные' }], ['mode', 'capture'], ['province', 'mos']);
  assert.equal(hasOverLimit(captured.position), true);
  const fixed = play(captured, ['country', { color: red, name: 'Россия' }], ['mode', 'placement'], ['province', 'mos']);
  assert.equal(hasOverLimit(fixed.position), false);
});

test('флот запоминает море входа, исходная позиция пригодна для отмены', () => {
  assert.ok(getLegalMoves('nwg', fleet(red)).includes('stp'));
  const position = { ...initial(), units: { nwg: fleet(red) } };
  const arrived = executeTurn(position, { nwg: move('stp') }).position;
  assert.deepEqual(getLegalMoves('stp', arrived.units.stp), ['nwg']);
  assert.deepEqual(position.units, { nwg: fleet(red) });
  const returned = executeTurn(arrived, { stp: move('nwg') }).position;
  assert.deepEqual(returned.units, { nwg: fleet(red) });
});

test('силы одной страны складываются и защитник автоматически отступает', () => {
  const position = { ...initial(), regionOwners: { ukr: green, rum: green },
    units: { mos: army(red), war: army(red), ukr: army(green) } };
  const result = executeTurn(position, { mos: move('ukr'), war: move('ukr') });
  assert.deepEqual(result.position.units, { war: army(red), ukr: army(red), rum: army(green) });
  assert.deepEqual(result.retreatLog, ['ukr → rum']);
});

test('одновременные перемещения по циклу из трёх юнитов', () => {
  const position = { ...initial(), units: { mos: army(red), war: army(red), ukr: army(red) } };
  const result = executeTurn(position, { mos: move('war'), war: move('ukr'), ukr: move('mos') });
  assert.deepEqual(Object.keys(result.position.units), ['war', 'ukr', 'mos']);
});