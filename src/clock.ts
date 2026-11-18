export type FocusClock = {
  id: string;
  task: string;
  tank: number;
  minutes: number;
  eventId?: string;
  remaining: number;
  allowance: number;
  phase: 'running' | 'paused' | 'finished' | 'lost';
  since: number;
};

export function settle(clock: FocusClock, now: number): FocusClock {
  const elapsed = Math.max(0, now - clock.since);
  if (clock.phase === 'running' && elapsed >= clock.remaining) {
    return { ...clock, phase: 'finished', remaining: 0, since: now };
  }
  if (clock.phase === 'paused' && elapsed >= clock.allowance) {
    return { ...clock, phase: 'lost', allowance: 0, since: now };
  }
  return clock;
}

export function pause(clock: FocusClock, now: number): FocusClock {
  const settled = settle(clock, now);
  if (settled.phase !== 'running') return settled;
  return settle({
    ...settled, phase: 'paused',
    remaining: settled.remaining - Math.max(0, now - settled.since), since: now,
  }, now);
}

export function resume(clock: FocusClock, now: number): FocusClock {
  const settled = settle(clock, now);
  if (settled.phase !== 'paused') return settled;
  return {
    ...settled, phase: 'running',
    allowance: settled.allowance - Math.max(0, now - settled.since), since: now,
  };
}

export function remainingTime(clock: FocusClock, now: number) {
  return Math.max(0, clock.remaining - (clock.phase === 'running' ? Math.max(0, now - clock.since) : 0));
}

export function awayTime(clock: FocusClock, now: number) {
  return Math.max(0, clock.allowance - (clock.phase === 'paused' ? Math.max(0, now - clock.since) : 0));
}

export function formatTime(milliseconds: number) {
  const seconds = Math.ceil(milliseconds / 1000);
  return [Math.floor(seconds / 60), seconds % 60].map(value => String(value).padStart(2, '0')).join(':');
}
