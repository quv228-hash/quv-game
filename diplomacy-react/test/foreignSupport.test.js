import assert from 'node:assert/strict';
import test from 'node:test';
import { act, createRoom, joinRoom, readRoom } from '../server/room.js';
import { resolveGameTurn } from '../src/game/rules/resolveGameTurn.js';

const russian = '#e74c3c';
const austrian = '#f39c12';
const german = '#8b5a2b';
const army = color => ({ type: 'army', color });
const move = to => ({ type: 'M', to });

test('российская поддержка позволяет Австрии занять SER, а поддерживающая пешка остаётся в RUM', () => {
    const { room, token: one } = createRoom(3, russian);
    const two = joinRoom(room, room.code, austrian);
    const three = joinRoom(room, room.code, german);
    room.position = {
        turn: 1,
        regionOwners: { rum: russian, sev: russian, bud: austrian, vie: austrian, ser: german, gre: german },
        units: { rum: army(russian), bud: army(austrian), ser: army(german) },
    };

    const command = (token, kind, value, selection) => act(room, token, { turn: 1, kind, value, selection });
    let selection = command(one, 'province', 'rum').selection;
    selection = command(one, 'order', 'support', selection).selection;
    selection = command(one, 'province', 'bud', selection).selection;
    selection = command(one, 'order', 'support-attack', selection).selection;
    command(one, 'province', 'ser', selection);

    assert.deepEqual(readRoom(room, one).orders.rum, { type: 'SA', supportUnit: 'bud', supportTo: 'ser' });
    assert.deepEqual(readRoom(room, two).orders, {});
    assert.throws(() => command(two, 'order', 'support', { selected: 'rum' }), /Недопустимый приказ/);

    selection = command(two, 'province', 'bud').selection;
    command(two, 'province', 'ser', selection);
    for (const token of [one, two, three]) command(token, 'ready');

    assert.deepEqual(room.position.units, { rum: army(russian), ser: army(austrian), gre: army(german) });
    assert.equal(room.position.regionOwners.bud, austrian);
});

test('поддержка удержания другой страны учитывается при расчёте обороны', () => {
    const position = {
        turn: 1,
        regionOwners: { mos: russian, war: russian, ukr: austrian, sev: austrian, rum: german, bul: german },
        units: { mos: army(russian), war: army(russian), ukr: army(austrian), rum: army(german) },
    };
    const orders = { mos: move('ukr'), war: move('ukr') };
    assert.equal(resolveGameTurn(position, orders).position.units.ukr.color, russian);

    const defended = resolveGameTurn(position, { ...orders, rum: { type: 'S', supportUnit: 'ukr' } });
    assert.deepEqual(defended.position.units, position.units);
});
