import CountryPicker from '../CountryPicker/CountryPicker.jsx';
import OrderControls from '../OrderControls/OrderControls.jsx';
import SupplyInfo from '../SupplyInfo/SupplyInfo.jsx';
import Button from '../Button/Button.jsx';
import { hasOverLimit } from '../../game/state/gameReducer.js';
import styles from './Sidebar.module.css';

/** Отображает режимы карты, размещение, приказы и управление ходами. */
export default function Sidebar({ state, dispatch }) {
  const send = (type, value) => dispatch({ type, value });
  const blocked = hasOverLimit(state.position);
  return (
    <aside className={styles.sidebar} aria-label="Управление игрой">
      <div className={styles.turn}>ХОД {state.position.turn}</div>
      <CountryPicker color={state.color} onChoose={country => send('country', country)} />
      <div className={styles.mapLabel}>Режим карты</div>
      <div className={styles.row}>
        <Button compact active={state.mapMode === 'name'} onClick={() => send('map', 'name')}>NAME</Button>
        <Button compact active={state.mapMode === 'battle'} onClick={() => send('map', 'battle')}>BATTLE</Button>
      </div>
      <div className={styles.controls}>
        <Button tone="capture" active={state.mode === 'capture'} onClick={() => send('mode', 'capture')}>
          <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 22V3m1 1h12l-2.5 4L18 12H6" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Захват территорий
        </Button>
        <Button active={state.mode === 'placement'} onClick={() => send('mode', 'placement')}>
          {state.mode === 'placement' ? '🛑 Выключить размещение' : '⚔️ Режим размещения юнитов'}
        </Button>
        <div className={styles.row}>
          <Button compact active={state.unitType === 'army'} onClick={() => send('unit', 'army')}>🚶 Пешка</Button>
          <Button compact active={state.unitType === 'fleet'} onClick={() => send('unit', 'fleet')}>⚓ Флот</Button>
        </div>
        {state.selected && <OrderControls mode={state.orderMode} supportTarget={state.supportTarget}
          onChoose={choice => send('order', choice)} />}
        <Button tone="advance" disabled={blocked}
          title={blocked ? 'Сначала устраните перебор юнитов у всех стран' : undefined}
          onClick={() => send('advance')}>⏭ Завершить ход</Button>
        <Button tone="undo" disabled={!state.history.length} onClick={() => send('undo')}>
          ↩ Отменить ход{state.history.length > 0 && ` (${state.history.length})`}
        </Button>
        <SupplyInfo position={state.position} color={state.color} />
      </div>
    </aside>
  );
}