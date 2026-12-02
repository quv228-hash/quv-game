import { useState } from 'react';
import { countries } from '../../game/data/countries.js';
import Button from '../Button/Button.jsx';
import MessageTemplates from './MessageTemplates.jsx';
import styles from './DiplomacyChat.module.css';

const names = Object.fromEntries(countries.map(country => [country.color, country.name]));

/** Показывает частные разговоры с другими игроками комнаты. */
export default function DiplomacyChat({ color, players, messages, pending, onSend }) {
  const [choice, setChoice] = useState('');
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const peers = players.filter(player => player.color !== color);
  const recipient = peers.some(player => player.color === choice) ? choice : peers[0]?.color;
  const conversation = messages.filter(message => message.peerColor === recipient);
  const incomingCount = messages.filter(message => !message.outgoing).length;

  async function submit(event) {
    event.preventDefault();
    if (!recipient || !draft.trim() || pending) return;
    setError('');
    const result = await onSend({ color: recipient, text: draft });
    if (result?.error) setError(result.error);
    else if (result) setDraft('');
  }

  return (
    <details className={styles.chat}>
      <summary>Дипломатия{incomingCount > 0 && ' (' + incomingCount + ')'}</summary>
      {!recipient ? <p>Другие игроки ещё не вошли.</p> : (
        <form className={styles.form} onSubmit={submit}>
          <label>
            Написать стране
            <select value={recipient} onChange={event => {
              setChoice(event.target.value);
              setError('');
            }}>
              {peers.map(player => <option key={player.color} value={player.color}>{names[player.color]}</option>)}
            </select>
          </label>
          {conversation.length > 0 && (
            <ol className={styles.messages} aria-label="Переписка">
              {conversation.map(message => (
                <li key={message.id} className={message.outgoing ? styles.outgoing : undefined}>
                  <strong>{message.outgoing ? 'Вы' : names[message.fromColor]}</strong>
                  <span>{message.text}</span>
                </li>
              ))}
            </ol>
          )}
          <MessageTemplates disabled={pending} onInsert={phrase => {
            const next = [draft.trim(), phrase].filter(Boolean).join('\n');
            if (next.length > 500) setError('Черновик длиннее 500 символов.');
            else {
              setDraft(next);
              setError('');
            }
          }} />
          <label>
            Сообщение
            <textarea required maxLength={500} rows={2} value={draft} disabled={pending}
              onChange={event => setDraft(event.target.value)} />
          </label>
          {error && <p role="alert">{error}</p>}
          <Button type="submit" disabled={pending || !draft.trim()}>Отправить</Button>
        </form>
      )}
    </details>
  );
}
