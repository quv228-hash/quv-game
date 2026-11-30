import { coastalProvinces, seaProvinces, supplyCenters, uselessProvinces } from '../data/board.js';

/** Считает центры снабжения и юниты указанной страны. */
export function countForCountry({ units, regionOwners }, color) {
  return {
    centers: supplyCenters.filter(id => regionOwners[id] === color).length,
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