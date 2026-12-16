/**
 * Copy, prediction questions and quiz data for the guided learning page.
 * Everything refers to a fictional population in a simplified SIR model.
 */
import type { CompartmentKey } from '../lib/compartments';

export interface ChapterMeta {
  readonly id: string;
  readonly title: string;
  readonly short: string;
}

export const CHAPTERS: readonly ChapterMeta[] = [
  { id: 'compartments', title: 'The three compartments', short: 'Compartments' },
  { id: 'predict', title: 'Predict the curve', short: 'Predict' },
  { id: 'rise-fall', title: 'Why it rises and then falls', short: 'Rise and fall' },
  { id: 'immunity', title: 'Starting immunity', short: 'Immunity' },
  { id: 'limits', title: 'Models have limits', short: 'Limits' },
  { id: 'quiz', title: 'Knowledge check', short: 'Quiz' },
];

export interface CompartmentInfo {
  readonly key: CompartmentKey;
  readonly oneLine: string;
  readonly definition: string;
  readonly inflow: string;
  readonly outflow: string;
}

export const COMPARTMENT_INFO: readonly CompartmentInfo[] = [
  {
    key: 'susceptible',
    oneLine: 'People who could still become infected.',
    definition:
      'Susceptible (S) people have no immunity in this model. Each contact with an infectious person can move them to I.',
    inflow: 'Nobody. In this simplified model there are no births and immunity never wears off.',
    outflow: 'Infection moves people from S to I at rate β·S·I/N per day.',
  },
  {
    key: 'infectious',
    oneLine: 'People who are infected and can pass it on.',
    definition:
      'Infectious (I) people can infect susceptible people. They remain infectious for 1/γ days on average (5 days when γ = 0.2 per day).',
    inflow: 'Infection moves people from S to I at rate β·S·I/N per day.',
    outflow: 'Recovery moves people from I to R at rate γ·I per day.',
  },
  {
    key: 'recovered',
    oneLine: 'People who have recovered and are immune.',
    definition:
      'Recovered (R) people are assumed to be permanently immune for the rest of the run. Starting immunity is modelled by beginning some people in R.',
    inflow: 'Recovery moves people from I to R at rate γ·I per day (plus anyone placed in R at the start).',
    outflow: 'Nobody. In this simplified model immunity is permanent.',
  },
];

export interface PredictionOption {
  readonly id: string;
  readonly label: string;
  readonly correct: boolean;
  readonly feedback: string;
}

export interface Prediction {
  readonly id: string;
  readonly question: string;
  readonly options: readonly PredictionOption[];
}

export const PREDICT_CURVE: Prediction = {
  id: 'predict-curve',
  question: 'What will the number of infectious people do over time?',
  options: [
    {
      id: 'rises-forever',
      label: 'It keeps rising until everyone is infected.',
      correct: false,
      feedback:
        'Not quite. The curve does rise at first, but the supply of susceptible people shrinks, so growth slows, stops and reverses. Not everyone is infected in this model.',
    },
    {
      id: 'rise-peak-fall',
      label: 'It rises, reaches a peak, then falls.',
      correct: true,
      feedback:
        'Correct. With R₀ = 2.5 each infectious person initially infects more than one other, so I rises. As people move into R, fewer susceptible people remain, and I peaks and then falls.',
    },
    {
      id: 'flat',
      label: 'It stays about the same.',
      correct: false,
      feedback:
        'Not quite. A steady level would need Rₑ to stay at exactly 1, but with R₀ = 2.5 and nobody immune it starts well above 1.',
    },
  ],
};

export const PREDICT_CURVE_AFTER =
  'Notice that the epidemic ends with some people never infected. The outbreak fades because too few susceptible people remain, not because everyone has been infected.';

export const PREDICT_IMMUNITY: Prediction = {
  id: 'predict-immunity',
  question: 'With 60% starting immunity and R₀ = 2.5, what happens to the number of infectious people?',
  options: [
    {
      id: 'big-outbreak',
      label: 'A large outbreak still happens, just a bit smaller.',
      correct: false,
      feedback:
        'Not quite. The immunity threshold for R₀ = 2.5 is 1 − 1/2.5 = 60%. At that level Rₑ starts at about 1 or just below, so there is no growth at all.',
    },
    {
      id: 'no-growth',
      label: 'It never grows: infections only decline from the start.',
      correct: true,
      feedback:
        'Correct. The threshold is 1 − 1/R₀ = 60%. Rₑ = R₀ · S/N starts at about 1 or just below, so in this simplified model the initial cases die out without a sizeable outbreak.',
    },
    {
      id: 'bigger',
      label: 'The outbreak is larger, because more people are in play.',
      correct: false,
      feedback:
        'Not quite. Immune people cannot be infected, so they remove fuel from the outbreak rather than adding to it.',
    },
  ],
};

