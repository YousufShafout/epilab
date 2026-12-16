/**
 * MathML Core element typings for JSX. React renders these natively, but the
 * installed @types/react does not declare them.
 */
import type { HTMLAttributes } from 'react';

type MathMLProps = HTMLAttributes<HTMLElement> & {
  display?: 'block' | 'inline';
  width?: string;
};

declare module 'react' {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      math: MathMLProps;
      mi: MathMLProps;
      mn: MathMLProps;
      mo: MathMLProps;
      mrow: MathMLProps;
      mfrac: MathMLProps;
      msub: MathMLProps;
      msup: MathMLProps;
      mspace: MathMLProps;
    }
  }
}
