import { describe, expect, it } from 'vitest';
import {
  createInitialSchedulingState,
  formatIntervalDuration,
  getIntervalPreviews,
  scheduleCardReview,
} from '../scheduler/fsrsScheduler';

describe('fsrsScheduler', () => {
  it('creates an initial New scheduling state', () => {
    const now = new Date('2026-12-04T12:00:00.000Z');
    const state = createInitialSchedulingState(now);

    expect(state.state).toBe('new');
    expect(state.reps).toBe(0);
    expect(state.lapses).toBe(0);
    expect(state.due).toBe(now.toISOString());
  });

  it('produces interval previews for all four ratings', () => {
    const now = new Date('2026-12-04T12:00:00.000Z');
    const initial = createInitialSchedulingState(now);
    const previews = getIntervalPreviews(initial, now);

    expect(previews.again.shortcutKey).toBe('1');
    expect(previews.hard.shortcutKey).toBe('2');
    expect(previews.good.shortcutKey).toBe('3');
    expect(previews.easy.shortcutKey).toBe('4');
    expect(previews.again.intervalLabel.length).toBeGreaterThan(0);
    expect(previews.easy.intervalLabel.length).toBeGreaterThan(0);
  });

  it('updates reps, stability, difficulty, and state when reviewing', () => {
    const now = new Date('2026-12-04T12:00:00.000Z');
    const initial = createInitialSchedulingState(now);

    const goodOutcome = scheduleCardReview(initial, 'good', now);
    expect(goodOutcome.nextScheduling.reps).toBe(1);
    expect(goodOutcome.nextScheduling.stability).toBeGreaterThan(0);
    expect(goodOutcome.nextScheduling.difficulty).toBeGreaterThan(0);
    expect(goodOutcome.previousState).toBe('new');
    expect(['learning', 'review']).toContain(goodOutcome.nextState);
  });

  it('formats durations cleanly across minutes, hours, and days', () => {
    const start = new Date('2026-12-04T12:00:00.000Z');
    expect(formatIntervalDuration(start, new Date(start.getTime() + 20 * 1000))).toBe('< 1 min');
    expect(formatIntervalDuration(start, new Date(start.getTime() + 10 * 60000))).toBe('10 min');
    expect(formatIntervalDuration(start, new Date(start.getTime() + 3 * 3600000))).toBe('3 hr');
    expect(formatIntervalDuration(start, new Date(start.getTime() + 5 * 86400000))).toBe('5 days');
  });
});
