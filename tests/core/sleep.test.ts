import { describe, expect, it } from 'vitest';
import { sleep } from '@/config/sleep';
import { dozedOff, sleepAt } from '@/core/mascot/sleep';

const spots = [-100, 20, 110, 200].map((x) => ({ x, y: 300, scale: 1 }));

describe('the mascot going to sleep', () => {
  it('comes in from the left, awake', () => {
    const start = sleepAt(sleep, spots, 0);
    expect(start.state.x).toBe(-100);
    expect(start.face.lids).toBe(1);
    expect(start.asleep).toBe(false);
  });

  it('ends curled in the last spot with her eyes nearly shut', () => {
    const end = sleepAt(sleep, spots, dozedOff(sleep, spots) + 5);
    expect(end.asleep).toBe(true);
    expect(end.state.x).toBe(200);
    expect(end.state.y).toBe(300);
    // the same side she hopped in with: she does not turn round to lie down
    expect(end.state.yaw).toBe(sleepAt(sleep, spots, 1).state.yaw);
    expect(end.state.pose).toEqual(sleep.pose);
    expect(end.face).toEqual({ head: sleep.head, lids: sleep.lids });
  });
});
