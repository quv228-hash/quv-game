import { seaProvinces, uselessProvinces } from '../data/board.js';
import { getLegalMoves } from './movement.js';

/** Предпочитает свои провинции и море, затем свободные нейтральные провинции. */
function retreatOptions(from, unit, position, previousOwners, arrivals) {
    const safe = [];
    const neutral = [];
    const contested = [];
    // Только география: при отступлении флот не ограничен прежним морем входа.
    for (const to of getLegalMoves(from, { type: unit.type }).toSorted()) {
        const arriving = arrivals.has(to);
        if ((!arriving && position.units[to]) || uselessProvinces.has(to)) continue;
        const owner = arriving ? previousOwners[to] : position.regionOwners[to];
        const isSafe = seaProvinces.has(to) || owner === unit.color;
        if (!isSafe && owner) continue;
        if (arriving) contested.push(to);
        else if (isSafe) safe.push(to);
        else neutral.push(to);
    }
    return { available: [...safe, ...neutral], contested };
}

/** Назначает разные выходы и при необходимости перенаправляет ранее назначенный юнит. */
function assignRetreats(options) {
    const occupants = new Map();

    function assign(from, visited) {
        const choices = options.get(from);
        for (const to of choices) {
            if (occupants.has(to)) continue;
            occupants.set(to, from);
            return true;
        }
        for (const to of choices) {
            if (visited.has(to)) continue;
            visited.add(to);
            if (assign(occupants.get(to), visited)) {
                occupants.set(to, from);
                return true;
            }
        }
        return false;
    }

    for (const from of options.keys()) assign(from, new Set());
    return new Map(Array.from(occupants, ([to, from]) => [from, to]));
}

/** Выбирает разные направления отступления до применения приоритета прибывающих юнитов. */
export function planRetreats(position, dislodged, previousOwners = position.regionOwners, arrivals = new Set()) {
    const entries = Object.entries(dislodged);
    const options = new Map();
    const contested = new Map();
    for (const [from, unit] of entries) {
        const choices = retreatOptions(from, unit, position, previousOwners, arrivals);
        options.set(from, choices.available);
        contested.set(from, choices.contested[0]);
    }

    const destinations = assignRetreats(options);
    return entries.map(([from, unit]) => ({ from, unit, to: destinations.get(from) ?? contested.get(from) }));
}

/** Применяет отступления. Обычное перемещение и готовое подкрепление занимают цель первыми. */
export function applyRetreats(position, retreats) {
    const { units, regionOwners } = position;
    const retreatLog = [];
    const destroyedUnits = [];

    for (const { from, to, unit: original } of retreats) {
        if (!to || units[to]) {
            destroyedUnits.push(original);
            const kind = original.type === 'fleet' ? 'флот уничтожен' : 'пешка уничтожена';
            const reason = to ? `провинцию ${to} раньше занял прибывший юнит` : 'нет свободного выхода';
            retreatLog.push(`${from}: ${kind} — ${reason}`);
            continue;
        }

        const unit = { ...original };
        if (unit.type === 'fleet') {
            if (seaProvinces.has(to)) delete unit.entrySea;
            else if (seaProvinces.has(from)) unit.entrySea = from;
        }
        units[to] = unit;
        if (!seaProvinces.has(to)) regionOwners[to] = unit.color;
        retreatLog.push(`${from} → ${to}`);
    }

    return { retreatLog, destroyedUnits };
}
