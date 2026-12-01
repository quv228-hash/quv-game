import { useState } from 'react';
import { countries } from '../game/data/countries.js';
import Sidebar from '../components/Sidebar/Sidebar.jsx';
import Board from '../components/Board/Board.jsx';
import { useOnlineGame } from './useOnlineGame.js';
import styles from './OnlineGame.module.css';

/** Показывает вход в комнату или карту сетевой партии. */
export default function OnlineGame() {
  const { state, view, pending, error, dispatch, enter } = useOnlineGame();
  const [operation, setOperation] = useState('create');
  const [code, setCode] = useState('');
  const [capacity, setCapacity] = useState(2);
  const [color, setColor] = useState(countries[0].color);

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
        void enter(operation, operation === 'create' ? { capacity, color } : { code, color });
      }}>
        <h1>Сетевая игра</h1>
        <label>Действие
          <select value={operation} onChange={event => setOperation(event.target.value)}>
            <option value="create">Создать комнату</option>
            <option value="join">Войти в комнату</option>
          </select>
        </label>
        {operation === 'create'
          ? <label>Игроков <input type="number" min="2" max="7" required value={capacity}
            onChange={event => setCapacity(Number(event.target.value))} /></label>
          : <label>Код комнаты <input value={code} required maxLength={10} autoComplete="off"
            onChange={event => setCode(event.target.value.trim().toUpperCase())} /></label>}
        <label>Страна
          <select value={color} onChange={event => setColor(event.target.value)}>
            {countries.filter(country => country.color !== 'none').map(country => (
              <option key={country.color} value={country.color}>{country.name}</option>
            ))}
          </select>
        </label>
        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={pending}>{operation === 'create' ? 'Создать' : 'Войти'}</button>
        <a href="./">Локальная игра</a>
      </form>
    </main>
  );
}