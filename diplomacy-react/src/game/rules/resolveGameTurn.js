import { coastalProvinces } from '../data/board.js';
import { isEncircled } from './encirclement.js';
import { executeCombat } from './executeTurn.js';
import { applyRetreats } from './retreats.js';
import { getLegalMoves } from './movement.js';
import { finishReinforcements } from './reinforcements.js';

/** Текущий тип юнита меняется на противоположный. */
export function conversionTarget(type) {
  return type === 'army' ? 'fleet' : 'army';
}

/** Начинает переоборудование одновременно со всеми приказами текущего хода. */
function beginConversions(position, orders) {
  const units = { ...position.units };
  for (const [id, order] of Object.entries(orders)) {
    const unit = units[id];
    if (order.type === 'C' && unit && !unit.conversion && coastalProvinces.has(id)) {
      units[id] = { ...unit, conversion: { completesAt: position.turn + 2 } };
    }
  }
  return units;
}

/** Любая допустимая вражеская атака уничтожает переоборудуемый юнит до расчёта боя. */
function removeAttackedConversions(units, orders) {
  const destroyed = new Map();
  for (const [from, order] of Object.entries(orders)) {
    if (order.type !== 'M') continue;
    const attacker = units[from];
    const victim = units[order.to];
    if (attacker && victim?.conversion && attacker.color !== victim.color &&
      getLegalMoves(from, attacker).includes(order.to)) {
      destroyed.set(order.to, victim);
    }
  }
  for (const id of destroyed.keys()) delete units[id];
  return destroyed;
}

/** Обновляет независимые трёхходовые штрафы за боевые потери. */
function updatePenalties(previous, turn, lostUnits) {
  const penalties = {};
  for (const [color, expirations] of Object.entries(previous ?? {})) {
    const active = expirations.filter(expiresAt => expiresAt > turn);
    if (active.length) penalties[color] = active;
  }
  for (const unit of lostUnits) {
    (penalties[unit.color] ??= []).push(turn + 3);
  }
  return penalties;
}

/**
 * Разрешает игровой ход с переоборудованием и временными потерями снабжения.
 * @param {import('../types.js').Position} position
 * @param {import('../types.js').Orders} orders
 */
export function resolveGameTurn(position, orders) {
  const encircled = new Set(Object.keys(position.units).filter(id => isEncircled(position, id)));
  const units = beginConversions(position, orders);
  const destroyedConversions = removeAttackedConversions(units, orders);
  const activeOrders = Object.fromEntries(Object.entries(orders).filter(([id]) => units[id] && !units[id].conversion));
  const combat = executeCombat({ ...position, units }, activeOrders, encircled);
  const next = combat.position;
  const events = Array.from(destroyedConversions.keys(), id => id + ': юнит уничтожен при переоборудовании');

  for (const [id, unit] of Object.entries(next.units)) {
    if (unit.conversion && unit.conversion.completesAt <= next.turn) {
      const type = conversionTarget(unit.type);
      next.units[id] = { type, color: unit.color };
      events.push(id + ': готов ' + (type === 'fleet' ? 'флот' : 'пеший юнит'));
    } else if (unit.breakthroughTurn !== undefined && unit.breakthroughTurn < next.turn) {
      const current = { ...unit };
      delete current.breakthroughTurn;
      next.units[id] = current;
    }
  }

  const conversionLosses = [...destroyedConversions.values()];
  const inevitableLosses = combat.retreats.filter(({ to, unit }) => (!to || next.units[to]) && unit.type === 'army')
    .map(({ unit }) => unit);
  next.lossPenalties = updatePenalties(position.lossPenalties, next.turn, [...conversionLosses, ...inevitableLosses]);

  finishReinforcements(next, position.pendingArmies, events, combat.retreats);
  const { retreatLog, destroyedUnits } = applyRetreats(next, combat.retreats);
  events.push(...retreatLog);
  next.lossPenalties = updatePenalties(position.lossPenalties, next.turn,
    [...conversionLosses, ...destroyedUnits.filter(unit => unit.type === 'army')]);
  return { position: next, events };
}
