import assert from 'node:assert/strict';
import test from 'node:test';
import { isEncircled } from '../src/game/rules/encirclement.js';
import { resolveGameTurn } from '../src/game/rules/resolveGameTurn.js';

const german = '#8b5a2b';
const russian = '#e74c3c';
const army = color => ({ type: 'army', color });
const move = to => ({ type: 'M', to });
const advance = (position, orders = {}) => resolveGameTurn(position, orders).position;

const prussia = () => ({
  turn: 1,
  units: { pru: army(german) },
  regionOwners: {
    pru: german, kie: german, mun: german,
    sil: russian, ber: russian, war: russian, lvn: russian, mos: russian, stp: russian,
  },
});

test('PRU → LVN снимает окружение на один ход, даже если путь к своим отрезан', () => {
  const initial = prussia();
  assert.equal(isEncircled(initial, 'pru'), true);
  const next = advance(initial, { pru: move('lvn') });
  assert.equal(next.regionOwners.lvn, german);
  assert.equal(isEncircled(next, 'lvn'), false);
  assert.equal(isEncircled(next, 'pru'), false);
  assert.equal(isEncircled(advance(next), 'lvn'), false, 'PRU и LVN остались связанными своими территориями');

  const closed = { ...next, regionOwners: { ...next.regionOwners, pru: russian } };
  assert.equal(isEncircled(closed, 'lvn'), false);
  assert.equal(isEncircled(advance(closed), 'lvn'), true);
});

test('нулевая сила проигрывает спор за свободную провинцию и не усилится поддержкой', () => {
  const initial = prussia();
  initial.units.mos = army(russian);
  const next = advance(initial, { pru: move('lvn'), mos: move('lvn') });
  assert.equal(next.units.pru.color, german);
  assert.equal(next.units.lvn.color, russian);
  assert.equal(isEncircled(next, 'pru'), true);

  const supportBattle = prussia();
  supportBattle.units.lvn = army(russian);
  supportBattle.units.ber = army(german);
  const held = advance(supportBattle, {
    pru: move('lvn'),
    ber: { type: 'SA', supportUnit: 'pru', supportTo: 'lvn' },
  });
  assert.equal(held.units.lvn.color, russian);
  assert.equal(held.units.pru.color, german);
});

test('окружённая пешка проигрывает оборону даже с приказом поддержки', () => {
  const initial = prussia();
  initial.units.lvn = army(russian);
  initial.units.ber = army(german);
  const next = advance(initial, {
    lvn: move('pru'),
    ber: { type: 'S', supportUnit: 'pru' },
  });
  assert.equal(next.units.pru.color, russian);
  assert.deepEqual(next.lossPenalties[german], [5]);
});

test('свободная нейтральная суша даёт проход к своим, вражеский юнит его закрывает', () => {
  const initial = prussia();
  delete initial.regionOwners.lvn;
  initial.regionOwners.stp = german;
  assert.equal(isEncircled(initial, 'pru'), false);
  initial.units.lvn = army(russian);
  assert.equal(isEncircled(initial, 'pru'), true);
  initial.units.pru = { type: 'fleet', color: german };
  assert.equal(isEncircled(initial, 'pru'), false);
});
