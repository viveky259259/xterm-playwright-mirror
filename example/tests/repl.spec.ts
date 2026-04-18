import { test, expect, Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  // Wait for the addon to mount its mirror container.
  await page.getByTestId('terminal').waitFor({ state: 'attached' });
  await flush(page);
});

test('welcome banner is queryable via getByText through the mirror', async ({ page }) => {
  const mirror = page.getByTestId('terminal');
  await expect(mirror.getByText('Welcome to FakeREPL.')).toHaveCount(1);
  await expect(mirror.getByText('Type a command and press Enter.', { exact: false })).toHaveCount(1);
});

test('initial prompt sits on a known row index', async ({ page }) => {
  // Banner is 2 lines, so the prompt should be on row index 2.
  const promptRow = page.locator('[data-testid="terminal-row"][data-row-index="2"]');
  await expect(promptRow).toHaveText(/^\$\s*$/);
});

test('typing `echo hello world` produces visible output', async ({ page }) => {
  await type(page, 'echo hello world');
  await press(page, 'Enter');
  await flush(page);

  const mirror = page.getByTestId('terminal');
  // Exact match: just the output row, not the row showing "$ echo hello world".
  await expect(mirror.getByText('hello world', { exact: true })).toHaveCount(1);
});

test('unknown command shows an error line', async ({ page }) => {
  await type(page, 'frobnicate');
  await press(page, 'Enter');
  await flush(page);

  await expect(
    page.getByTestId('terminal').getByText('fakerepl: command not found: frobnicate')
  ).toHaveCount(1);
});

test('multiple commands accumulate as discrete rows', async ({ page }) => {
  await runLine(page, 'echo one');
  await runLine(page, 'echo two');
  await runLine(page, 'echo three');

  const mirror = page.getByTestId('terminal');
  await expect(mirror.getByText('one', { exact: true })).toHaveCount(1);
  await expect(mirror.getByText('two', { exact: true })).toHaveCount(1);
  await expect(mirror.getByText('three', { exact: true })).toHaveCount(1);

  // Order is preserved — each output sits on a row with a higher data-row-index than the previous.
  const rows = await page.locator('[data-testid="terminal-row"]').allTextContents();
  const idxOne = rows.findIndex(t => t.trim() === 'one');
  const idxTwo = rows.findIndex(t => t.trim() === 'two');
  const idxThree = rows.findIndex(t => t.trim() === 'three');
  expect(idxOne).toBeLessThan(idxTwo);
  expect(idxTwo).toBeLessThan(idxThree);
});

test('clear empties the mirror down to the new prompt', async ({ page }) => {
  await runLine(page, 'echo before-clear');
  await runLine(page, 'clear');

  const mirror = page.getByTestId('terminal');
  await expect(mirror.getByText('before-clear')).toHaveCount(0);
  // After clear the prompt is on row 0.
  await expect(page.locator('[data-testid="terminal-row"][data-row-index="0"]'))
    .toHaveText(/^\$\s*$/);
});

test('scrollback rows are available even after they leave the viewport', async ({ page }) => {
  for (let i = 0; i < 30; i++) {
    await runLine(page, `echo line-${i}`);
  }
  const mirror = page.getByTestId('terminal');
  await expect(mirror.getByText('line-0', { exact: true })).toHaveCount(1);
  await expect(mirror.getByText('line-29', { exact: true })).toHaveCount(1);
});

// Helpers

async function type(page: Page, text: string): Promise<void> {
  await page.evaluate((t: string) => (window as any).term.input(t, true), text);
}

async function press(page: Page, key: 'Enter'): Promise<void> {
  // xterm.input() with '\r' is the simplest way to inject a key locally without
  // worrying about textarea focus across browsers.
  await page.evaluate(() => (window as any).term.input('\r', true));
}

async function runLine(page: Page, line: string): Promise<void> {
  await type(page, line);
  await press(page, 'Enter');
  await flush(page);
}

async function flush(page: Page): Promise<void> {
  await page.evaluate(() => (window as any).mirror.refresh());
}
