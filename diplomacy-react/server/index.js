import { createServer } from 'node:http';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { basename, extname, join } from 'node:path';
import { act, createRoom, joinRoom, readRoom, RoomError } from './room.js';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const savePath = process.env.GAME_SAVE || fileURLToPath(new URL('../.room.json', import.meta.url));
const port = Number(process.env.GAME_PORT || 8080);
const host = process.env.GAME_HOST || '127.0.0.1';
const contentTypes = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
let room = null;

try {
  room = JSON.parse(readFileSync(savePath, 'utf8'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

/** Сохраняет изменения перед ответом клиенту. */
function save(next) {
  const temp = savePath + '.tmp';
  writeFileSync(temp, JSON.stringify(next), { mode: 0o600 });
  renameSync(temp, savePath);
  room = next;
}

function json(response, status, value) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(value));
}

/** Принимает небольшой JSON-запрос игровой команды. */
async function readBody(request) {
  if (request.headers['content-type']?.split(';')[0] !== 'application/json') {
    throw new RoomError('Ожидается JSON.', 415);
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 4096) throw new RoomError('Запрос слишком большой.', 413);
    chunks.push(chunk);
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!value || Array.isArray(value) || typeof value !== 'object') throw new Error();
    return value;
  } catch {
    throw new RoomError('Неверный формат запроса.');
  }
}

async function serveApi(request, response, path) {
  const token = request.headers.authorization?.replace(/^Bearer /, '');
  if (request.method === 'GET' && path === '/api/room') {
    json(response, 200, readRoom(room, token));
    return;
  }
  if (request.method !== 'POST' || !['/api/create', '/api/join', '/api/action'].includes(path)) {
    throw new RoomError('Маршрут не найден.', 404);
  }
  const body = await readBody(request);
  if (path === '/api/create') {
    if (room) throw new RoomError('На сервере уже открыта комната. Войдите по её коду.', 409);
    const created = createRoom(body.capacity, body.color);
    save(created.room);
    json(response, 201, { token: created.token, view: readRoom(room, created.token) });
    return;
  }

  const next = structuredClone(room);
  if (path === '/api/join') {
    const joined = joinRoom(next, body.code, body.color);
    save(next);
    json(response, 200, { token: joined, view: readRoom(room, joined) });
    return;
  }
  const result = act(next, token, body);
  save(next);
  json(response, 200, result);
}

/** Отдаёт только index.html и сборку из assets. */
async function serveStatic(request, response, path) {
  const file = path === '/' ? 'index.html' : basename(path);
  const type = contentTypes[extname(file)];
  if (request.method !== 'GET' || !type || (path !== '/' && !/^\/assets\/[\w.-]+\.(js|css)$/.test(path))) {
    throw new RoomError('Страница не найдена.', 404);
  }

  let data;
  try {
    data = await readFile(join(dist, path === '/' ? file : 'assets/' + file));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    throw new RoomError(path === '/' ? 'Сначала соберите игру командой npm run build.' : 'Файл не найден.', 404);
  }
  response.writeHead(200, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff' });
  response.end(data);
}

createServer(async (request, response) => {
  try {
    const path = new URL(request.url, 'http://localhost').pathname;
    if (path.startsWith('/api/')) await serveApi(request, response, path);
    else await serveStatic(request, response, path);
  } catch (error) {
    if (!(error instanceof RoomError)) console.error(error);
    if (!response.destroyed && !response.headersSent) {
      json(response, error instanceof RoomError ? error.status : 500,
        { error: error instanceof RoomError ? error.message : 'Ошибка сервера.' });
    }
  }
}).listen(port, host, () => console.log(`Diplomacy: http://${host}:${port}/?online=1`));