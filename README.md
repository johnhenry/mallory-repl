# math-repl

A zero-install browser REPL for [@johnhenry/math](https://github.com/johnhenry/math) -- parse, evaluate, differentiate, simplify, and solve symbolic expressions. Everything runs locally in the browser; nothing is sent anywhere.

Built for [johnhenry/math#18](https://github.com/johnhenry/math/issues/18): the "try it in 5 seconds" minimal end of the family's playground spectrum ([mallory](https://github.com/johnhenry/mallory) is the rich, full reactive-graphing-calculator end).

## Features

- A single expression input drives everything: parsed form + LaTeX, simplified form, derivative, numeric evaluation (once every free variable has a value), and real roots.
- A handful of one-click example expressions from the @johnhenry/math COOKBOOK.
- The full session state (expression, variable, provided values) is encoded into the URL hash -- copy the link, and it reproduces the exact same view. Useful as a repro link in bug reports.

## Develop

```bash
npm install
npm run dev        # Vite dev server
npm test            # vitest
npm run typecheck   # tsc --noEmit
npm run build        # tsc --noEmit && vite build -> dist/
npm start            # serve dist/ (production-equivalent, binds 0.0.0.0)
```
