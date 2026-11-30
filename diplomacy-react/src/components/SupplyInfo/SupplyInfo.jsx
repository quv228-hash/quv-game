import { countries } from '../../game/data/countries.js';
import { countForCountry } from '../../game/rules/position.js';
import styles from './SupplyInfo.module.css';

/** Показывает лимит снабжения активной страны. */
export default function SupplyInfo({ position, color }) {
  if (color === 'none') return null;
  const { centers, unitCount } = countForCountry(position, color);
  const country = countries.find(item => item.color === color);
  return (
    <div className={styles.panel}>
      <strong>{country?.name}</strong><br />
      Захвачено центров: {centers}<br />
      Юнитов: {unitCount}<br />
      {unitCount > centers
        ? <span className={styles.warning}>⚠️ Перебор! ({unitCount} на {centers})<br />В режиме размещения кликните по своему юниту, чтобы удалить лишнего.</span>
        : <span className={styles.valid}>✅ Лимит не превышен</span>}
    </div>
  );
}