export interface Assumption {
  readonly title: string;
  readonly detail: string;
}

export const ASSUMPTIONS: readonly Assumption[] = [
  { title: 'Homogeneous mixing', detail: 'Everyone is equally likely to meet everyone else. There is no geography, age or social network.' },
  { title: 'Fixed rates', detail: 'β and γ never change. Nobody changes behaviour and nothing is done to interrupt spread.' },
  { title: 'Permanent immunity', detail: 'Once in R, a person never becomes susceptible again.' },
  { title: 'No births or deaths', detail: 'The population stays at exactly N, so R simply means recovered or removed.' },
  { title: 'Continuous, deterministic people', detail: 'The model tracks smooth quantities such as 3.7 people and gives the same answer every run; real outbreaks involve chance.' },
  { title: 'Closed population', detail: 'Nobody arrives or leaves, and there is no outside source of infection.' },
];

export const CONTRAST = {
  educational: {
    heading: 'Educational simulation (EpiLab)',
    points: [
      'Fictional town of 1,000 people',
      'Fixed, made-up parameters chosen for clarity',
      'One simple structure: S, I and R',
      'Shows how the mechanism works',
      'No real data and no predictions',
    ],
  },
  real: {
    heading: 'Real epidemiological forecasting',
    points: [
      'Real data on cases, populations and behaviour',
      'Parameters estimated from evidence, with uncertainty quantified',
      'Many model structures, often compared against each other',
      'Expert review and continual re-checking against new data',
      'Used with caution, by specialists',
    ],
  },
} as const;

export interface QuizQuestion {
  readonly id: string;
  readonly question: string;
  readonly options: readonly { readonly id: string; readonly label: string; readonly correct: boolean }[];
  readonly explanation: string;
}

export const QUIZ: readonly QuizQuestion[] = [
  {
    id: 'q-meaning-r',
    question: 'In this model, what does an effective reproduction number Rₑ of 1.5 mean?',
    options: [
      { id: 'a', label: 'Each infectious person infects 1.5 people on average at that moment.', correct: true },
      { id: 'b', label: 'Exactly 1.5% of the population is infectious.', correct: false },
      { id: 'c', label: 'The outbreak will last 1.5 times as long.', correct: false },
    ],
    explanation: 'Rₑ is the average number of new infections caused by one infectious person at that moment; above 1 means I is growing.',
  },
  {
    id: 'q-decline',
    question: 'Why does the number of infectious people eventually fall?',
    options: [
      { id: 'a', label: 'Everyone has been infected, so nobody is left.', correct: false },
      { id: 'b', label: 'Susceptible people are depleted until Rₑ drops below 1.', correct: true },
      { id: 'c', label: 'The transmission rate β decreases over time.', correct: false },
    ],
    explanation: 'β is fixed here; as S shrinks, Rₑ = R₀ · S/N falls below 1 and recoveries outnumber new infections.',
  },
  {
    id: 'q-threshold',
    question: 'With R₀ = 2.5, what happens if starting immunity is above the 60% threshold?',
    options: [
      { id: 'a', label: 'Infections still grow first, then fall.', correct: false },
      { id: 'b', label: 'Infections never grow; Rₑ starts below 1.', correct: true },
      { id: 'c', label: 'Infections stay constant.', correct: false },
    ],
    explanation: 'Above 1 − 1/R₀ the starting S/N is below 1/R₀, so Rₑ < 1 from day 0 and infectious numbers only decline.',
  },
  {
    id: 'q-r0',
    question: 'In this model R₀ = β/γ. What does that tell you?',
    options: [
      { id: 'a', label: 'It is the transmission rate per day multiplied by the infectious period 1/γ.', correct: true },
      { id: 'b', label: 'It is the fraction of people who will be infected.', correct: false },
      { id: 'c', label: 'It is the number of days until the peak.', correct: false },
    ],
    explanation: 'β is infections per infectious person per day and 1/γ is the days spent infectious, so β/γ is infections per infectious person over their whole infectious period in a fully susceptible population.',
  },
  {
    id: 'q-forecast',
    question: 'Why can EpiLab not forecast a real outbreak?',
    options: [
      { id: 'a', label: 'Its parameters are fictional and it ignores real data, behaviour and uncertainty.', correct: true },
      { id: 'b', label: 'The equations are mathematically incorrect.', correct: false },
      { id: 'c', label: 'It can only simulate 140 days.', correct: false },
    ],
    explanation: 'The mathematics is sound for the model, but forecasting needs real data, uncertainty estimates and richer structures; this model has none of those.',
  },
];
