import assert from 'node:assert/strict';
import test from 'node:test';
import { act, createRoom, joinRoom, readLobby, readRoom } from '../server/room.js';
import { soleSupplyOwner } from '../src/game/rules/position.js';
import { createGame, gameReducer } from '../src/game/state/gameReducer.js';

const red = '#e74c3c';
const green = '#2ecc71';

test('победу можно объявить только при одном владельце центров снабжения', () => {
    const state = { ...createGame(), color: red };
    const position = { ...state.position, regionOwners: { mos: red, ukr: green } };
    assert.equal(soleSupplyOwner({ ...position, regionOwners: {} }), undefined);
    assert.equal(soleSupplyOwner({ ...position, regionOwners: { mos: red, con: green } }), undefined);
    assert.equal(soleSupplyOwner(position), red);
    assert.equal(gameReducer({ ...state, color: green, position }, { type: 'victory' }).position.winner, undefined);
    const ended = gameReducer({ ...state, position }, { type: 'victory' });
    assert.equal(ended.position.winner, red);
    assert.equal(gameReducer(ended, { type: 'advance' }), ended);
});

test('сервер принимает объявление только от победившей страны и сохраняет победителя для всех', () => {
    const { room, token: host } = createRoom(2, red);
    const opponent = joinRoom(room, room.code, green);
    const victory = token => act(room, token, { type: 'action', kind: 'victory', turn: room.position.turn });
    assert.throws(() => victory(opponent), /единственная страна/);
    room.position.regionOwners = { mos: red, ukr: green };
    assert.throws(() => victory(opponent), /единственная страна/);
    assert.equal(victory(host).view.position.winner, red);
    assert.equal(readRoom(JSON.parse(JSON.stringify(room)), opponent).position.winner, red);
    assert.throws(() => victory(host), /уже завершена/);
    assert.throws(() => readLobby(room, room.code), /уже завершена/);
});
