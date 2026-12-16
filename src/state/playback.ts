/**
 * Playback state machine: a pure reducer over a time cursor.
 * The simulation itself is precomputed, so playback only moves `time`.
 */

/** Simulated days advanced per real second at 1× speed. */
export const DAYS_PER_SECOND = 6;
export const SPEEDS = [0.5, 1, 2, 4] as const;
export type Speed = (typeof SPEEDS)[number];

export interface PlaybackState {
  /** Current simulated time in days. */
  readonly time: number;
  readonly playing: boolean;
  readonly speed: Speed;
  /** Length of the current run in days. */
  readonly duration: number;
}

export type PlaybackAction =
  | { type: 'play' }
  | { type: 'pause' }
  | { type: 'toggle' }
  | { type: 'restart' }
  | { type: 'seek'; time: number }
  | { type: 'step'; days: number }
  | { type: 'setSpeed'; speed: Speed }
  | { type: 'tick'; seconds: number }
  | { type: 'setDuration'; duration: number };

export function initialPlayback(duration: number, speed: Speed = 1): PlaybackState {
  return { time: 0, playing: false, speed, duration };
}

const clamp = (t: number, max: number) => Math.min(Math.max(Number.isFinite(t) ? t : 0, 0), max);

export function playbackReducer(state: PlaybackState, action: PlaybackAction): PlaybackState {
  switch (action.type) {
    case 'play':
      // Pressing play at the end replays from the beginning.
      return { ...state, playing: true, time: state.time >= state.duration ? 0 : state.time };
    case 'pause':
      return state.playing ? { ...state, playing: false } : state;
    case 'toggle':
      return playbackReducer(state, { type: state.playing ? 'pause' : 'play' });
    case 'restart':
      return { ...state, time: 0, playing: false };
    case 'seek':
      return { ...state, time: clamp(action.time, state.duration) };
    case 'step':
      return { ...state, playing: false, time: clamp(state.time + action.days, state.duration) };
    case 'setSpeed':
      return { ...state, speed: action.speed };
    case 'tick': {
      if (!state.playing) return state;
      const next = state.time + action.seconds * state.speed * DAYS_PER_SECOND;
      if (next >= state.duration) return { ...state, time: state.duration, playing: false };
      return { ...state, time: next };
    }
    case 'setDuration':
      return { ...state, duration: action.duration, time: clamp(state.time, action.duration) };
    default:
      return state;
  }
}
