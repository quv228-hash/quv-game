import { countForCountry, placementError } from './position.js';

/**
 * Размещает готовые пешки после боя, если центр и место в лимите сохранились.
 * @param {import('../types.js').Position} position Позиция после завершения хода.
 * @param {import('../types.js').Position['pendingArmies']} previous Очередь перед ходом.
 * @param {string[]} events Сообщения о событиях хода.
 * @param {Array<{to?: string, unit: import('../types.js').Unit}>} [retreats] Запланированные отступления.
 */
export function finishReinforcements(position, previous, events, retreats = []) {
  if (!previous) return;
  const pending = { ...previous };

  for (const [id, { color, readyAt }] of Object.entries(previous)) {
    if (position.regionOwners[id] !== color) {
      delete pending[id];
      events.push(id + ': набор пешки отменён, центр потерян');
      continue;
    }
    if (readyAt > position.turn) continue;

    delete pending[id];
    const { limit, unitCount } = countForCountry(position, color);
    const returning = retreats.filter(({ to, unit }) =>
      to && to !== id && !position.units[to] && unit.color === color).length;
    const error = placementError(position, id, 'army', color);
    if (error || unitCount + returning >= limit) {
      events.push(id + ': набор пешки отменён. ' + (error || 'Нет места в лимите.'));
      continue;
    }

    position.units[id] = { type: 'army', color };
    events.push(id + ': пешка готова');
  }

  if (Object.keys(pending).length) position.pendingArmies = pending;
}
