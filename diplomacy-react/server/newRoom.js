import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { promisify } from 'node:util';
import { requestReset, resetPending } from './roomStorage.js';

const exec = promisify(execFile);
const url = new URL(process.argv[2] || 'http://10.149.133.130:8080/');
if (url.protocol !== 'http:' || !/^[0-9.]+$/.test(url.hostname) || url.username || url.password) {
  throw new Error('Укажите локальный IPv4-адрес игрового сервера.');
}

const roomUrl = new URL('/api/room', url);
const options = () => ({ signal: AbortSignal.timeout(2500) });

// Проверяем, что сервер доступен, прежде чем отправить команду.
const check = await fetch(roomUrl, options());
if (check.status !== 401) throw new Error('По этому адресу нет игрового сервера.');
if (resetPending()) throw new Error('Сервер уже обрабатывает команду сброса.');

const token = randomBytes(32).toString('hex');
requestReset(token);
const deadline = Date.now() + 2500;
while (resetPending() && Date.now() < deadline) await delay(100);
if (resetPending()) throw new Error('Сервер ещё не подтвердил создание новой комнаты.');

const created = await fetch(roomUrl, { ...options(), headers: { Authorization: 'Bearer ' + token } });
if (!created.ok) throw new Error('Сервер не подтвердил вход в новую комнату.');

url.pathname = '/';
url.search = '?online=1';
url.hash = 'room-session=' + token;
if (process.argv.includes('--print-url')) {
  console.log(url.href);
} else {
  await exec('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', "Start-Process -FilePath '" + url.href + "'"]);
}
