import Button from '../Button/Button.jsx';
import styles from './OrderControls.module.css';

/** Показывает доступные действия для выбранного юнита. */
export default function OrderControls({ mode, supportTarget, onChoose }) {
  const support = mode?.startsWith('support');
  return (
    <div className={styles.orders}>
      <div className={styles.label}>Тип приказа</div>
      <div className={styles.row}>
        <Button compact onClick={() => onChoose('hold')}>🛡️ Hold</Button>
        <Button compact active={mode === 'move'} onClick={() => onChoose('move')}>➡️ Move</Button>
        <Button compact active={support} onClick={() => onChoose('support')}>🤝 Support</Button>
      </div>
      {supportTarget && (
        <>
          <div className={styles.supportLabel}>Вид поддержки</div>
          <div className={styles.row}>
            <Button compact onClick={() => onChoose('support-hold')}>🛡️ Hold</Button>
            <Button compact active={mode === 'support-attack'} onClick={() => onChoose('support-attack')}>⚔️ Attack</Button>
          </div>
        </>
      )}
    </div>
  );
}