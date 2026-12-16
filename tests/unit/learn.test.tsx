import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { LearnPage } from '../../src/pages/LearnPage';
import { CHAPTERS, PREDICT_CURVE, PREDICT_IMMUNITY, QUIZ } from '../../src/content/learn';

if (typeof window.matchMedia !== 'function') {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

const goTo = (n: number) => {
  const nav = screen.getByRole('navigation', { name: 'Chapters' });
  fireEvent.click(within(nav).getByRole('button', { name: new RegExp(CHAPTERS[n]!.title) }));
};

describe('learn content integrity', () => {
  it('has six chapters', () => {
    expect(CHAPTERS).toHaveLength(6);
  });

  it('every prediction has exactly one correct option with feedback', () => {
    for (const p of [PREDICT_CURVE, PREDICT_IMMUNITY]) {
      expect(p.options.filter((o) => o.correct)).toHaveLength(1);
      for (const o of p.options) expect(o.feedback.trim().length).toBeGreaterThan(0);
    }
  });

  it('every quiz question has exactly one correct option and an explanation', () => {
    expect(QUIZ).toHaveLength(5);
    for (const q of QUIZ) {
      expect(q.options.filter((o) => o.correct)).toHaveLength(1);
      expect(q.explanation.trim().length).toBeGreaterThan(0);
      expect(new Set(q.options.map((o) => o.id)).size).toBe(q.options.length);
    }
  });
});

describe('LearnPage', () => {
  it('navigates between steps and marks the current one', () => {
    render(<LearnPage />);
    const nav = screen.getByRole('navigation', { name: 'Chapters' });
    expect(within(nav).getByRole('button', { name: /The three compartments/ })).toHaveAttribute('aria-current', 'step');
    expect(screen.getByRole('button', { name: /Previous/ })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: /Next/ }));
    expect(within(nav).getByRole('button', { name: /Predict the curve/ })).toHaveAttribute('aria-current', 'step');
    expect(screen.getByRole('heading', { level: 2, name: 'Predict the curve' })).toHaveFocus();

    fireEvent.click(screen.getByRole('button', { name: /Previous/ }));
    expect(within(nav).getByRole('button', { name: /The three compartments/ })).toHaveAttribute('aria-current', 'step');
  });

  it('shows a compartment definition when selected', () => {
    render(<LearnPage />);
    fireEvent.click(screen.getByRole('button', { name: /R · Recovered/ }));
    expect(screen.getByText(/permanently immune/)).toBeInTheDocument();
  });

  it('reveals feedback only after a prediction is locked in', () => {
    render(<LearnPage />);
    goTo(1);
    expect(screen.queryByText(/Correct\./)).not.toBeInTheDocument();
    expect(screen.queryByRole('figure')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: /rises, reaches a peak/ }));
    fireEvent.click(screen.getByRole('button', { name: /Lock in/ }));
    expect(screen.getByText('Correct.', { selector: 'strong' })).toBeInTheDocument();
    expect(screen.getByText(/Not everyone is infected|not 100%/)).toBeInTheDocument();
  });

  it('shows a live Re readout on the rise-and-fall step', () => {
    render(<LearnPage />);
    goTo(2);
    expect(screen.getByText(/Rₑ = 2\.\d\d > 1 → infections rising/)).toBeInTheDocument();
    fireEvent.change(screen.getByRole('slider', { name: /^Day/ }), { target: { value: '140' } });
    expect(screen.getByText(/< 1 → infections falling/)).toBeInTheDocument();
  });

  it('immunity slider reports no growth above the threshold', () => {
    render(<LearnPage />);
    goTo(3);
    fireEvent.click(screen.getByRole('radio', { name: /never grows/ }));
    fireEvent.click(screen.getByRole('button', { name: /Lock in/ }));
    fireEvent.change(screen.getByRole('slider', { name: /Starting immunity/ }), { target: { value: '70' } });
    expect(screen.getByText(/infections never grow/)).toBeInTheDocument();
  });

  it('scores the quiz and resets', () => {
    render(<LearnPage />);
    goTo(5);
    const groups = screen.getAllByRole('group');
    expect(groups.length).toBeGreaterThanOrEqual(QUIZ.length);
    QUIZ.forEach((q, i) => {
      const correct = q.options.find((o) => o.correct)!;
      // Wrong answer for the first question, correct for the rest.
      const target = i === 0 ? q.options.find((o) => !o.correct)! : correct;
      fireEvent.click(screen.getByRole('radio', { name: target.label }));
      fireEvent.click(screen.getAllByRole('button', { name: 'Check answer' })[0]!);
    });
    expect(screen.getByText(/Score: 4 of 5/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.queryByText(/Score:/)).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Check answer' })).toHaveLength(5);
  });
});
