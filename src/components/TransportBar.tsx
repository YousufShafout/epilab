import { useId } from 'react';
import { SPEEDS, type PlaybackAction, type PlaybackState, type Speed } from '../state/playback';

interface Props {
  playback: PlaybackState;
  dispatch: (a: PlaybackAction) => void;
}

const Icon = {
  play: <path d="M5 3.5v13l11-6.5z" fill="currentColor" />,
  pause: (
    <>
      <rect x="4.5" y="3.5" width="4" height="13" rx="1" fill="currentColor" />
      <rect x="11.5" y="3.5" width="4" height="13" rx="1" fill="currentColor" />
    </>
  ),
  restart: (
    <path
      d="M4.5 10a5.5 5.5 0 1 0 1.8-4.1M4 3v3.6h3.6"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  back: <path d="M12.5 4.5L7 10l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />,
  fwd: <path d="M7.5 4.5L13 10l-5.5 5.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />,
};

function Svg({ children }: { children: React.ReactNode }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

/** Play / pause, restart, step, speed and timeline scrubbing. */
export function TransportBar({ playback, dispatch }: Props) {
  const id = useId();
  const { time, duration, playing, speed } = playback;
  const atEnd = time >= duration;
  const pct = duration > 0 ? (time / duration) * 100 : 0;

  return (
    <div className="transport" role="group" aria-label="Simulation playback controls">
      <div className="transport__buttons">
        <button
          type="button"
          className="btn btn--icon"
          onClick={() => dispatch({ type: 'restart' })}
          aria-label="Restart from day 0"
          title="Restart from day 0"
        >
          <Svg>{Icon.restart}</Svg>
        </button>
        <button
          type="button"
          className="btn btn--icon"
          onClick={() => dispatch({ type: 'step', days: -1 })}
          aria-label="Back one day"
          title="Back one day"
          disabled={time <= 0}
        >
          <Svg>{Icon.back}</Svg>
        </button>
        <button
          type="button"
          className="btn btn--primary transport__play"
          onClick={() => dispatch({ type: 'toggle' })}
          aria-label={playing ? 'Pause simulation' : atEnd ? 'Replay simulation' : 'Play simulation'}
        >
          <Svg>{playing ? Icon.pause : Icon.play}</Svg>
          <span className="transport__play-label">{playing ? 'Pause' : atEnd ? 'Replay' : 'Play'}</span>
        </button>
        <button
          type="button"
          className="btn btn--icon"
          onClick={() => dispatch({ type: 'step', days: 1 })}
          aria-label="Forward one day"
          title="Forward one day"
          disabled={atEnd}
        >
          <Svg>{Icon.fwd}</Svg>
        </button>
      </div>

      <div className="transport__timeline">
        <label htmlFor={`${id}-scrub`} className="visually-hidden">
          Simulation time
        </label>
        <input
          id={`${id}-scrub`}
          type="range"
          className="transport__scrubber"
          min={0}
          max={duration}
          step={0.25}
          value={time}
          style={{ '--pct': `${pct}%` } as React.CSSProperties}
          aria-valuetext={`Day ${Math.floor(time)} of ${Math.round(duration)}`}
          onChange={(e) => dispatch({ type: 'seek', time: Number(e.target.value) })}
        />
        <output className="transport__time num" htmlFor={`${id}-scrub`} aria-live="off">
          <span className="transport__day">Day {Math.floor(time).toString().padStart(3, ' ')}</span>
          <span className="faint"> / {Math.round(duration)}</span>
        </output>
      </div>

      <fieldset className="transport__speed">
        <legend className="visually-hidden">Playback speed</legend>
        <div className="segmented">
          {SPEEDS.map((s) => (
            <label key={s} className="segmented__option">
              <input
                type="radio"
                name={`${id}-speed`}
                value={s}
                checked={speed === s}
                onChange={() => dispatch({ type: 'setSpeed', speed: s as Speed })}
                aria-label={`${s}× speed`}
              />
              <span>{s}×</span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
