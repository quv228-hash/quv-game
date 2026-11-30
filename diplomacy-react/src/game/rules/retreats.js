import { adjacencies, coastalProvinces, seaAdjacencies, seaCoasts, seaProvinces } from '../data/board.js';

/**
 * Применяет автоматические отступления к новой позиции в порядке вытеснения.
 * @param {import('../types.js').Units} units Рабочая копия позиции.
 * @param {Record<string, string>} regionOwners
 * @param {import('../types.js').Units} dislodged
 * @returns {string[]} Журнал отступлений.
 */
export function applyRetreats(units, regionOwners, dislodged) {
    const retreatLog = [];
    for (const fromProv of Object.keys(dislodged)) {
        const unit = { ...dislodged[fromProv] };
        // Для отступления не применяем ограничение entrySea, которое
        // действует только на обычное движение флота с побережья.
        const legalRetreats = unit.type === 'fleet'
            ? (seaProvinces.has(fromProv)
                ? [...(seaAdjacencies[fromProv] || []), ...(seaCoasts[fromProv] || [])]
                : Object.keys(seaCoasts).filter(sea => seaCoasts[sea].includes(fromProv)))
            : (adjacencies[fromProv] || []);
        const candidates = legalRetreats.filter(to => {
            if (units[to]) return false;
            if (unit.type === 'fleet') {
                return seaProvinces.has(to) ||
                    (coastalProvinces.has(to) && regionOwners[to] === unit.color);
            }
            return !seaProvinces.has(to) && regionOwners[to] === unit.color;
        }).sort();

        // Выбитый юнит уже удалён из исходного региона до перемещения
        // атакующего. Здесь нельзя повторно очищать fromProv: туда уже мог
        // успешно войти атакующий и занять освободившееся место.

        if (candidates.length) {
            const to = candidates[0];
            if (unit.type === 'fleet' && seaProvinces.has(to)) delete unit.entrySea;
            units[to] = unit;
            retreatLog.push(`${fromProv} → ${to}`);
        } else {
            // Без допустимого места для отступления юнит уничтожен.
            // Он не добавляется обратно в units.
            retreatLog.push(`${fromProv}: ${unit.type === 'fleet' ? 'флот уничтожен' : 'юнит уничтожен'}`);
        }
    }
    return retreatLog;
}
