# @viveky/xterm-addon-playwright-mirror

An xterm.js addon that mirrors the terminal buffer into a hidden DOM tree so
Playwright can locate terminal content with selectors. See the
[repository README](../README.md) for full docs and a runnable example.

## Install

```bash
npm install @viveky/xterm-addon-playwright-mirror
```

## Use

```ts
import { Terminal } from '@xterm/xterm';
import { PlaywrightMirrorAddon } from '@viveky/xterm-addon-playwright-mirror';

const term = new Terminal();
term.open(document.getElementById('terminal-container')!);
term.loadAddon(new PlaywrightMirrorAddon());
```

In tests:

```ts
const term = page.getByTestId('terminal');
await expect(term.getByText('hello world', { exact: true })).toBeVisible();
```

## Build

```bash
npm install
npm run build
```

Outputs to `lib/`.

## License

MIT
