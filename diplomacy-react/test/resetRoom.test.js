import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { once } from 'node:events';
import { access, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const exec = promisify(execFile);
const entry = fileURLToPath(new URL('../server/index.js', import.meta.url));
const reset = fileURLToPath(new URL('../server/resetRoom.js', import.meta.url));
const newRoom = fileURLToPath(new URL('../server/newRoom.js', import.meta.url));

test('сброс работающей комнаты удаляет сохранение и сессию', { timeout: 10000 }, async t => {
  const temp = await mkdtemp(join(tmpdir(), 'diplomacy-reset-test-'));
  const save = join(temp, 'room.json');
  await writeFile(save, '');
  const env = { ...process.env, GAME_HOST: '127.0.0.1', GAME_PORT: '0', GAME_SAVE: save };
  const server = spawn(process.execPath, [entry], { env, stdio: ['ignore', 'pipe', 'inherit'] });
  t.after(async () => {
    if (server.exitCode === null && server.signalCode === null) {
      const stopped = once(server, 'exit');
      server.kill();
      await stopped;
    }
    await rm(temp, { recursive: true, force: true });
  });

  const [line] = await once(server.stdout, 'data');
  const url = new URL(String(line).trim().split(' ')[1]);
  const create = () => fetch(new URL('/api/create', url), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ capacity: 2, color: '#e74c3c' }),
  });

  const original = await create();
  assert.equal(original.status, 201);
  const old = await original.json();
  await access(save);

  const result = await exec(process.execPath, [reset], { env });
  assert.match(result.stdout, /Партия сброшена/);
  await assert.rejects(access(save), { code: 'ENOENT' });

  const oldSession = await fetch(new URL('/api/room', url), {
    headers: { Authorization: 'Bearer ' + old.token },
  });
  assert.equal(oldSession.status, 401);

  const replacement = await create();
  assert.equal(replacement.status, 201);
  const fresh = await replacement.json();
  assert.notEqual(fresh.view.code, old.view.code);
  assert.equal(fresh.view.position.turn, 1);
  assert.deepEqual(fresh.view.position.units, {});

  const joined = await fetch(new URL('/api/join', url), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: fresh.view.code, color: '#2ecc71' }),
  });
  assert.equal(joined.status, 200);
  const guest = await joined.json();

  const shortcut = await exec(process.execPath, [newRoom, url.href, '--print-url'], { env });
  const browserUrl = new URL(shortcut.stdout.trim());
  const token = new URLSearchParams(browserUrl.hash.slice(1)).get('room-session');
  for (const previous of [fresh.token, guest.token]) {
    const response = await fetch(new URL('/api/room', url), {
      headers: { Authorization: 'Bearer ' + previous },
    });
    assert.equal(response.status, 401);
  }

  const response = await fetch(new URL('/api/room', url), {
    headers: { Authorization: 'Bearer ' + token },
  });
  assert.equal(response.status, 200);
  const view = await response.json();
  assert.notEqual(view.code, fresh.view.code);
  assert.equal(view.capacity, fresh.view.capacity);
  assert.deepEqual(view.players, [{ color: fresh.view.color, ready: false }]);
  assert.equal(view.position.turn, 1);
});
