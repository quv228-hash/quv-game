import styles from './Button.module.css';

/** Кнопка панели с визуальным состоянием выбора и блокировки. */
export default function Button({ compact, active, tone = 'default', children, ...props }) {
  return (
    <button type="button" {...props}
      className={[styles.button, styles[tone], compact && styles.compact].filter(Boolean).join(' ')}
      aria-pressed={active}>
      {children}
    </button>
  );
}