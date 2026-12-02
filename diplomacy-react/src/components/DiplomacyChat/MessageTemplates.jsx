import { useState } from 'react';
import { adjacencies, seaProvinces } from '../../game/data/board.js';
import styles from './DiplomacyChat.module.css';

const provinces = [...Object.keys(adjacencies), ...seaProvinces].map(code => code.toUpperCase()).sort();
const phrases = [
  'Объединимся против войск в ____.',
  'Не атакуй регионы ____.',
  'Я помогу тебе в бою в регионе ____.',
];

/** Вставляет редактируемую фразу с выбранными провинциями в черновик. */
export default function MessageTemplates({ onInsert, disabled }) {
  const [template, setTemplate] = useState('');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState([]);
  const prefix = query.trim().toUpperCase();
  const matches = provinces.filter(code => code.startsWith(prefix) && !selected.includes(code));

  function insert() {
    onInsert(phrases[Number(template)].replace('____', selected.join(', ')));
    setTemplate('');
    setQuery('');
    setSelected([]);
  }

  return (
    <div className={styles.templates}>
      <label>
        Шаблон сообщения
        <select value={template} disabled={disabled} onChange={event => {
          setTemplate(event.target.value);
          setSelected([]);
          setQuery('');
        }}>
          <option value="">Выберите фразу</option>
          {phrases.map((phrase, index) => <option key={phrase} value={index}>{phrase}</option>)}
        </select>
      </label>
      {template !== '' && (
        <>
          <label>
            Поиск региона
            <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Например, P"
              autoComplete="off" disabled={disabled} onKeyDown={event => {
                if (event.key === 'Enter') event.preventDefault();
              }} />
          </label>
          {matches.length > 0 ? (
            <div className={styles.regionOptions} aria-label="Подходящие регионы">
              {matches.map(code => (
                <button key={code} type="button" disabled={disabled}
                  onClick={() => setSelected(current => [...current, code])}>{code}</button>
              ))}
            </div>
          ) : <span>Нет подходящих регионов</span>}
          {selected.length > 0 && (
            <div className={styles.regionsPicked}>
              {selected.map(code => (
                <button key={code} type="button" disabled={disabled} aria-label={`Убрать ${code}`}
                  onClick={() => setSelected(current => current.filter(item => item !== code))}>{code} ×</button>
              ))}
            </div>
          )}
          <button type="button" disabled={disabled || selected.length === 0} onClick={insert}>Вставить в сообщение</button>
        </>
      )}
    </div>
  );
}
