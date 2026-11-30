import Board from './components/Board/Board.jsx';
import Sidebar from './components/Sidebar/Sidebar.jsx';
import { useGame } from './game/state/useGame.js';
import './App.css';

/** Соединяет карту и панель управления с состоянием игры. */
export default function App() {
  const [state, dispatch] = useGame();
  return (
    <>
      <Sidebar state={state} dispatch={dispatch} />
      <Board state={state} onProvinceClick={id => dispatch({ type: 'province', value: id })} />
    </>
  );
}