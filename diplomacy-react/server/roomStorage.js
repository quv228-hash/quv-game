import { randomUUID } from 'node:crypto';
import { existsSync, linkSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const savePath = process.env.GAME_SAVE || fileURLToPath(new URL('../.room.json', import.meta.url));
const resetPath = savePath + '.reset';

/** Атомарно публикует команду для процесса, который владеет комнатой. */
export function requestReset(createToken) {
  const temp = resetPath + '.' + randomUUID() + '.tmp';
  try {
    writeFileSync(temp, JSON.stringify({ createToken }), { mode: 0o600 });
    linkSync(temp, resetPath);
  } finally {
    rmSync(temp, { force: true });
  }
}

/** Проверяет, осталась ли необработанная команда. */
export function resetPending() {
  return existsSync(resetPath);
}

/** Возвращает команду сброса или null, если её нет. */
export function readReset() {
  if (!resetPending()) return null;
  try {
    return JSON.parse(readFileSync(resetPath, 'utf8') || '{}');
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

/** Удаляет активное сохранение. */
export function deleteRoomSave() {
  rmSync(savePath, { force: true });
  rmSync(savePath + '.tmp', { force: true });
}

/** Подтверждает выполнение команды после обновления состояния. */
export function finishReset() {
  rmSync(resetPath, { force: true });
}
