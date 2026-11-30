import { adjacencies, coastalProvinces, seaAdjacencies, seaCoasts, seaProvinces } from '../data/board.js';

/**
 * Возвращает допустимые цели обычного перемещения для заданного юнита.
 * @param {string} province ID исходной провинции.
 * @param {import('../types.js').Unit} unit Юнит.
 * @returns {string[]}
 */
export function getLegalMoves(province, unit) {
    if (!unit) return [];
    if (unit.type !== 'fleet') {
        return adjacencies[province] || [];
    }
    if (seaProvinces.has(province)) {
        return [...(seaAdjacencies[province] || []), ...(seaCoasts[province] || [])];
    }
    if (coastalProvinces.has(province)) {
        // Флот, пришедший с моря, может вернуться только в море входа.
        if (unit.entrySea) return [unit.entrySea];
        // Стартовый флот на суше может отплыть в любое прилегающее море.
        return Object.keys(seaCoasts).filter(sea => seaCoasts[sea].includes(province));
    }
    return [];
}
