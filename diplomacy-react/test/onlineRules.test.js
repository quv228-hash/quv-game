import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveGameTurn } from '../src/game/rules/resolveGameTurn.js';
import { countForCountry } from '../src/game/rules/position.js';

const red = '#e74c3c';
const green = '#2ecc71';
const blue = '#9b59b6';
const army = color => ({ type: 'army', color });
const move = to => ({ type: 'M', to });
const convert = { type: 'C' };
const position = (units, regionOwners = {}) => ({ turn: 1, units, regionOwners });
const turn = (state, orders = {}) => resolveGameTurn(state, orders).position;

test('переоборудование работает в обе стороны после двух расчётов хода', () => {
  const initial = position({ stp: army(red), sev: { type: 'fleet', color: red, entrySea: 'bla' } });
  const first = turn(initial, { stp: convert, sev: convert });
  assert.deepEqual(first.units.stp, { ...army(red), conversion: { completesAt: 3 } });
  assert.equal(first.units.sev.type, 'fleet');
  const second = turn(first, { stp: move('mos'), sev: move('bla') });
  assert.deepEqual(second.units, { stp: { type: 'fleet', color: red }, sev: army(red) });
  assert.deepEqual(initial.units.stp, army(red));
});

test('атакованное переоборудование уничтожается даже при ничьей, флот не отступает', () => {
  const initial = position({ stp: { type: 'fleet', color: red }, mos: army(green), fin: army(blue) },
    { stp: red, lvn: red, mos: green, sev: green, fin: blue, swe: blue });
  const next = turn(initial, { stp: convert, mos: move('stp'), fin: move('stp') });
  assert.deepEqual(next.units, { mos: army(green), fin: army(blue) });
  assert.equal(next.regionOwners.stp, red);
  assert.deepEqual(next.lossPenalties[red], [5]);
  assert.equal(countForCountry(next, red).limit, 0);
});

test('одиночная атака на втором ходу уничтожает пешку без отступления', () => {
  const initial = position({ stp: army(red), mos: army(green) }, { stp: red, lvn: red, mos: green, sev: green });
  const first = turn(initial, { stp: convert });
  const next = turn(first, { mos: move('stp') });
  assert.deepEqual(next.units, { stp: army(green) });
  assert.deepEqual(next.lossPenalties[red], [6]);
});

test('уничтоженные в обычном бою пешки дают независимые штрафы на три хода', () => {
  const initial = position({ mos: army(red), war: army(red), ukr: army(green) },
    { mos: red, war: red, rum: red, gal: red, sev: red, ukr: green, con: green, ank: green, smy: green });
  let next = turn(initial, { mos: move('ukr'), war: move('ukr') });
  assert.equal(countForCountry(next, green).limit, 2);
  assert.deepEqual(next.lossPenalties[green], [5]);
  next = turn({ ...next, units: { ...next.units, con: { type: 'fleet', color: green }, bul: army(red) } },
    { con: convert, bul: move('con') });
  assert.deepEqual(next.lossPenalties[green], [5, 6]);
  assert.equal(countForCountry(next, green).limit, 0);
  next = turn(next);
  assert.deepEqual(next.lossPenalties[green], [5, 6]);
  next = turn(next);
  assert.deepEqual(next.lossPenalties[green], [6]);
  next = turn(next);
  assert.equal(countForCountry(next, green).limit, 2);
});

test('успешное отступление не уменьшает лимит', () => {
  const next = turn(position({ mos: army(red), war: army(red), ukr: army(green) }, { mos: red, war: red, rum: green }),
    { mos: move('ukr'), war: move('ukr') });
  assert.deepEqual(next.units.rum, army(green));
  assert.deepEqual(next.lossPenalties, {});
});
