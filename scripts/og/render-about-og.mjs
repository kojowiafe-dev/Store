// Renders scripts/og/about-og-image.tsx to the /about link preview JPEG.
// Run from the repo root:  node scripts/og/render-about-og.mjs
// Needs: esbuild (borrowed from motion-design/node_modules) and ffmpeg.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve('.');
const tmp = mkdtempSync(join(tmpdir(), 'og-'));
const bundle = join(tmp, 'og.mjs');
const esbuild = join(root, 'motion-design/node_modules/.bin/esbuild');

// 1. Compile the TSX (JSX -> JS) into one ES module.
execFileSync(esbuild, [
  join(root, 'scripts/og/about-og-image.tsx'),
  '--bundle', '--platform=node', '--format=esm', '--jsx=automatic',
  '--external:next/og', '--external:react', '--external:react/jsx-runtime',
  `--outfile=${bundle}`, '--log-level=warning',
]);
// 2. Point the bare imports at the app's own copies (the bundle lives in /tmp).
const og = pathToFileURL(join(root, 'node_modules/next/dist/compiled/@vercel/og/index.node.js')).href;
const jsx = pathToFileURL(join(root, 'node_modules/react/jsx-runtime.js')).href;
writeFileSync(
  bundle,
  readFileSync(bundle, 'utf8').replace('from "next/og"', `from "${og}"`).replace('from "react/jsx-runtime"', `from "${jsx}"`),
);

// 3. Render to PNG, then save a compact JPEG where Next expects it.
const { default: render } = await import(pathToFileURL(bundle).href);
const png = join(tmp, 'og.png');
writeFileSync(png, Buffer.from(await render().arrayBuffer()));
const out = join(root, 'src/app/(public)/about/opengraph-image.jpg');
execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', png, '-q:v', '3', out]);
console.log('wrote', out, readFileSync(out).length, 'bytes');
