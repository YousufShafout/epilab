import { describe, expect, it } from 'vitest';
import { DAYS_PER_SECOND, initialPlayback, playbackReducer, type PlaybackState } from '../../src/state/playback';

const start = initialPlayback(100);
const run = (s: PlaybackState, ...actions: Parameters<typeof playbackReducer>[1][]) =>
  actions.reduce(playbackReducer, s);

describe('playback reducer (simulation controls)', () => {
  it('starts paused at day 0', () => {
    expect(start).toEqual({ time: 0, playing: false, speed: 1, duration: 100 });
  });

  it('play / pause / toggle', () => {
    expect(run(start, { type: 'play' }).playing).toBe(true);
    expect(run(start, { type: 'play' }, { type: 'pause' }).playing).toBe(false);
    expect(run(start, { type: 'toggle' }, { type: 'toggle' }).playing).toBe(false);
  });

  it('ticks advance time by seconds × speed × days-per-second only while playing', () => {
    expect(run(start, { type: 'tick', seconds: 1 }).time).toBe(0);
    const s = run(start, { type: 'play' }, { type: 'setSpeed', speed: 2 }, { type: 'tick', seconds: 0.5 });
    expect(s.time).toBeCloseTo(0.5 * 2 * DAYS_PER_SECOND, 12);
  });

  it('stops exactly at the end and replays from 0 when play is pressed again', () => {
    const end = run(start, { type: 'play' }, { type: 'tick', seconds: 1000 });
    expect(end.time).toBe(100);
    expect(end.playing).toBe(false);
    const replay = run(end, { type: 'play' });
    expect(replay.time).toBe(0);
    expect(replay.playing).toBe(true);
  });

  it('restart rewinds to day 0 and pauses', () => {
    const s = run(start, { type: 'play' }, { type: 'tick', seconds: 1 }, { type: 'restart' });
    expect(s).toMatchObject({ time: 0, playing: false });
  });

  it('seek and step clamp to the run, and step pauses', () => {
    expect(run(start, { type: 'seek', time: -10 }).time).toBe(0);
    expect(run(start, { type: 'seek', time: 1e9 }).time).toBe(100);
    expect(run(start, { type: 'seek', time: Number.NaN }).time).toBe(0);
    const stepped = run(start, { type: 'play' }, { type: 'step', days: 5 });
    expect(stepped).toMatchObject({ time: 5, playing: false });
  });

  it('shortening the run clamps the cursor', () => {
    const s = run(start, { type: 'seek', time: 90 }, { type: 'setDuration', duration: 60 });
    expect(s.time).toBe(60);
  });

  it('identical action sequences give identical states (replay consistency)', () => {
    const actions: Parameters<typeof playbackReducer>[1][] = [
      { type: 'play' },
      { type: 'tick', seconds: 0.016 },
      { type: 'tick', seconds: 0.033 },
      { type: 'seek', time: 40 },
      { type: 'tick', seconds: 0.016 },
    ];
    expect(run(start, ...actions)).toEqual(run(start, ...actions));
  });
});
