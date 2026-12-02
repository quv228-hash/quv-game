import { getLegalMoves } from './movement.js';

/**
 * Разрешает одновременные приказы и вычисляет перемещения и вытеснения.
 * @param {import('../types.js').Units} units
 * @param {import('../types.js').Orders} orders
 * @param {Set<string>} encircled Исходные провинции окружённых пешек.
 */
export function resolveMoves(units, orders, encircled) {
    const allUnits = Object.keys(units);
    const finalOrders = {};
    for (const id of allUnits) finalOrders[id] = orders[id] || { type: 'H' };

    // Отсекаем незаконные перемещения.
    for (const from of allUnits) {
        const o = finalOrders[from];
        if (o.type === 'M' && !getLegalMoves(from, units[from]).includes(o.to)) {
            finalOrders[from] = { type: 'H' };
        }
    }

    // HOLD поддерживает удержание. ATTACK усиливает приказ M и затем
    // может перевести поддерживающего в исходную провинцию юнита своей страны.
    function validSupport(supporter, order) {
        if (encircled.has(supporter) || encircled.has(order.supportUnit)) return false;
        if (!['S', 'SA'].includes(order.type) || !order.supportUnit || !units[order.supportUnit] || supporter === order.supportUnit) return false;
        const targetUnit = units[order.supportUnit];
        if (order.type === 'SA') {
            const targetOrder = finalOrders[order.supportUnit];
            return targetOrder?.type === 'M' && targetOrder.to === order.supportTo &&
                getLegalMoves(order.supportUnit, targetUnit).includes(targetOrder.to) &&
                getLegalMoves(supporter, units[supporter]).includes(order.supportUnit);
        }
        return finalOrders[order.supportUnit]?.type !== 'M' &&
            getLegalMoves(supporter, units[supporter]).includes(order.supportUnit);
    }

    // Поддержка обрезается любой атакой на поддерживающий регион,
    // кроме атаки из той провинции, на которую направлена поддержка.
    const cutSupports = new Set();
    for (const supporter of allUnits) {
        const o = finalOrders[supporter];
        if (!['S', 'SA'].includes(o.type) || !validSupport(supporter, o)) continue;
        const protectedFrom = o.type === 'SA' ? finalOrders[o.supportUnit].to : o.supportUnit;
        for (const attacker of allUnits) {
            const move = finalOrders[attacker];
            if (move.type === 'M' && move.to === supporter && attacker !== protectedFrom && !encircled.has(attacker)) {
                cutSupports.add(supporter);
                break;
            }
        }
    }

    const moveStrength = {};
    const holdStrength = {};
    for (const id of allUnits) {
        moveStrength[id] = encircled.has(id) ? 0 : 1;
        holdStrength[id] = moveStrength[id];
    }
    for (const supporter of allUnits) {
        const o = finalOrders[supporter];
        if (!['S', 'SA'].includes(o.type) || cutSupports.has(supporter) || !validSupport(supporter, o)) continue;
        if (o.type === 'SA') moveStrength[o.supportUnit] += 1;
        else holdStrength[o.supportUnit] += 1;
    }

    // Встречный приказ нельзя выполнить без перевеса над уходящим защитником.
    function canWinHeadToHead(from, to) {
        return units[from].color !== units[to].color && moveStrength[from] > moveStrength[to];
    }

    // Список атак по каждой провинции.
    const attacksByDestination = {};
    for (const from of allUnits) {
        const o = finalOrders[from];
        if (o.type !== 'M') continue;
        (attacksByDestination[o.to] ||= []).push(from);
    }

    // Сила атакующих складывается отдельно по каждой стране.
    // Если на одну провинцию одновременно идут разные страны, побеждает
    // страна с наибольшей суммарной силой. Если две или более стран
    // набрали одинаковую максимальную силу, возникает ничья и никто
    // не захватывает провинцию. Внутри победившей страны в регион входит
    // один юнит — с наибольшей личной силой (при равенстве — первый в units).
    const candidate = {};
    const attackStrengthByDestination = {};
    const tiedDestinations = new Set();
    for (const [destination, attackers] of Object.entries(attacksByDestination)) {
        const strengthByColor = new Map();
        for (const from of attackers) {
            const color = units[from].color;
            strengthByColor.set(color, (strengthByColor.get(color) || 0) + moveStrength[from]);
        }
        const rankedColors = [...strengthByColor.entries()].sort((a, b) => b[1] - a[1]);
        const topStrength = rankedColors[0][1];
        if (rankedColors.length > 1 && rankedColors[1][1] === topStrength) {
            tiedDestinations.add(destination);
            attackStrengthByDestination[destination] = 0;
            continue;
        }
        const winningColor = rankedColors[0][0];
        const winningAttackers = attackers.filter(from => units[from].color === winningColor);
        attackStrengthByDestination[destination] = topStrength;
        const rankedUnits = winningAttackers
            .map((from, index) => ({ from, strength: moveStrength[from], index }))
            .sort((a, b) => b.strength - a.strength || a.index - b.index);
        const opposite = finalOrders[destination];
        const winner = rankedUnits.find(({ from }) =>
            opposite?.type !== 'M' || opposite.to !== from || canWinHeadToHead(from, destination));
        if (winner) candidate[destination] = winner.from;
    }

    const result = {};
    // Стек рекурсии позволяет распознавать циклические перемещения из 3+
    // юнитов. Такие цепочки освобождают регионы одновременно и могут пройти.
    const resolving = new Map();
    const resolvingStack = [];
    function canMove(from) {
        if (result[from] !== undefined) return result[from];
        const order = finalOrders[from];
        if (order.type !== 'M' || candidate[order.to] !== from) return (result[from] = false);

        const destination = order.to;
        const defender = units[destination];
        if (!defender) return (result[from] = true);

        const defenderOrder = finalOrders[destination] || { type: 'H' };
        if (defenderOrder.type === 'M') {
            // Встречные перемещения: это отдельный конфликт, а не обычное
            // освобождение региона. Союзники не могут поменяться местами.
            if (defenderOrder.to === from) {
                return (result[from] = canWinHeadToHead(from, destination));
            }

            // Отмечаем текущий юнит в стеке. Если его цель уже находится
            // в стеке, обнаружен цикл из 3+ перемещений: все участники цикла
            // покидают свои регионы одновременно.
            resolving.set(from, resolvingStack.length);
            resolvingStack.push(from);
            if (resolving.has(destination)) {
                const cycleStart = resolving.get(destination);
                for (const cycleUnit of resolvingStack.slice(cycleStart)) {
                    result[cycleUnit] = true;
                }
                resolvingStack.pop();
                resolving.delete(from);
                return true;
            }

            const defenderLeaves = canMove(destination);
            resolvingStack.pop();
            resolving.delete(from);
            if (result[from] !== undefined) return result[from];
            if (defenderLeaves) return (result[from] = true);

            // Если защитник приказал MOVE, но его приказ сорвался, он
            // остаётся без защиты. Вражеская атака любой положительной силы
            // может его выбить; союзники друг друга не вытесняют.
            if (defender.color === units[from].color) return (result[from] = false);
            return (result[from] = attackStrengthByDestination[destination] > 0);
        }

        // Защитник остался на месте. Свой юнит не вытесняем;
        // вражеский можно выбить, если атака сильнее его защиты.
        if (defender.color === units[from].color) return (result[from] = false);
        const defenseStrength = holdStrength[destination];
        return (result[from] = attackStrengthByDestination[destination] > defenseStrength);
    }
    for (const from of allUnits) canMove(from);

    const successfulMoves = {};
    const dislodgedUnits = {};
    for (const from of allUnits) {
        if (result[from]) {
            const to = finalOrders[from].to;
            successfulMoves[from] = to;
            if (units[to] && !result[to]) dislodgedUnits[to] = units[to];
        }
    }

    // При успешной атаке один поддерживающий юнит может последовать
    // в освободившуюся провинцию атакующего. Несколько поддержек SA
    // по-прежнему складываются в moveStrength. Вслед за атакующим
    // можно пойти только туда, где нет другого успешного перемещения.
    const occupiedDestinations = new Set(Object.values(successfulMoves));
    for (const supporter of allUnits) {
        const o = finalOrders[supporter];
        if (o.type !== 'SA' || cutSupports.has(supporter) || !validSupport(supporter, o) || !result[o.supportUnit]) continue;
        if (units[supporter].color !== units[o.supportUnit].color) continue;
        if (dislodgedUnits[supporter] || occupiedDestinations.has(o.supportUnit)) continue;
        successfulMoves[supporter] = o.supportUnit;
        occupiedDestinations.add(o.supportUnit);
    }
    return { successfulMoves, dislodgedUnits };
}
