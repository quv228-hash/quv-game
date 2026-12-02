import { adjacencies, seaProvinces } from '../../game/data/board.js';
import styles from './Board.module.css';

const landIds = Object.keys(adjacencies);

/** Оформляет морскую поверхность и освещение, используя существующие контуры карты. */
export default function MapSurface({ id }) {
  const ref = name => `url(#${id}-${name})`;
  return (
    <g className={styles.surface} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-ocean`} gradientUnits="userSpaceOnUse" x1="120" y1="25" x2="680" y2="786">
          <stop stopColor="#355b73" />
          <stop offset=".48" stopColor="#23475d" />
          <stop offset="1" stopColor="#142c45" />
        </linearGradient>
        <linearGradient id={`${id}-land`} gradientUnits="userSpaceOnUse" x1="110" y1="0" x2="670" y2="786">
          <stop stopColor="#fff3d4" stopOpacity=".23" />
          <stop offset=".5" stopColor="#fff3d4" stopOpacity=".03" />
          <stop offset="1" stopColor="#302b46" stopOpacity=".19" />
        </linearGradient>
        <pattern id={`${id}-waves`} width="46" height="31" patternUnits="userSpaceOnUse">
          <path d="M3 9q5-2.5 10 0t10 0 M22 23q5-2.5 10 0t10 0" fill="none"
            stroke="#acd4de" strokeWidth=".7" strokeLinecap="round" />
        </pattern>
        <pattern id={`${id}-grain`} width="19" height="17" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r=".65" fill="#ffffff" />
          <circle cx="11" cy="8" r=".55" fill="#18202c" />
          <circle cx="15" cy="14" r=".45" fill="#ffffff" />
          <circle cx="5" cy="12" r=".4" fill="#18202c" />
        </pattern>
        <clipPath id={`${id}-seas`}>
          {[...seaProvinces].map(province => <use key={province} href={`#${province}`} />)}
        </clipPath>
        <clipPath id={`${id}-dry-land`}>
          {landIds.map(province => <use key={province} href={`#${province}`} />)}
        </clipPath>
      </defs>
      <rect className={styles.waterTexture} width="913" height="786" fill={ref('waves')} clipPath={ref('seas')} />
      <g clipPath={ref('dry-land')}>
        <rect width="913" height="786" fill={ref('land')} />
        <rect className={styles.landTexture} width="913" height="786" fill={ref('grain')} />
      </g>
    </g>
  );
}
