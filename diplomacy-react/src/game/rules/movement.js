import { adjacencies, coastalProvinces, seaAdjacencies, seaCoasts, seaProvinces, straitProvinces } from '../data/board.js';

/**
 * Возвращает допустимые цели обычного перемещения для заданного юнита.
 * @param {string} province ID исходной провинции.
 * @param {import('../types.js').Unit} unit Юнит.
 * @returns {string[]}
 */
export function getLegalMoves(province, unit) {
    if (!unit || unit.conversion) return [];
    if (unit.type !== 'fleet') {
        return adjacencies[province] || [];
    }
    if (seaProvinces.has(province)) {
        return [...(seaAdjacencies[province] || []), ...(seaCoasts[province] || [])];
    }
    if (coastalProvinces.has(province)) {
        // За пределами проливов флот после захода в порт возвращается в море входа.
        if (unit.entrySea && !straitProvinces.has(province)) return [unit.entrySea];
        // В NTH через DEN можно войти, но обратный выход из DEN закрыт.
        return Object.keys(seaCoasts).filter(sea =>
            seaCoasts[sea].includes(province) && (province !== 'den' || sea !== 'nth'));
    }
    return [];
}
