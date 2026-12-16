<div align="center">
  <img src="public/favicon.svg" alt="EpiLab logo" width="64" />
  <h1>EpiLab</h1>
  <p><strong>An interactive laboratory for exploring the mathematics of epidemics.</strong></p>
  <p>
    <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white" alt="TypeScript 7" />
    <img src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" alt="Vite 8" />
    <img src="https://img.shields.io/badge/License-MIT-green" alt="MIT licence" />
  </p>
</div>

![EpiLab homepage](docs/screenshots/landing.png)

## Overview

EpiLab is an educational web application that makes the SIR (Susceptible, Infectious, Recovered) model easier to understand through interactive simulations. Explore epidemic curves, compare hypothetical scenarios and learn how starting immunity changes the behaviour of a fictional population.

Everything runs in the browser. No backend, accounts or API keys are required.

## Features

- **Simulation lab** — visual population model, playback controls, interactive charts and live statistics.
- **Scenario comparison** — compare two fictional classroom scenarios on a shared timeline.
- **Guided learning** — six interactive chapters and a five-question quiz.
- **Mathematical methods** — equations, assumptions and an interactive Euler versus RK4 demonstration.
- **Accessibility** — keyboard controls, reduced-motion support and colour-independent visual indicators.

## Screenshots

| Simulation lab | Scenario comparison |
| :---: | :---: |
| ![Simulation laboratory](docs/screenshots/lab.png) | ![Scenario comparison](docs/screenshots/compare.png) |

## Getting started

**Prerequisites:** Node.js 22.22+, 24.15+ or 26+ and npm.

```sh
npm ci
npm run dev
```

Open `http://localhost:5173` in your browser.

## Development

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and create a production build |
| `npm run preview` | Preview the production build |
| `npm run typecheck` | Run TypeScript checks |
| `npm test` | Run unit and component tests |
| `npm run test:e2e` | Run browser and accessibility tests |
| `npm run test:all` | Run tests and the production build |

Browser tests use a locally installed copy of Google Chrome.

## Architecture

```text
src/
├── model/        Mathematical simulation engine
├── state/        Simulation playback and state
├── charts/       Interactive SVG charts
├── components/   Reusable UI and canvas visualisations
├── content/      Lessons and reference material
├── pages/        Application routes
├── lib/          Shared utilities
└── styles/       CSS design system

tests/            Unit and component tests
e2e/              Browser tests
```

The simulation engine is written in TypeScript and uses the fourth-order Runge–Kutta method (RK4). Simulation results are computed in advance, independently of the interface, to support deterministic playback and synchronised visualisations.

The Methods page explains the mathematical assumptions, numerical approach and limitations in more detail.

## Deployment

EpiLab is configured for static hosting on Vercel.

- Framework preset: Vite
- Build command: `npm run build`
- Output directory: `dist`

## Credits 

OpenAI Codex was the only AI tool used, exclusively for final interface refinement, responsive design, testing and release preparation.

## Disclaimer

EpiLab uses simplified mathematical models and fictional populations for educational purposes. It is not intended for real-world epidemiological forecasting or medical advice.

## Licence

Released under the [MIT licence](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) for dependency licences.
