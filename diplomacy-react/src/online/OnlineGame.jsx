import { useEffect, useState } from 'react';
import { countries } from '../game/data/countries.js';
import Sidebar from '../components/Sidebar/Sidebar.jsx';
import Board from '../components/Board/Board.jsx';
import Button from '../components/Button/Button.jsx';
import { useOnlineGame } from './useOnlineGame.js';
import styles from './OnlineGame.module.css';

/** Показывает вход в комнату или карту сетевой партии. */
export default function OnlineGame() {
  const { state, view, pending, error, dispatch, enter } = useOnlineGame();
  const [operation, setOperation] = useState('create');
  const [code, setCode] = useState('');
  const [capacity, setCapacity] = useState(2);
  const [color, setColor] = useState(countries[0].color);
  const [lobby, setLobby] = useState(null);
  const joining = !state && operation === 'join';
  const lobbyDetails = lobby?.code === code ? lobby : null;
  const availability = new Map(lobbyDetails?.countries?.map(item => [item.color, item.unavailable]));
  const joinColor = lobbyDetails?.countries && availability.get(color) === null ? color : '';

  useEffect(() => {
    if (!joining || !/^[0-9A-F]{10}$/.test(code)) return;
    const controller = new AbortController();
    async function refreshLobby() {
      try {
        const response = await fetch('/api/lobby?code=' + code, { signal: controller.signal });
        const details = await response.json();
        if (!controller.signal.aborted) setLobby({ code, ...details });
      } catch {
        if (!controller.signal.aborted) setLobby({ code, error: 'Не удалось проверить страны. Проверьте подключение.' });
      }
    }
    void refreshLobby();
    const timer = setInterval(refreshLobby, 1500);
    return () => { controller.abort(); clearInterval(timer); };
  }, [code, joining]);

  if (state) {
    return (
      <>
        <Sidebar state={state} dispatch={dispatch} online={{ ...view, pending }} />
        <Board state={state} onProvinceClick={id => dispatch({ type: 'province', value: id })} />
      </>
    );
  }

  return (
    <main className={styles.lobby}>
      <form className={styles.panel} onSubmit={event => {
        event.preventDefault();
        if (joining && !joinColor) return;
        void enter(operation, joining ? { code, color: joinColor } : { capacity, color });
      }}>
        <h1>Сетевая игра</h1>
        <label>Действие
          <select value={operation} onChange={event => setOperation(event.target.value)}>
            <option value="create">Создать комнату</option>
            <option value="join">Войти в комнату</option>
          </select>
        </label>
        {operation === 'create'
          ? <label>Игроков <input type="number" min="1" max="7" required value={capacity}
            onChange={event => setCapacity(Number(event.target.value))} /></label>
          : <label>Код комнаты <input value={code} required maxLength={10} autoComplete="off"
            onChange={event => setCode(event.target.value.trim().toUpperCase())} /></label>}
        <label>Страна
          <select value={joining ? joinColor : color} disabled={joining && !lobbyDetails?.countries}
            onChange={event => setColor(event.target.value)} required>
            {joining && <option value="" disabled>Выберите страну</option>}
            {countries.filter(country => country.color !== 'none').map(country => {
              const reason = joining ? availability.get(country.color) : null;
              return <option key={country.color} value={country.color} disabled={Boolean(reason)}>
                {country.name}{reason ? ' (' + reason + ')' : ''}
              </option>;
            })}
          </select>
        </label>
        {(error || (joining && lobbyDetails?.error)) && <p role="alert">{error || lobbyDetails.error}</p>}
        <Button type="submit" tone="advance" disabled={pending || (joining && !joinColor)}>{operation === 'create' ? 'Создать' : 'Войти'}</Button>
        <a href="./">Локальная игра</a>
      </form>
    </main>
  );
}