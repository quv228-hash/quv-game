import { countries } from '../data/countries.js';
import { getLegalMoves } from '../rules/movement.js';

export const clearedSelection = { selected: null, orderMode: null, supportTarget: null };

/** Сохраняет приказ и завершает выбор. */
function commitOrder(state, order, status) {
  return { ...state, ...clearedSelection, orders: { ...state.orders, [state.selected]: order }, status };
}

/** Удаляет приказ провинции и снимает выделение. */
function cancelOrder(state, id, status) {
  const orders = { ...state.orders };
  delete orders[id];
  return { ...state, ...clearedSelection, orders, escapeTarget: null, status };
}

/** Обрабатывает команды выбора типа приказа и подтипа поддержки. */
export function chooseOrder(state, choice) {
  const { selected, supportTarget, position: { units } } = state;
  if (!selected) return state;
  switch (choice) {
    case 'hold':
      return commitOrder(state, { type: 'H' }, `Приказ: ${selected} HOLD`);
    case 'move':
      return { ...state, orderMode: 'move', status: `Move: кликните на соседнюю провинцию для ${selected}` };
    case 'support':
      return { ...state, orderMode: 'support-select', supportTarget: null, status: 'Поддержка: нажмите на регион, где стоит ваш союзный юнит.' };
    case 'support-hold':
    case 'support-attack': {
      if (!supportTarget) return state;
      const isAttack = choice === 'support-attack';
      if (!getLegalMoves(selected, units[selected]).includes(supportTarget) || (isAttack && !units[supportTarget])) {
        return { ...state, status: isAttack
          ? 'Поддерживающий юнит должен иметь возможность перейти на провинцию атакующего.'
          : 'Этот юнит не может поддержать удержание выбранной провинции.' };
      }
      if (!isAttack) return commitOrder(state, { type: 'S', supportUnit: supportTarget }, `Приказ: ${selected} HOLD поддерживает юнит в ${supportTarget}`);
      return { ...state, orderMode: 'support-attack', status: `ATTACK: выберите цель, куда атакует юнит из ${supportTarget}.` };
    }
    default:
      return state;
  }
}

/** Выбирает юнит, начинает приказ или принимает цель в зависимости от стадии выбора. */
export function selectProvince(state, id) {
  const { selected, orderMode, supportTarget, position: { units }, orders } = state;
  const unit = units[id];
  if (selected === id && unit) {
    return cancelOrder(state, id, `Приказ юнита в ${id} отменён (если был), выделение снято.`);
  }
  if (!selected) {
    if (!unit) return state;
    const name = countries.find(country => country.color === unit.color)?.name;
    return { ...state, selected: id, orderMode: 'move', color: unit.color, escapeTarget: null,
      status: `Выбрана страна ${name}. Юнит в ${id} выбран. Кликните на соседа (Move) или выберите Hold/Support.` };
  }
  if (orderMode === 'support-select') {
    if (!unit) return { ...state, status: 'Выберите другой регион, в котором стоит союзный юнит.' };
    if (unit.color !== units[selected].color) {
      return { ...state, status: 'Нельзя поддерживать вражеский юнит. Выберите юнит своей страны.' };
    }
    return { ...state, supportTarget: id, orderMode: 'support-choice', status: `Выбран юнит в ${id}. Теперь выберите HOLD или ATTACK.` };
  }
  if (orderMode === 'support-attack') {
    if (!getLegalMoves(supportTarget, units[supportTarget]).includes(id)) {
      return { ...state, status: 'Выбранный атакующий юнит не может перейти в эту провинцию.' };
    }
    return commitOrder(state, { type: 'SA', supportUnit: supportTarget, supportTo: id },
      `Приказ: ${selected} ATTACK поддерживает атаку из ${supportTarget} на ${id}. При успехе поддерживающий займёт ${supportTarget}.`);
  }

  const legal = getLegalMoves(selected, units[selected]).includes(id);
  const leaving = orders[id]?.type === 'M' && orders[id].to && orders[id].to !== id;
  if (orderMode === 'move' && legal && (!unit || leaving || unit.color !== state.color)) {
    return commitOrder(state, { type: 'M', to: id }, `Приказ: ${selected} → ${id}`);
  }
  if (orderMode !== 'support-choice' && unit?.color === state.color) {
    return { ...state, ...clearedSelection, selected: id, orderMode: 'move', escapeTarget: null,
      status: `Выбран ${id}. Кликните на соседа (Move) или выберите Hold/Support.` };
  }
  if (orderMode === 'move') return { ...state, status: 'Туда ходить нельзя (не сосед).' };
  return state;
}

/** Первое Escape снимает выделение, повторное отменяет приказ. */
export function escapeSelection(state) {
  if (state.mode !== 'orders') return state;
  if (state.selected) return { ...state, ...clearedSelection, escapeTarget: state.selected,
    status: `Выделение с юнита в ${state.selected} снято. Нажмите ESC ещё раз, чтобы отменить его приказ.` };
  const id = state.escapeTarget;
  if (!id) return state;
  return cancelOrder(state, id, state.orders[id]
    ? `Приказ юнита в ${id} отменён.` : `У юнита в ${id} нет приказа для отмены.`);
}