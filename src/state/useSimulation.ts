import { useCallback, useEffect, useMemo, useReducer } from 'react';
import {
  lastTime,
  simulate,
  stateAtTime,
  summarize,
  toParameters,
  type ScenarioConfig,
  type SirState,
  type Trajectory,
  type TrajectorySummary,
} from '../model';
import { useAnimationFrame } from '../lib/hooks';
import { initialPlayback, playbackReducer, type PlaybackAction, type PlaybackState } from './playback';

export interface SimulationHandle {
  readonly trajectory: Trajectory;
  readonly summary: TrajectorySummary;
  readonly playback: PlaybackState;
  /** Interpolated compartment values at the playback time. */
  readonly current: SirState;
  readonly dispatch: (action: PlaybackAction) => void;
}

/** Precomputes a trajectory for `config` and drives a playback clock over it. */
export function useSimulation(config: ScenarioConfig, durationOverride?: number): SimulationHandle {
  const trajectory = useMemo(
    () => simulate(toParameters(config, durationOverride)),
    [config, durationOverride],
  );
  const summary = useMemo(() => summarize(trajectory), [trajectory]);
  const duration = lastTime(trajectory);

  const [playback, dispatch] = useReducer(playbackReducer, duration, initialPlayback);

  useEffect(() => {
    dispatch({ type: 'setDuration', duration });
  }, [duration]);

  const tick = useCallback((seconds: number) => dispatch({ type: 'tick', seconds }), []);
  useAnimationFrame(tick, playback.playing);

  const current = useMemo(() => stateAtTime(trajectory, playback.time), [trajectory, playback.time]);

  return { trajectory, summary, playback, current, dispatch };
}
