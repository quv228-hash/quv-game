import { countries } from '../../game/data/countries.js';
import { countForCountry } from '../../game/rules/position.js';
import styles from './SupplyInfo.module.css';

/** Показывает лимит снабжения активной страны. */
export default function SupplyInfo({ position, color }) {
  if (color === 'none') return null;
  const { centers, unitCount, limit, penalties } = countForCountry(position, color);
  const waiting = Object.entries(position.pendingArmies ?? {}).filter(([, army]) => army.color === color);
  const country = countries.find(item => item.color === color);
  return (
    <div className={styles.panel}>
      <strong>{country?.name}</strong>
      <span>Центры снабжения (лимит): {limit}</span>
      <span>Юнитов: {unitCount}</span>
      {waiting.length > 0 && (
        <div>
          В наборе: {waiting.length}
          <ul className={styles.reinforcements}>
            {waiting.map(([id, army]) => <li key={id}>{id.toUpperCase()} · готова к ходу {army.readyAt}</li>)}
          </ul>
        </div>
      )}
      {penalties.length > 0 && (
        <div className={styles.warning}>
          Захвачено центров: {centers}. Штраф: −{penalties.length}.
          Сроки штрафов: {penalties.map(expiresAt => expiresAt - position.turn).sort((a, b) => a - b).join(', ')} ход.
        </div>
      )}
      {unitCount > limit
        ? <span className={styles.warning}>⚠️ Перебор! ({unitCount} на {limit})<br />В режиме размещения кликните по своему юниту, чтобы удалить лишнего.</span>
        : <span className={styles.valid}>✅ Лимит не превышен</span>}
    </div>
  );
}