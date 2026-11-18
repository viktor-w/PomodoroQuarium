import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { pause, remainingTime, settle, type FocusClock } from './clock';
import { backend, unwrap } from './data';

export function useFocus(userId: string, reload: () => Promise<void>, report: (error: unknown) => void) {
  const storageKey = `focus-clock:${userId}`;
  const clockRef = useRef<FocusClock | null>(null);
  const [clock, setClock] = useState<FocusClock | null>(null);
  const [now, setNow] = useState(Date.now);
  const [ready, setReady] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [sending, setSending] = useState(false);
  const activeSave = useRef(false);

  const change = useCallback((next: FocusClock | null) => {
    clockRef.current = next;
    setClock(next);
    setNow(Date.now());
    const write = next ? AsyncStorage.setItem(storageKey, JSON.stringify(next)) : AsyncStorage.removeItem(storageKey);
    write.catch(report);
  }, [report, storageKey]);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(storageKey).then(saved => {
      if (!mounted || !saved) return;
      const restored = settle(JSON.parse(saved) as FocusClock, Date.now());
      if (AppState.currentState === 'background' || AppState.currentState === 'inactive') {
        change(pause(restored, Date.now()));
      } else {
        clockRef.current = restored;
        setClock(restored);
      }
      setNow(Date.now());
    }).catch(report).finally(() => { if (mounted) setReady(true); });
    return () => { mounted = false; };
  }, [change, report, storageKey]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      const current = clockRef.current;
      if (!current) return;
      const time = Date.now();
      setNow(time);
      const next = state === 'active' ? settle(current, time) : pause(current, time);
      if (next !== current) change(next);
    });
    const interval = setInterval(() => {
      if (AppState.currentState === 'background' || AppState.currentState === 'inactive') return;
      const current = clockRef.current;
      if (!current || (current.phase !== 'paused' && current.phase !== 'running')) return;
      const time = Date.now();
      setNow(time);
      const next = settle(current, time);
      if (next !== current) change(next);
    }, 200);
    return () => { subscription.remove(); clearInterval(interval); };
  }, [change]);

  const eventId = clock?.eventId;
  const clockPhase = clock?.phase;
  useEffect(() => {
    if (!eventId || (clockPhase !== 'running' && clockPhase !== 'paused')) return;
    let inFlight = false;
    const publish = async () => {
      const current = clockRef.current;
      if (!current || inFlight || AppState.currentState !== 'active') return;
      inFlight = true;
      try {
        await backend!.rpc('publish_progress', {
          session_key: current.id,
          elapsed_seconds: Math.floor((current.minutes * 60_000 - remainingTime(current, Date.now())) / 1000),
        });
      } finally {
        inFlight = false;
      }
    };
    const interval = setInterval(() => void publish().catch(() => undefined), 2000);
    return () => clearInterval(interval);
  }, [eventId, clockPhase]);

  const save = useCallback(async () => {
    const current = clockRef.current;
    if (current?.phase !== 'finished' || activeSave.current) return;
    activeSave.current = true;
    setSending(true);
    setSaveError('');
    try {
      unwrap(await backend!.rpc('complete_focus', {
        session_key: current.id,
      }));
      await reload();
      change(null);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Could not save your catch');
    } finally {
      activeSave.current = false;
      setSending(false);
    }
  }, [change, reload]);
  useEffect(() => { if (clockPhase === 'finished') void save(); }, [clockPhase, save]);
  return { clock, now, ready, change, save, saveError, sending };
}
