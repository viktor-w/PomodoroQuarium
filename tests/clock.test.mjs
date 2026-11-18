import assert from 'node:assert/strict';
import { test } from 'node:test';
import { awayTime, formatTime, pause, remainingTime, resume, settle } from '../src/clock.ts';

const clock = {
  id: 'test', task: 'Study', tank: 0, minutes: 25,
  remaining: 1_500_000, allowance: 120_000, phase: 'running', since: 0,
};

test('focus time remains frozen while the app is away and across multiple pauses', () => {
  const suspended = pause(clock, 20_000);
  assert.equal(remainingTime(suspended, 65_000), 1_480_000);
  assert.equal(awayTime(suspended, 65_000), 75_000);
  const running = resume(suspended, 65_000);
  assert.equal(remainingTime(running, 95_000), 1_450_000);
  assert.equal(settle(pause(running, 95_000), 170_000).phase, 'lost');
});

test('restoring a session uses timestamps and preserves exact deadline boundaries', () => {
  const restored = JSON.parse(JSON.stringify(pause(clock, 60_000)));
  assert.equal(settle(restored, 179_999).phase, 'paused');
  assert.equal(resume(restored, 180_000).phase, 'lost');
  assert.equal(pause(clock, 1_500_000).phase, 'finished');
  assert.equal(pause({ ...clock, allowance: 0 }, 1).phase, 'lost');
  assert.equal(formatTime(59_001), '01:00');
});
