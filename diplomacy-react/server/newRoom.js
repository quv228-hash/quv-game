import { execFile, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { networkInterfaces } from 'node:os';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { requestReset, resetPending } from './roomStorage.js';

const exec = promisify(execFile);
const url = new URL(process.argv[2] || 'http://10.149.133.130:8080/');
if (url.protocol !== 'http:' || !/^[0-9.]+$/.test(url.hostname) || url.username || url.password) {
  throw new Error('Укажите локальный IPv4-адрес игрового сервера.');
}

const roomUrl = new URL('/api/room', url);
const options = () => ({ signal: AbortSignal.timeout(2500) });

/** Проверяет, что на порту отвечает игровой сервер. */
async function serverIsReady() {
  let response;
  try {
    response = await fetch(roomUrl, options());
  } catch (error) {
    if (error.cause?.code === 'ECONNREFUSED') return false;
    throw error;
  }
  if (response.status !== 401) throw new Error('Этот порт занят другим приложением.');
  const body = await response.json();
  if (body.error !== 'Сессия не найдена. Войдите в комнату заново.') {
    throw new Error('По этому адресу нет игрового сервера.');
  }
  return true;
}

/** Запускает сервер на локальном адресе игры, если он ещё не запущен. */
async function ensureServer() {
  const localAddress = Object.values(networkInterfaces()).flat().some(info => info.address === url.hostname);
  if (!localAddress) throw new Error('Адрес игры недоступен. Проверьте подключение к сети ZeroTier.');
  if (await serverIsReady()) return;

  const entry = fileURLToPath(new URL('./index.js', import.meta.url));
  const child = spawn(process.execPath, [entry], {
    env: { ...process.env, GAME_HOST: url.hostname, GAME_PORT: url.port || '80' },
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
  });
  await new Promise((resolve, reject) => {
    child.once('spawn', resolve);
    child.once('error', reject);
  });
  child.unref();

  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    if (await serverIsReady()) return;
    if (child.exitCode !== null) break;
    await delay(100);
  }
  throw new Error('Не удалось запустить игровой сервер.');
}

async function newRoom() {
  await ensureServer();
  if (process.argv.includes('--check')) {
    console.log('Игровой сервер доступен. Текущая комната сохранена.');
    return;
  }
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
}

try {
  await newRoom();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
