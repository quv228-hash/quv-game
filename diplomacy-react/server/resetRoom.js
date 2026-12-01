import { setTimeout as delay } from 'node:timers/promises';
import { requestReset, resetPending } from './roomStorage.js';

requestReset();

const deadline = Date.now() + 2500;
while (resetPending() && Date.now() < deadline) {
  await delay(100);
}

console.log(resetPending()
  ? 'Сервер не подтвердил сброс. Сохранение будет очищено при следующем запуске сервера.'
  : 'Партия сброшена. Обновите страницу и создайте новую комнату.');
