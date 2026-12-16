# Third-Party Notices

This file lists the third-party packages used by EpiLab, with their licences as read from each package's `package.json` and licence files in `node_modules/`.

**Runtime packages** are the direct production dependencies in `package.json` (`dependencies`) and their installed transitive dependencies. These are bundled (as minified code or font files) into the production build served to users.

**Development-only packages** are the direct `devDependencies` in `package.json`. They are used for building, testing and type-checking and are not shipped in the production bundle. Transitive development dependencies are not listed individually.

## Runtime packages

| Name | Version | Licence | Source URL |
|---|---|---|---|
| react | 19.3.1 | MIT | https://github.com/react/react |
| react-dom | 19.3.1 | MIT | https://github.com/react/react |
| scheduler (transitive, via react-dom) | 0.28.0 | MIT | https://github.com/react/react |
| @fontsource/ibm-plex-mono | 5.3.2 | OFL-1.1 (font files) | https://fontsource.org/fonts/ibm-plex-mono |
| @fontsource/ibm-plex-sans | 5.3.1 | OFL-1.1 (font files) | https://fontsource.org/fonts/ibm-plex-sans |
| @fontsource/ibm-plex-serif | 5.3.1 | OFL-1.1 (font files) | https://fontsource.org/fonts/ibm-plex-serif |

## Development-only packages

| Name | Version | Licence | Source URL |
|---|---|---|---|
| @axe-core/playwright | 4.14.1 | MPL-2.0 | https://github.com/dequelabs/axe-core-npm |
| @playwright/test | 1.66.0 | Apache-2.0 | https://playwright.dev |
| @testing-library/jest-dom | 8.0.0 | MIT | https://github.com/testing-library/jest-dom |
| @testing-library/react | 16.3.3 | MIT | https://github.com/testing-library/react-testing-library |
| @testing-library/user-event | 14.6.15 | MIT | https://github.com/testing-library/user-event |
| @types/node | 26.6.12 | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/node |
| @types/react | 19.3.4 | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/react |
| @types/react-dom | 19.3.0 | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/react-dom |
| @vitejs/plugin-react | 6.3.1 | MIT | https://github.com/vitejs/vite-plugin-react |
| jsdom | 31.3.0 | MIT | https://github.com/jsdom/jsdom |
| typescript | 7.0.2 | Apache-2.0 | https://www.typescriptlang.org/ |
| vite | 8.4.4 | MIT | https://vite.dev |
| vitest | 5.1.2 | MIT | https://vitest.dev |

## Fonts

The application uses IBM Plex Sans, IBM Plex Serif and IBM Plex Mono, supplied through the three `@fontsource/ibm-plex-*` packages.

- The `LICENSE` file inside each font package states: "This Font Software is licensed under the SIL Open Font License, Version 1.1." The copyright line in each file reads "Copyright 2017 IBM Corp." (Mono), "Copyright 2019 IBM Corp." (Sans) or "Copyright 2020 IBM Corp." (Serif).
- The full SIL Open Font License 1.1 text is included in the `LICENSE` file of each font package (`node_modules/@fontsource/ibm-plex-*/LICENSE`).
- Each package's `package.json` and `README.md` also declare OFL-1.1.

Attribution: IBM Plex™ is a trademark of IBM Corp. Fonts licensed under the SIL Open Font License, Version 1.1.

Note: the `LICENSE` files in the font packages contain the OFL 1.1 text only. The trademark sentence above is the attribution wording requested for this project; it does not appear in the packages' licence files.

## Licence obligations

MIT, ISC, BSD, Apache-2.0 and OFL-1.1 licences require that copyright notices and licence text be preserved when the software or fonts are redistributed. This applies to the runtime packages above, and to the build output, which bundles minified code from the runtime packages (React, React DOM and Scheduler) and the IBM Plex font files. Keep this file and the font package `LICENSE` files available with any redistributed copy.

## Items needing review

- **@axe-core/playwright (development only), MPL-2.0:** a weak copyleft licence. It is used only by the test suite and is not part of the production bundle, so it does not affect the shipped application. Review only if the test tooling is ever distributed.
- **@fontsource packages, licence header:** the `package.json` and `LICENSE` files declare OFL-1.1 only. The `LICENSE` files also contain an MIT-style "Permission is hereby granted" paragraph, but that paragraph is part of the OFL 1.1 permission and conditions text, not a separate MIT licence. No separate MIT licence was found for the fontsource packaging.
- **IBM Plex trademark attribution:** the requested trademark sentence is not in the font packages' `LICENSE` files (see Fonts above).
- **Transitive development dependencies:** not audited individually. The `node_modules` tree includes packages such as `lightningcss`, which is not verified here. Run a full licence scan before any distribution of development tooling.
