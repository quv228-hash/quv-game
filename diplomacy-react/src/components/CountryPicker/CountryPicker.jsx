import { countries } from '../../game/data/countries.js';
import Flag from './Flag.jsx';
import styles from './CountryPicker.module.css';

/** Выбирает активную страну или нейтральный цвет. */
export default function CountryPicker({ color, onChoose }) {
  return (
    <div className={styles.picker}>
      {countries.map(country => (
        <button key={country.color} type="button" className={styles.country}
          style={{ '--country-color': country.background }} aria-pressed={color === country.color}
          aria-label={country.name} title={country.name} onClick={() => onChoose(country)}>
          <Flag color={country.color} className={styles.flag} />
        </button>
      ))}
    </div>
  );
}