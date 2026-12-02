import { coastalProvinces, homeCenters, seaProvinces } from '../data/board.js';
import { countries } from '../data/countries.js';
import { countForCountry, placementError, soleSupplyOwner } from '../rules/position.js';
import { resolveGameTurn } from '../rules/resolveGameTurn.js';
import { chooseOrder, clearedSelection, escapeSelection, selectProvince } from './selection.js';

/** Создаёт начальную позицию с домашними центрами и пустой картой юнитов. */
export function createGame() {
  const regionOwners = Object.fromEntries(
    Object.entries(homeCenters).flatMap(([color, centers]) => centers.map(id => [id, color])),
  );
  return {
    position: { units: {}, regionOwners, turn: 1 },
    orders: {}, history: [], color: 'none', unitType: 'army', mode: 'orders',
    mapMode: 'battle', ...clearedSelection, escapeTarget: null,
    status: 'Кликните на свой юнит, затем на соседнюю провинцию, чтобы отдать приказ.',
  };
}

/** Проверяет лимит войск для всех стран. */
export function hasOverLimit(position) {
  return Object.keys(homeCenters).some(color => {
    const { limit, unitCount } = countForCountry(position, color);
    return unitCount > limit;
  });
}

/** Размещает подкрепление или удаляет лишний юнит. */
function editUnits(state, id) {
  const { color, unitType, position } = state;
  if (color === 'none') return { ...state, status: 'Выберите страну!' };
  const existing = position.pendingArmies?.[id];
  if (existing?.color === color && unitType === 'army') {
    const pendingArmies = { ...position.pendingArmies };
    delete pendingArmies[id];
    return { ...state, position: { ...position, pendingArmies }, status: 'Набор пешки отменён: ' + id };
  }
  const { limit, unitCount } = countForCountry(position, color);
  const units = { ...position.units };
  if (units[id]?.color === color) {
    if (unitCount <= limit) return { ...state, status: 'Удалять юнитов можно только при переборе лимита.' };
    delete units[id];
    return { ...state, position: { ...position, units }, status: `Юнит в ${id} удалён (был перебор).` };
  }

  if (existing) return { ...state, status: 'В этом центре уже готовится пешка.' };
  const name = countries.find(country => country.color === color)?.name;
  const waiting = Object.values(position.pendingArmies ?? {}).filter(army => army.color === color).length;
  if (unitCount + waiting >= limit) return { ...state, status: 'Нет места в лимите: ' + unitCount + ' юнитов, '
    + waiting + ' в наборе, лимит ' + limit + '.' };
  const error = placementError(position, id, unitType, color);
  if (error) return { ...state, status: '❌ ' + error };

  if (unitType === 'army' && position.turn > 1) {
    const readyAt = position.turn + 2;
    const pendingArmies = { ...position.pendingArmies, [id]: { color, readyAt } };
    return { ...state, position: { ...position, pendingArmies },
      status: 'Пешка в ' + id + ' будет готова к ходу ' + readyAt + '. Повторный клик пешкой отменит набор.' };
  }

  units[id] = { type: unitType, color };
  return { ...state, position: { ...position, units }, status: (unitType === 'army' ? 'Пешка' : 'Флот') + ' для ' + name + ': размещение выполнено!' };
}

/** Меняет владельца сухопутной провинции. */
function captureProvince(state, id) {
  if (seaProvinces.has(id)) return { ...state, status: 'Морские регионы нельзя захватывать или окрашивать: они не принадлежат ни одной стране.' };
  const regionOwners = { ...state.position.regionOwners };
  if (state.color === 'none') delete regionOwners[id];
  else regionOwners[id] = state.color;
  return { ...state, position: { ...state.position, regionOwners } };
}

/** Ставит приказ на переоборудование своего прибрежного юнита. */
function queueConversion(state, id) {
  const unit = state.position.units[id];
  if (state.selected !== id || !unit || unit.color !== state.color || !coastalProvinces.has(id) || unit.conversion) {
    return { ...state, status: 'Для переоборудования выберите свой юнит на побережье.' };
  }
  return {
    ...state, ...clearedSelection, orders: { ...state.orders, [id]: { type: 'C' } },
    status: 'Запланировано переоборудование на два хода: ' + id,
  };
}

/** Завершает ход и сохраняет снимок позиции для отмены. */
function advance(state) {
  if (hasOverLimit(state.position)) return { ...state, status: 'Нельзя завершить ход: у кого-то перебор юнитов. Удалите лишних.' };
  const hasConversion = Object.values(state.position.units).some(unit => unit.conversion);
  const hasReinforcements = Object.keys(state.position.pendingArmies ?? {}).length > 0;
  if (!Object.keys(state.orders).length && !hasConversion && !hasReinforcements) return { ...state, status: 'Нет приказов для выполнения.' };
  const { position, events } = resolveGameTurn(state.position, state.orders);
  return {
    ...state, ...clearedSelection, position, mode: 'orders', orders: {},
    history: [...state.history, state.position],
    status: events.length
      ? 'Ход выполнен. ' + events.join('; ')
      : 'Ход выполнен. Поддержки учтены, конфликты разрешены.',
  };
}

/** Обновляет игровое состояние по действиям интерфейса. */
export function gameReducer(state, { type, value }) {
  if (state.position.winner && type !== 'map' && type !== 'country') return state;
  switch (type) {
    case 'country': return { ...state, color: value.color, status: `Выбрано: ${value.name}` };
    case 'map': return { ...state, mapMode: value };
    case 'unit': return { ...state, unitType: value, status: `Выбран тип: ${value === 'army' ? 'Пешка (круг)' : 'Флот (треугольник)'}` };
    case 'mode': {
      if (state.mode === value) return { ...state, mode: 'orders', status: 'Для приказов выберите свой юнит.' };
      return { ...state, ...clearedSelection, mode: value, status: value === 'capture'
        ? 'Режим захвата включён: выберите страну флагом и нажмите на сухопутную провинцию. Нажмите кнопку ещё раз для выхода.'
        : 'Режим размещения: кликните по провинции.' };
    }
    case 'province':
      if (state.mode === 'placement') return editUnits(state, value);
      if (state.mode === 'capture') return captureProvince(state, value);
      return selectProvince(state, value);
    case 'conversion': return queueConversion(state, value);
    case 'order': return chooseOrder(state, value);
    case 'escape': return escapeSelection(state);
    case 'advance': return advance(state);
    case 'victory':
      if (state.color !== soleSupplyOwner(state.position)) return state;
      return { ...state, ...clearedSelection, orders: {}, position: { ...state.position, winner: state.color } };
    case 'undo': {
      if (!state.history.length) return { ...state, status: 'Нечего отменять (история пуста).' };
      const history = state.history.slice(0, -1);
      return { ...state, ...clearedSelection, history, orders: {}, position: state.history.at(-1),
        status: `↩ Отмена хода. Осталось отмен: ${history.length}` };
    }
    default: return state;
  }
}