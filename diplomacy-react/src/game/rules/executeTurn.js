import { coastalProvinces, seaProvinces, uselessProvinces } from '../data/board.js';
import { resolveMoves } from './resolveMoves.js';
import { applyRetreats } from './retreats.js';

/**
 * Создаёт позицию следующего хода без мутаций исходной позиции.
 * @param {import('../types.js').Position} position
 * @param {import('../types.js').Orders} orders
 */
export function executeTurn(position, orders) {
  const { successfulMoves, dislodgedUnits } = resolveMoves(position.units, orders);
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
    units[to] = unit;
    if (!seaProvinces.has(to) && !uselessProvinces.has(to)) regionOwners[to] = unit.color;
  }

  const retreatLog = applyRetreats(units, regionOwners, dislodgedUnits);
  return { position: { units, regionOwners, turn: position.turn + 1 }, retreatLog };
}