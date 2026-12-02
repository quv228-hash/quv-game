import { isEncircled } from '../../game/rules/encirclement.js';
import { coastalProvinces } from '../../game/data/board.js';
import { countries } from '../../game/data/countries.js';

import DiplomacyChat from '../DiplomacyChat/DiplomacyChat.jsx';
import CountryPicker from '../CountryPicker/CountryPicker.jsx';
import OrderControls from '../OrderControls/OrderControls.jsx';
import SupplyInfo from '../SupplyInfo/SupplyInfo.jsx';
import Button from '../Button/Button.jsx';
import { soleSupplyOwner } from '../../game/rules/position.js';
import { hasOverLimit } from '../../game/state/gameReducer.js';
import styles from './Sidebar.module.css';

const roomSizes = countries.filter(country => country.color !== 'none').map((_, index) => index + 1);


/** Отображает режимы карты, размещение, приказы и управление ходами. */
export default function Sidebar({ state, dispatch, online }) {
  const send = (type, value) => dispatch({ type, value });
  const blocked = hasOverLimit(state.position);
  const { winner } = state.position;
  const lastCountry = soleSupplyOwner(state.position);
  const selectedUnit = state.position.units[state.selected];
  return (
    <aside className={styles.sidebar} aria-label="Управление игрой">
      <div className={styles.turn}>ХОД <strong>{state.position.turn}</strong></div>
      {online ? (
        <div className={styles.room}>
          <div>Код комнаты <strong>{online.code}</strong></div>
          <div>Игроки {online.players.length}/{online.capacity}</div>
          {online.isHost && !winner && (
            <label className={styles.roomSize}>
              Лимит игроков
              <select value={online.capacity} disabled={online.pending}
                onChange={event => send('capacity', Number(event.target.value))}>
                {roomSizes.map(size => (
                  <option key={size} value={size} disabled={size < online.players.length}>{size}</option>
                ))}
              </select>
            </label>
          )}
          {online.isHost && !winner && online.hostCountries?.length > 0 && (
            <label className={styles.roomSize}>
              Страна ведущего
              <select value={state.color} disabled={online.pending}
                onChange={event => send('host-country', event.target.value)}>
                {countries.filter(country => online.hostCountries.includes(country.color)).map(country => (
                  <option key={country.color} value={country.color}>{country.name}</option>
                ))}
              </select>
            </label>
          )}
          <ul>{online.players.map((player, index) => (
            <li key={player.color}>
              <span className={styles.playerDot} style={{ '--player-color': player.color }} aria-hidden="true" />
              <span className={styles.playerName}>
                {countries.find(country => country.color === player.color)?.name}
                {index === 0 && ' (ведущий)'}
                {player.color === state.color && ' (вы)'}
                {player.ready && ' ✓'}
              </span>
            </li>
          ))}</ul>
          <a href="./">Локальная игра</a>
        </div>
      ) : <CountryPicker color={state.color} onChoose={country => send('country', country)} />}
      <div className={styles.mapLabel}>Режим карты</div>
      <div className={styles.row}>
        <Button compact active={state.mapMode === 'name'} onClick={() => send('map', 'name')}>NAME</Button>
        <Button compact active={state.mapMode === 'battle'} onClick={() => send('map', 'battle')}>BATTLE</Button>
      </div>
      <div className={styles.controls}>
        {!winner && lastCountry && lastCountry === state.color && (
          <Button tone="advance" disabled={online?.pending} onClick={() => send('victory')}>Объявить победу</Button>
        )}
        <fieldset className={styles.actions} disabled={Boolean(winner)}>
          {(!online || online.isHost) && <Button tone="capture" active={state.mode === 'capture'} onClick={() => send('mode', 'capture')}>
            <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 22V3m1 1h12l-2.5 4L18 12H6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {online && state.mode === 'capture' ? 'Закончить перекраску' : 'Захват территорий'}
          </Button>}
          {online?.isHost && state.mode === 'capture' && (
            <div className={styles.capturePicker}>
              <CountryPicker color={state.captureColor} onChoose={country => send('capture-color', country)} />
            </div>
          )}
          <Button disabled={online?.ready || online?.pending} active={state.mode === 'placement'} onClick={() => send('mode', 'placement')}>
            {state.mode === 'placement' ? '🛑 Выключить размещение' : '⚔️ Режим размещения юнитов'}
          </Button>
          <div className={styles.row}>
            <Button compact active={state.unitType === 'army'} onClick={() => send('unit', 'army')}>🚶 Пешка</Button>
            <Button compact active={state.unitType === 'fleet'} onClick={() => send('unit', 'fleet')}>⚓ Флот</Button>
          </div>
          {state.selected && isEncircled(state.position, state.selected) && <p>Окружение. Боевая сила: 0.</p>}
          {state.selected && selectedUnit?.conversion && (
            <p>Переоборудование. Осталось ходов: {selectedUnit.conversion.completesAt - state.position.turn}.</p>
          )}
          {state.selected && !selectedUnit?.conversion && (
            <OrderControls mode={state.orderMode} supportTarget={state.supportTarget}
              onChoose={choice => send('order', choice)} />
          )}
          {selectedUnit && selectedUnit.color === state.color && !selectedUnit.conversion && coastalProvinces.has(state.selected) && (
            <Button disabled={online?.pending || online?.ready || state.orders[state.selected]?.type === 'C'}
              onClick={() => send('conversion', state.selected)}>
              {state.orders[state.selected]?.type === 'C' ? 'Переоборудование запланировано'
                : selectedUnit.type === 'army' ? 'Переоборудовать во флот (2 хода)' : 'Переоборудовать в пешку (2 хода)'}
            </Button>
          )}
          <Button tone="advance" disabled={online ? online.pending || (!online.ready && (blocked || online.players.length < online.capacity)) : blocked}
            title={blocked ? 'Сначала устраните перебор юнитов у всех стран' : undefined}
            onClick={() => send('advance')}> {online ? (online.ready ? 'Снять готовность' : 'Готов') : '⏭ Завершить ход'}</Button>
          {!online && <Button tone="undo" disabled={!state.history.length} onClick={() => send('undo')}>
            ↩ Отменить ход{state.history.length > 0 && ` (${state.history.length})`}
          </Button>}
        </fieldset>
        <SupplyInfo position={state.position} color={state.color} />
        {online && <DiplomacyChat color={state.color} players={online.players}
          messages={online.messages ?? []} pending={online.pending} onSend={message => send('message', message)} />}
      </div>
    </aside>
  );
}