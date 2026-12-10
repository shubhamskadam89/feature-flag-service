# Third-party notices

The frontend includes code copied or adapted from the projects below. Each one is used under its license, and copied files keep their copyright notice.

## Copied or adapted source

| Source | License | Where it landed |
|---|---|---|
| [shadcn/ui](https://github.com/shadcn-ui/ui) | MIT | `src/components/ui/{badge,button,card,checkbox,dialog,dropdown-menu,input,label,select,separator,sheet,skeleton,slider,sonner,switch,table,tabs,textarea,tooltip}.tsx`, generated with the shadcn CLI and re-themed to the project's tokens |
| [Magic UI](https://github.com/magicuidesign/magicui) NumberTicker | MIT | `src/components/ui/number-ticker.tsx`, adapted |

## Runtime dependencies

| Package | License |
|---|---|
| radix-ui | MIT |
| motion | MIT |
| sonner | MIT |
| lucide-react | ISC |
| tw-animate-css | MIT |
| class-variance-authority | Apache-2.0 |
| clsx | MIT |
| tailwind-merge | MIT |

## Inspiration only

Effects inspired by React Bits, Animate UI or Aceternity UI are rebuilt from scratch, and the pull request that adds one names its source. None of their code is copied or installed. `npm run check:design` fails if code imports `react-bits`, `animate-ui`, `gsap` or `@aceternity`.
