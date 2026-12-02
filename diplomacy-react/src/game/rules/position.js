import { coastalProvinces, homeCenters, seaProvinces, supplyCenters, uselessProvinces } from '../data/board.js';

/**
 * Возвращает страну, контролирующую все занятые центры снабжения.
 * @param {import('../types.js').Position} position
 * @returns {string|undefined}
 */
export function soleSupplyOwner(position) {
  const owners = new Set(supplyCenters.map(id => position.regionOwners[id])
    .filter(color => Object.hasOwn(homeCenters, color)));
  return owners.size === 1 ? owners.values().next().value : undefined;
}

/** Считает центры снабжения и юниты указанной страны. */
export function countForCountry({ units, regionOwners, turn, lossPenalties }, color) {
  const centers = supplyCenters.filter(id => regionOwners[id] === color).length;
  const penalties = (lossPenalties?.[color] ?? []).filter(expiresAt => expiresAt > turn);
  return {
    centers,
    limit: Math.max(0, centers - penalties.length),
    penalties,
    unitCount: Object.values(units).filter(unit => unit.color === color).length,
  };
}

/** Возвращает причину отказа в размещении или пустую строку. */
export function placementError(position, id, type, color) {
  if (position.units[id]) return 'В этом регионе уже есть юнит!';
  if (uselessProvinces.has(id)) return 'В этом регионе нельзя ставить юнитов!';
  if (!supplyCenters.includes(id)) return 'Юнитов можно призывать только на центр снабжения (квадрат)!';
  if (position.regionOwners[id] !== color) return 'Этот центр снабжения принадлежит не вам!';
  if (type === 'fleet' && !seaProvinces.has(id) && !coastalProvinces.has(id)) {
    return 'Флот может стоять только в море или на побережье!';
  }
  if (type === 'army' && seaProvinces.has(id)) return 'Пешка не может стоять в море!';
  return '';
}