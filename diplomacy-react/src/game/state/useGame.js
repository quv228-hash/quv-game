import { useEffect, useReducer } from 'react';
import { createGame, gameReducer } from './gameReducer.js';

/** Подключает состояние игры и горячие клавиши к React. */
export function useGame() {
  const [state, dispatch] = useReducer(gameReducer, undefined, createGame);
  const mode = state.mode;
  useEffect(() => {
    function onKeyDown(event) {
      if ((event.ctrlKey || event.metaKey) && event.key === 'z') {
        event.preventDefault();
        dispatch({ type: 'undo' });
      } else if (event.key === 'Escape' && mode === 'orders' &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
        event.preventDefault();
        dispatch({ type: 'escape' });
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mode]);
  return [state, dispatch];
}