import { useEffect, useRef, useState } from 'react';
import { clearedSelection } from '../game/state/selection.js';

const storageKey = 'diplomacy-room-token';

/** Принимает локальную сессию из ярлыка и удаляет её из адресной строки. */
function initialToken() {
  const token = new URLSearchParams(location.hash.slice(1)).get('room-session');
  if (token && /^[a-f0-9]{64}$/.test(token)) {
    window.history.replaceState(null, '', location.pathname + location.search);
    localStorage.setItem(storageKey, token);
    return token;
  }
  return localStorage.getItem(storageKey);
}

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
  const [token, setToken] = useState(initialToken);
  const [view, setView] = useState(null);
  const [selection, setSelection] = useState(clearedSelection);
  const [mode, setMode] = useState('orders');
  const [captureColor, setCaptureColor] = useState(null);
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
    if (next.position.winner || (lastTurn.current !== null && lastTurn.current !== next.position.turn)) {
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
          if (localStorage.getItem(storageKey) === token) localStorage.removeItem(storageKey);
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
    if (inFlight.current) return { error: 'Дождитесь завершения предыдущего действия.' };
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
      if (body.kind !== 'message') setNotice(result.status || '');
      return {};
    } catch (failure) {
      if (body.kind !== 'message') setError(failure.message);
      return { error: failure.message };
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  function dispatch({ type, value }) {
    if (type === 'map') return setMapMode(value);
    if (!view || pending) return;
    if (type === 'message') return send('action', { kind: 'message', value });
    if (view.position.winner) return;
    if (type === 'victory') return send('action', { kind: 'victory', turn: view.position.turn });
    if (type === 'advance') return send('action', { kind: 'ready', turn: view.position.turn });
    if (view.isHost && ['capacity', 'host-country'].includes(type)) {
      return send('action', { kind: type, value, turn: view.position.turn });
    }
    if (view.isHost && type === 'capture-color') {
      setNotice('');
      return setCaptureColor(value.color);
    }
    if (view.isHost && type === 'mode' && value === 'capture') {
      setSelection(clearedSelection);
      setNotice('');
      escapeTarget.current = null;
      return setMode(mode === 'capture' ? 'orders' : 'capture');
    }
    if (view.isHost && mode === 'capture' && type === 'province') {
      return send('action', {
        kind: 'capture', value: { id: value, color: captureColor ?? view.color }, turn: view.position.turn,
      });
    }
    if (view.ready) return;
    if (type === 'conversion') {
      return send('action', { kind: 'conversion', value, turn: view.position.turn });
    }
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
      if (event.key !== 'Escape' || !view || mode !== 'orders' || pending || view.ready || view.position.winner) return;
      if (event.target.closest?.('input, textarea, select, [contenteditable]')) return;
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
    ...view, ...selection, mode, mapMode, unitType, captureColor: captureColor ?? view.color,
    status: pending ? 'Сервер принимает действие…' : error || notice || (mode === 'capture'
      ? 'Выберите флаг, затем нажмите на сухопутную провинцию.'
      : view.status || (mode === 'placement' ? 'Выберите свой центр снабжения.' : 'Выберите юнит своей страны.')),
  };

  return { state, view, pending, error, dispatch, enter: (path, body) => send(path, body) };
}