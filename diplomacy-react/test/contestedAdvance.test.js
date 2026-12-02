import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveGameTurn } from '../src/game/rules/resolveGameTurn.js';

const russian = '#e74c3c';
const german = '#8b5a2b';
const army = color => ({ type: 'army', color });

test('PRU входит в BER, когда поддержанная атака BER выигрывает встречный бой за SIL', () => {
  const orders = {
    pru: { type: 'M', to: 'ber' },
    sil: { type: 'M', to: 'ber' },
    ber: { type: 'M', to: 'sil' },
    mun: { type: 'SA', supportUnit: 'ber', supportTo: 'sil' },
  };
  const regionOwners = { pru: russian, sil: russian, boh: russian, ber: german, mun: german, kie: german };

  for (const russianOrigins of [['pru', 'sil'], ['sil', 'pru']]) {
    const units = {
      ...Object.fromEntries(russianOrigins.map(id => [id, army(russian)])),
      ber: army(german),
      mun: army(german),
    };
    const { position, events } = resolveGameTurn({ turn: 1, units, regionOwners }, orders);
    assert.deepEqual(position.units, {
      ber: army(russian), sil: army(german), mun: army(german), boh: army(russian),
    });
    assert.equal(position.regionOwners.ber, russian);
    assert.equal(position.regionOwners.sil, german);
    assert.deepEqual(events, ['sil → boh']);
    assert.deepEqual(position.lossPenalties, {});
  }
});
