import assert from 'node:assert/strict';
import test from 'node:test';
import { act, createRoom, joinRoom, readLobby, readRoom } from '../server/room.js';

test('личные сообщения доступны только участникам переписки, в том числе после готовности', () => {
  const red = '#e74c3c';
  const green = '#2ecc71';
  const orange = '#f39c12';
  const { room, token: host } = createRoom(3, red);
  const first = joinRoom(room, room.code, green);
  const second = joinRoom(room, room.code, orange);
  act(room, first, { kind: 'ready', turn: 1 });

  const message = (token, color, text) => act(room, token, { kind: 'message', value: { color, text } });
  assert.throws(() => message(first, green, 'Самому себе'), /другого игрока/);
  assert.throws(() => message(first, '#9b59b6', 'Пустая страна'), /другого игрока/);
  assert.throws(() => message(first, orange, '   '), /500/);
  assert.throws(() => message(first, orange, 'x'.repeat(501)), /500/);
  assert.throws(() => message('invalid', orange, 'Привет'), /Сессия/);

  const result = message(first, orange, '  Предлагаю союз.  ');
  assert.equal(result.view.ready, true);
  assert.equal(result.view.position.turn, 1);
  assert.equal(result.view.messages.length, 1);
  const [{ id }] = result.view.messages;
  assert.deepEqual(result.view.messages, [{ id, fromColor: green, text: 'Предлагаю союз.',
    outgoing: true, peerColor: orange }]);

  const restored = JSON.parse(JSON.stringify(room));
  assert.deepEqual(readRoom(restored, second).messages, [{ id, fromColor: green, text: 'Предлагаю союз.',
    outgoing: false, peerColor: green }]);
  assert.deepEqual(readRoom(restored, host).messages, []);
  assert.equal(readLobby(restored, room.code).messages, undefined);
});
