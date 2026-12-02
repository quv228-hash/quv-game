import assert from 'node:assert/strict';
import test from 'node:test';
import { applyRetreats, planRetreats } from '../src/game/rules/retreats.js';
import { resolveGameTurn } from '../src/game/rules/resolveGameTurn.js';

const russian = '#e74c3c';
const austrian = '#f39c12';
const army = color => ({ type: 'army', color });
const fleet = color => ({ type: 'fleet', color });
const move = to => ({ type: 'M', to });
const support = (supportUnit, supportTo) => ({ type: 'SA', supportUnit, supportTo });
const retreat = (units, regionOwners, dislodged) => {
    const position = { units, regionOwners };
    return applyRetreats(position, planRetreats(position, dislodged));
};

test('RUM → BUD и BOH → VIE проходят одновременно с BUD → SER и VIE → TRI', () => {
    const units = {
        rum: army(russian), ukr: army(russian), boh: army(russian),
        bud: army(austrian), vie: army(austrian), gal: army(austrian),
    };
    const owners = { rum: russian, ukr: russian, boh: russian, bud: austrian, vie: austrian, gal: austrian, tri: austrian };
    const result = resolveGameTurn({ turn: 1, units, regionOwners: owners }, {
        rum: move('bud'), boh: move('vie'), vie: move('tri'), bud: move('ser'),
    });

    assert.deepEqual(result.position.units, {
        ukr: army(russian), gal: army(austrian), bud: army(russian), vie: army(russian),
        ser: army(austrian), tri: army(austrian),
    });
    assert.equal(result.position.regionOwners.ser, austrian);
    assert.deepEqual(result.events, []);
});

test('выбитая пешка захватывает нейтральную SER при отступлении', () => {
    const units = { bud: army(russian), vie: army(austrian) };
    const owners = { bud: russian, rum: russian, vie: austrian, tri: russian, gal: russian };
    const result = retreat(units, owners, { bud: army(austrian) });

    assert.deepEqual(result.retreatLog, ['bud → ser']);
    assert.deepEqual(result.destroyedUnits, []);
    assert.deepEqual(units.ser, army(austrian));
    assert.deepEqual(units.bud, army(russian));
    assert.equal(owners.ser, austrian);
});

test('при общем выходе распределяет отступления так, чтобы сохранить оба юнита', () => {
    const units = { bud: army(russian), rum: army(russian) };
    const owners = { bud: russian, rum: russian, ser: russian, vie: russian, sev: russian,
        ukr: russian, bul: russian, gal: austrian };
    const result = retreat(units, owners, { bud: army(austrian), rum: army(austrian) });

    assert.deepEqual(result.retreatLog, ['bud → tri', 'rum → gal']);
    assert.deepEqual(result.destroyedUnits, []);
    assert.deepEqual(units.tri, army(austrian));
    assert.deepEqual(units.gal, army(austrian));
});

test('выбитый флот может отступить на нейтральное побережье и запоминает море входа', () => {
    const units = { ion: fleet(russian), adr: fleet(russian), apu: army(russian), ven: army(russian), tri: army(russian) };
    const owners = {};
    const result = retreat(units, owners, { adr: fleet(austrian) });

    assert.deepEqual(result.retreatLog, ['adr → alb']);
    assert.deepEqual(result.destroyedUnits, []);
    assert.deepEqual(units.alb, { ...fleet(austrian), entrySea: 'adr' });
    assert.equal(owners.alb, austrian);
});

test('выбитый поддерживающий юнит не дублируется перемещением и отступлением', () => {
    const units = { ukr: army(russian), war: army(russian), gal: army(austrian), boh: army(austrian) };
    const regionOwners = { ukr: russian, war: russian, mos: russian, gal: austrian, boh: austrian };
    const result = resolveGameTurn({ turn: 1, units, regionOwners }, {
        ukr: move('gal'), war: support('ukr', 'gal'), gal: move('war'), boh: support('gal', 'war'),
    });

    assert.deepEqual(result.position.units, {
        boh: army(austrian), gal: army(russian), war: army(austrian), mos: army(russian),
    });
    assert.deepEqual(result.events, ['war → mos']);
});

function borderPosition() {
    return {
        turn: 3,
        units: { rum: army(russian), tri: army(russian), bud: army(austrian) },
        regionOwners: { rum: russian, tri: russian, gal: russian, vie: russian, bud: austrian },
    };
}

test('успешный TRI → SER имеет приоритет над назначенным отступлением BUD → SER', () => {
    const result = resolveGameTurn(borderPosition(), { rum: move('bud'), tri: move('ser') });
    assert.equal(result.position.regionOwners.ser, russian);
    assert.deepEqual(result.position.units, { bud: army(russian), ser: army(russian) });
    assert.deepEqual(result.events, ['bud: пешка уничтожена — провинцию ser раньше занял прибывший юнит']);
    assert.deepEqual(result.position.lossPenalties[austrian], [7]);
});

test('готовая пешка в SER выставляется раньше отступавшей из BUD', () => {
    const initial = borderPosition();
    initial.regionOwners.ser = austrian;
    initial.pendingArmies = { ser: { color: austrian, readyAt: 4 } };
    const result = resolveGameTurn(initial, { rum: move('bud'), tri: move('bud') });

    assert.equal(result.position.regionOwners.ser, austrian);
    assert.deepEqual(result.position.units.ser, army(austrian));
    assert.deepEqual(result.events, [
        'ser: пешка готова',
        'bud: пешка уничтожена — провинцию ser раньше занял прибывший юнит',
    ]);
    assert.deepEqual(result.position.lossPenalties[austrian], [7]);
});

test('пешка, которая отступила на прошлом ходу, может отступить снова по обычным правилам', () => {
    const first = resolveGameTurn(borderPosition(), { rum: move('bud') }).position;
    const second = resolveGameTurn(first, { tri: move('ser') });

    assert.equal(second.position.units.ser.color, russian);
    assert.equal(second.position.units.alb.color, austrian);
    assert.equal(second.position.regionOwners.alb, austrian);
    assert.deepEqual(second.events, ['ser → alb']);
});

test('свободная нейтральная SER доступна, когда в дружескую TRI уже вошла пешка из VIE', () => {
    const russianArmy = army(russian);
    const austrianArmy = army(austrian);
    const units = { bud: russianArmy, tri: austrianArmy, vie: russianArmy };
    const owners = { bud: russian, tri: austrian, vie: russian, rum: russian, gal: russian };
    const position = { units, regionOwners: owners };
    const plans = planRetreats(position, { bud: austrianArmy }, { ...owners, bud: austrian }, new Set(['bud', 'vie', 'tri']));
    const result = applyRetreats(position, plans);

    assert.deepEqual(result.retreatLog, ['bud → ser']);
    assert.deepEqual(result.destroyedUnits, []);
    assert.deepEqual(units.ser, austrianArmy);
    assert.deepEqual(units.tri, austrianArmy);
    assert.equal(owners.ser, austrian);
});
