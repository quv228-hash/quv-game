import { coastalProvinces, seaProvinces, uselessProvinces } from '../data/board.js';
import { resolveMoves } from './resolveMoves.js';
import { applyRetreats, planRetreats } from './retreats.js';

/**
 * Применяет обычные перемещения и фиксирует вытеснения до прибытия подкреплений.
 * @param {import('../types.js').Position} position
 * @param {import('../types.js').Orders} orders
 * @param {Set<string>} [encircled]
 */
export function executeCombat(position, orders, encircled = new Set()) {
  const { successfulMoves, dislodgedUnits } = resolveMoves(position.units, orders, encircled);
  const units = { ...position.units };
  const regionOwners = { ...position.regionOwners };

  for (const from of Object.keys(successfulMoves)) delete units[from];
  for (const id of Object.keys(dislodgedUnits)) delete units[id];

  for (const [from, to] of Object.entries(successfulMoves)) {
    const unit = { ...position.units[from] };
    if (unit.type === 'fleet') {
      if (seaProvinces.has(from) && coastalProvinces.has(to)) unit.entrySea = from;
      else if (coastalProvinces.has(from) && seaProvinces.has(to)) delete unit.entrySea;
    }
    if (encircled.has(from) && position.regionOwners[to] !== unit.color) {
      unit.breakthroughTurn = position.turn + 1;
    }
    units[to] = unit;
    if (!seaProvinces.has(to) && !uselessProvinces.has(to)) regionOwners[to] = unit.color;
  }

  const next = { units, regionOwners, turn: position.turn + 1 };
  const arrivals = new Set(Object.values(successfulMoves));
  return { position: next, retreats: planRetreats(next, dislodgedUnits, position.regionOwners, arrivals) };
}

/** Рассчитывает бой и отступления для позиции без подкреплений. */
export function executeTurn(position, orders, encircled = new Set()) {
  const combat = executeCombat(position, orders, encircled);
  return { position: combat.position, ...applyRetreats(combat.position, combat.retreats) };
}