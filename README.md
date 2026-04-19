# xterm-playwright-mirror

An [xterm.js](https://xtermjs.org/) addon that mirrors the terminal buffer into
a hidden DOM tree so [Playwright](https://playwright.dev/) (and any other
DOM-driven test runner) can locate terminal content with selectors like
`getByText`, `getByTestId`, and `locator`.

xterm.js renders to a `<canvas>` by default, which is invisible to Playwright's
DOM selectors. This addon attaches a hidden, structurally-queryable DOM mirror
under `terminal.element` so integration tests can assert on terminal output
without writing screenshot diffs or polling the canvas.

## Layout

- [`addon/`](./addon) — the addon package (`@viveky/xterm-addon-playwright-mirror`)
- [`example/`](./example) — a runnable demo app (a fake REPL) plus a Playwright
  test suite that drives it through the mirror

## Quick start

```bash
# 1. Build the addon
cd addon && npm install && npm run build

# 2. Run the example end-to-end (builds, serves, runs Playwright)
cd ../example && npm install && npm test
```

## Using the addon

```ts
import { Terminal } from '@xterm/xterm';
import { PlaywrightMirrorAddon } from '@viveky/xterm-addon-playwright-mirror';

const term = new Terminal();
term.open(document.getElementById('terminal-container')!);
term.loadAddon(new PlaywrightMirrorAddon());
```

Then in your Playwright tests:

```ts
// Scope queries to the mirror so they don't collide with the renderer's DOM
const term = page.getByTestId('terminal');

await expect(term.getByText('Welcome', { exact: false })).toBeVisible();
await expect(term.locator('[data-row-index="2"]')).toHaveText(/^\$/);
```

## DOM contract

```html
<div data-testid="terminal" class="xterm-test-mirror" aria-hidden="true">
  <div data-testid="terminal-row" data-row-index="0" data-buffer-line="0">$ npm test</div>
  <div data-testid="terminal-row" data-row-index="1" data-buffer-line="1">PASS</div>
  ...
</div>
```

The container is visually hidden (`position: absolute; left: -99999px`) but
remains in the DOM for selectors. It does not intercept clicks or affect
layout.

## Options

```ts
new PlaywrightMirrorAddon({
  testIdAttribute: 'data-testid',  // default
  containerTestId: 'terminal',     // default
  rowTestId:       'terminal-row', // default
  scrollback:      true,           // mirror full scrollback (false = viewport only)
  maxRows:         0,              // 0 = unlimited; cap to bound DOM growth on long-running terminals.
                                   // When this cap kicks in, `data-row-index` is 0-based within the
                                   // mirrored window and no longer corresponds to absolute buffer lines.
  debounceMs:      0               // 0 = next-microtask; >0 = setTimeout debounce
});
```

`mirror.refresh()` forces an immediate flush — useful when a test writes to the
terminal and asserts in the very next tick.

## Why a separate addon (not the AccessibilityManager)?

xterm.js already has an `AccessibilityManager` that mirrors visible rows for
screen readers, but it:

- only runs when `screenReaderMode: true`;
- only mirrors the visible viewport (no scrollback);
- scales each row visually to align with the canvas, which produces noisy DOM
  attributes for tests.

This addon has a different lifecycle, ships full-scrollback access by default,
and keeps test concerns out of the a11y code path (single responsibility).

## License

MIT
