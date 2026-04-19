/**
 * Copyright (c) 2026 The xterm.js authors. All rights reserved.
 * @license MIT
 */

import type { IDisposable, ITerminalAddon, Terminal } from '@xterm/xterm';

export interface IPlaywrightMirrorOptions {
  /**
   * The attribute used to tag the mirror container and rows. Defaults to
   * `data-testid`, which matches Playwright's default `getByTestId` selector.
   */
  testIdAttribute?: string;

  /**
   * Value of the test-id attribute on the mirror container. Defaults to
   * `terminal`.
   */
  containerTestId?: string;

  /**
   * Value of the test-id attribute on each row. Defaults to `terminal-row`.
   */
  rowTestId?: string;

  /**
   * When `true` (default) the mirror reflects the entire scrollback buffer.
   * When `false` only the visible viewport is mirrored.
   */
  scrollback?: boolean;

  /**
   * Cap on the number of rows mirrored. The most recent rows are kept and
   * older rows are dropped from the DOM. `0` (default) means unlimited.
   * Useful for long-running terminals where unbounded scrollback would grow
   * the DOM indefinitely.
   */
  maxRows?: number;

  /**
   * Debounce window (in milliseconds) for buffer→DOM updates. `0` (default)
   * flushes synchronously on the next microtask after a write.
   */
  debounceMs?: number;
}

const CONTAINER_CLASS = 'xterm-test-mirror';
const ROW_CLASS = 'xterm-test-mirror-row';

const DEFAULTS: Required<IPlaywrightMirrorOptions> = {
  testIdAttribute: 'data-testid',
  containerTestId: 'terminal',
  rowTestId: 'terminal-row',
  scrollback: true,
  maxRows: 0,
  debounceMs: 0
};

/**
 * An xterm.js addon that mirrors the terminal buffer into a hidden DOM tree
 * so Playwright (and other DOM-driven test runners) can locate terminal
 * content with selectors like `getByText`, `getByTestId`, and `locator`.
 */
export class PlaywrightMirrorAddon implements ITerminalAddon {
  private readonly _options: Required<IPlaywrightMirrorOptions>;
  private _terminal: Terminal | undefined;
  private _root: HTMLElement | undefined;
  private _disposables: IDisposable[] = [];
  private _scheduled = false;
  private _debounceHandle: ReturnType<typeof setTimeout> | undefined;

  constructor(options: IPlaywrightMirrorOptions = {}) {
    this._options = { ...DEFAULTS, ...options };
  }

  public get root(): HTMLElement | undefined {
    return this._root;
  }

  public activate(terminal: Terminal): void {
    if (this._terminal) {
      return;
    }
    this._terminal = terminal;

    this._disposables.push(terminal.onWriteParsed(() => this._schedule()));
    this._disposables.push(terminal.onResize(() => this._schedule()));
    this._disposables.push(terminal.onScroll(() => this._schedule()));

    this._render();
  }

  private _ensureRoot(): HTMLElement | undefined {
    if (this._root) {
      return this._root;
    }
    const host = this._terminal?.element;
    if (!host) {
      return undefined;
    }
    const doc = host.ownerDocument;
    const root = doc.createElement('div');
    root.classList.add(CONTAINER_CLASS);
    root.setAttribute(this._options.testIdAttribute, this._options.containerTestId);
    root.setAttribute('aria-hidden', 'true');
    Object.assign(root.style, {
      position: 'absolute',
      left: '-99999px',
      top: '0',
      width: '1px',
      height: '1px',
      overflow: 'hidden',
      whiteSpace: 'pre',
      pointerEvents: 'none'
    } satisfies Partial<CSSStyleDeclaration>);
    host.appendChild(root);
    this._root = root;
    return root;
  }

  public refresh(): void {
    this._render();
  }

  public dispose(): void {
    if (this._debounceHandle !== undefined) {
      clearTimeout(this._debounceHandle);
      this._debounceHandle = undefined;
    }
    for (const d of this._disposables) {
      d.dispose();
    }
    this._disposables = [];
    this._root?.remove();
    this._root = undefined;
    this._terminal = undefined;
  }

  private _schedule(): void {
    if (this._options.debounceMs > 0) {
      if (this._debounceHandle !== undefined) {
        return;
      }
      this._debounceHandle = setTimeout(() => {
        this._debounceHandle = undefined;
        this._render();
      }, this._options.debounceMs);
      return;
    }

    if (this._scheduled) {
      return;
    }
    this._scheduled = true;
    queueMicrotask(() => {
      this._scheduled = false;
      this._render();
    });
  }

  private _render(): void {
    const terminal = this._terminal;
    if (!terminal) {
      return;
    }
    const root = this._ensureRoot();
    if (!root) {
      return;
    }

    const buffer = terminal.buffer.active;
    const totalLines = buffer.length;
    const viewportRows = terminal.rows;
    let startLine = this._options.scrollback ? 0 : Math.max(0, buffer.viewportY);
    const endLine = this._options.scrollback ? totalLines : Math.min(totalLines, startLine + viewportRows);
    if (this._options.maxRows > 0 && endLine - startLine > this._options.maxRows) {
      startLine = endLine - this._options.maxRows;
    }
    const rowCount = Math.max(0, endLine - startLine);

    while (root.children.length > rowCount) {
      root.removeChild(root.lastChild!);
    }
    const doc = root.ownerDocument;
    while (root.children.length < rowCount) {
      const row = doc.createElement('div');
      row.classList.add(ROW_CLASS);
      row.setAttribute(this._options.testIdAttribute, this._options.rowTestId);
      root.appendChild(row);
    }

    for (let i = 0; i < rowCount; i++) {
      const lineIndex = startLine + i;
      const line = buffer.getLine(lineIndex);
      const text = line ? line.translateToString(true) : '';
      const element = root.children[i] as HTMLElement;
      element.setAttribute('data-row-index', String(i));
      element.setAttribute('data-buffer-line', String(lineIndex));
      if (element.textContent !== text) {
        element.textContent = text;
      }
    }
  }
}
