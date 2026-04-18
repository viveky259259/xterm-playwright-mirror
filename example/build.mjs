import { build } from 'esbuild';
import { cp, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const outdir = 'public';
if (!existsSync(outdir)) await mkdir(outdir, { recursive: true });

await build({
  entryPoints: ['src/app.ts'],
  bundle: true,
  format: 'esm',
  target: 'es2020',
  outfile: `${outdir}/app.js`,
  sourcemap: true,
  logLevel: 'info'
});

await cp('node_modules/@xterm/xterm/css/xterm.css', `${outdir}/xterm.css`);
console.log('Built example into', outdir);
