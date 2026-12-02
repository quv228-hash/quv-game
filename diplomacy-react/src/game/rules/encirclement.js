import { adjacencies } from '../data/board.js';

/**
 * Проверяет, может ли пешка дойти по суше до другой своей провинции.
 * Чужая территория и вражеские юниты перекрывают путь.
 * @param {import('../types.js').Position} position
 * @param {string} id
 * @returns {boolean}
 */
export function isEncircled({ units, regionOwners, turn }, id) {
  const unit = units[id];
  if (unit?.type !== 'army' || unit.breakthroughTurn === turn) return false;

  const visited = new Set([id]);
  const frontier = [id];
  while (frontier.length) {
    const current = frontier.pop();
    for (const neighbor of adjacencies[current] ?? []) {
      if (visited.has(neighbor)) continue;
      visited.add(neighbor);

      const owner = regionOwners[neighbor];
      const occupant = units[neighbor];
      if ((owner && owner !== unit.color) || (occupant && occupant.color !== unit.color)) continue;
      if (owner === unit.color) return false;
      frontier.push(neighbor);
    }
  }
  return true;
}
