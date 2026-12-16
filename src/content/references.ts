export interface Reference {
  readonly id: string;
  readonly citation: string;
  readonly url?: string;
  readonly note: string;
}

/** Academic references. Each is a real, published work; DOIs given where they exist. */
export const REFERENCES: readonly Reference[] = [
  {
    id: 'kermack1927',
    citation:
      'Kermack, W. O., & McKendrick, A. G. (1927). A contribution to the mathematical theory of epidemics. Proceedings of the Royal Society of London. Series A, 115(772), 700–721.',
    url: 'https://doi.org/10.1098/rspa.1927.0118',
    note: 'The original compartmental epidemic model from which the SIR equations derive.',
  },
  {
    id: 'hethcote2000',
    citation: 'Hethcote, H. W. (2000). The mathematics of infectious diseases. SIAM Review, 42(4), 599–653.',
    url: 'https://doi.org/10.1137/S0036144500371907',
    note: 'A widely used review of SIR-type models, thresholds and reproduction numbers.',
  },
  {
    id: 'anderson1991',
    citation:
      'Anderson, R. M., & May, R. M. (1991). Infectious Diseases of Humans: Dynamics and Control. Oxford University Press.',
    note: 'A standard text on transmission dynamics and the immunity threshold.',
  },
  {
    id: 'keeling2008',
    citation:
      'Keeling, M. J., & Rohani, P. (2008). Modeling Infectious Diseases in Humans and Animals. Princeton University Press.',
    note: 'Chapter 2 covers the SIR model, the final-size relation and model assumptions.',
  },
  {
    id: 'vynnycky2010',
    citation:
      'Vynnycky, E., & White, R. G. (2010). An Introduction to Infectious Disease Modelling. Oxford University Press.',
    note: 'An accessible introduction aimed at students new to modelling.',
  },
  {
    id: 'fine2011',
    citation:
      'Fine, P., Eames, K., & Heymann, D. L. (2011). “Herd immunity”: a rough guide. Clinical Infectious Diseases, 52(7), 911–916.',
    url: 'https://doi.org/10.1093/cid/cir007',
    note: 'Explains the 1 − 1/R₀ threshold and why real populations differ from the simple formula.',
  },
  {
    id: 'butcher2016',
    citation: 'Butcher, J. C. (2016). Numerical Methods for Ordinary Differential Equations (3rd ed.). Wiley.',
    url: 'https://doi.org/10.1002/9781119121534',
    note: 'Reference for Euler and Runge–Kutta methods.',
  },
  {
    id: 'okabe2008',
    citation:
      'Okabe, M., & Ito, K. (2008). Color Universal Design (CUD): How to make figures and presentations that are friendly to colorblind people.',
    url: 'https://jfly.uni-koeln.de/color/',
    note: 'Source of the colour-blind-safe palette used for the compartments.',
  },
];
