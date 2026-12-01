import { useEffect, useRef, useState } from 'react';
import { clearedSelection } from '../game/state/selection.js';

const storageKey = 'diplomacy-room-token';

/** Выполняет запрос к тому же серверу, который отдаёт страницу. */
async function request(path, token, body) {
  const headers = token ? { Authorization: 'Bearer ' + token } : {};
  if (body) headers['Content-Type'] = 'application/json';

  const response = await fetch('/api/' + path, {
    method: body ? 'POST' : 'GET', headers, body: body && JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.error);
    error.status = response.status;
    throw error;
  }
  return result;
}

/** Управляет подключением, обновлением карты и приватными командами. */
export function useOnlineGame() {
  const [token, setToken] = useState(() => localStorage.getItem(storageKey));
  const [view, setView] = useState(null);
  const [selection, setSelection] = useState(clearedSelection);
  const [mode, setMode] = useState('orders');
  const [mapMode, setMapMode] = useState('battle');
  const [unitType, setUnitType] = useState('army');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const inFlight = useRef(false);
  const revision = useRef(0);
  const lastTurn = useRef(null);
  const escapeTarget = useRef(null);

  function acceptView(next) {
    if (lastTurn.current !== null && lastTurn.current !== next.position.turn) {
      setSelection(clearedSelection);
      setNotice('');
      escapeTarget.current = null;
    }
    lastTurn.current = next.position.turn;
    setView(next);
  }

  useEffect(() => {
    if (!token) return;
    let active = true;
    async function refresh() {
      if (inFlight.current) return;
      const start = revision.current;
      try {
        const next = await request('room', token);
        if (!active || start !== revision.current) return;
        acceptView(next);
        setError('');
      } catch (failure) {
        if (!active || start !== revision.current) return;
        if (failure.status === 401) {
          localStorage.removeItem(storageKey);
          setToken(null);
          setView(null);
        }
        setError(failure.message);
      }
    }
    void refresh();
    const timer = setInterval(refresh, 1500);
    return () => { active = false; clearInterval(timer); };
  }, [token]);

  async function send(path, body) {
    if (inFlight.current) return;
    inFlight.current = true;
    revision.current++;
    setPending(true);
    setError('');
    try {
      const result = await request(path, token, body);
      acceptView(result.view);
      if (result.token) {
        localStorage.setItem(storageKey, result.token);
        setToken(result.token);
      }
      if (result.selection) setSelection(result.selection);
      setNotice(result.status || '');
    } catch (failure) {
      setError(failure.message);
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  function dispatch({ type, value }) {
    if (type === 'map') return setMapMode(value);
    if (!view || pending) return;
    if (type === 'advance') return send('action', { kind: 'ready', turn: view.position.turn });
    if (view.ready) return;
    if (type === 'unit') return setUnitType(value);
    if (type === 'mode' && value === 'placement') {
      setSelection(clearedSelection);
      setNotice('');
      escapeTarget.current = null;
      return setMode(mode === 'placement' ? 'orders' : 'placement');
    }
    if (!['province', 'order'].includes(type)) return;
    escapeTarget.current = null;
    const placing = type === 'province' && mode === 'placement';
    return send('action', {
      kind: placing ? 'placement' : type,
      value: placing ? { id: value, type: unitType } : value,
      turn: view.position.turn,
      selection,
    });
  }

  useEffect(() => {
    function onKey(event) {
      if (event.key !== 'Escape' || !view || mode !== 'orders' || pending || view.ready) return;
      if (selection.selected) {
        escapeTarget.current = selection.selected;
        setSelection(clearedSelection);
        setNotice('Выделение снято. Повторный Escape отменит приказ.');
      } else if (escapeTarget.current) {
        const id = escapeTarget.current;
        escapeTarget.current = null;
        void send('action', { kind: 'cancel', value: id, turn: view.position.turn });
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  const state = view && {
    ...view, ...selection, mode, mapMode, unitType,
    status: error || notice || view.status || (mode === 'placement'
      ? 'Выберите свой центр снабжения.' : 'Выберите юнит своей страны.'),
  };

  return { state, view, pending, error, dispatch, enter: (path, body) => send(path, body) };
}