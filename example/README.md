# playwright-mirror-example

A runnable demo that uses
[`@viveky/xterm-addon-playwright-mirror`](../addon) plus a Playwright test
suite that drives the resulting page through the mirror's selectors.

## Run

```bash
# Build the addon first
cd ../addon && npm install && npm run build

# Then in this directory
npm install
npm test         # builds, serves on :4123, runs Playwright (chromium)
# or
npm start        # interactive — open http://localhost:4123
```

## What's in the example

- [`src/app.ts`](./src/app.ts) — a fake REPL with `echo`, `help`, `date`,
  `clear` commands, mirrored via the addon
- [`tests/repl.spec.ts`](./tests/repl.spec.ts) — 7 Playwright tests
  exercising banner text, prompt position, command output, error lines,
  multi-command ordering, `clear`, and scrollback survival
