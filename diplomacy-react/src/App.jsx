import Board from './components/Board/Board.jsx';
import Sidebar from './components/Sidebar/Sidebar.jsx';
import { useGame } from './game/state/useGame.js';
import OnlineGame from './online/OnlineGame.jsx';
import './App.css';

/** Соединяет карту и панель управления с локальным состоянием. */
function LocalGame() {
  const [state, dispatch] = useGame();
  return (
    <>
      <Sidebar state={state} dispatch={dispatch} />
      <Board state={state} onProvinceClick={id => dispatch({ type: 'province', value: id })} />
    </>
  );
}

/** Выбирает режим по адресу страницы. */
export default function App() {
  return new URLSearchParams(location.search).has('online') ? <OnlineGame /> : <LocalGame />;
}