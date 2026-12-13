// Rasterises the stacked "VO / NO" mark (the site's /favicon.svg) into the icon set
// in public/ - no redrawing: headless Chrome draws the file's own paths on white.
//   node scripts/make-icons.mjs <favicon.svg> [outDir=public] [workDir=.icons-work]
// Chrome: CHROME_PATH, default the standard Windows install. Run it again whenever
// the mark changes in the panel (Web Sitesi -> /favicon.svg), then commit public/.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [svgPath, outDir = 'public', work = '.icons-work'] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
mkdirSync(work, { recursive: true });
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';

/* The file's own paths, its colour fixed to the light-mode ink (#101010): a PNG
   cannot follow prefers-color-scheme, so it carries the light version on white. */
const svg = readFileSync(svgPath, 'utf8')
  .replace(/<style>[\s\S]*?<\/style>/, '')
  .replace('<svg ', '<svg fill="#101010" ');

/* Drawn on a 512 px page and scaled by the device-scale factor: headless Chrome
   has a minimum window width, and a 180 px window captured a slice of a wider page. */
function render(size, contentRatio, name) {
  const pad = ((1 - contentRatio) / 2) * 100;
  const html = `<!doctype html><html><head><style>
    html,body{margin:0;width:512px;height:512px;background:#ffffff;overflow:hidden}
    .k{position:absolute;left:${pad}%;top:${pad}%;width:${contentRatio * 100}%;height:${contentRatio * 100}%}
    .k svg{width:100%;height:100%;display:block}
  </style></head><body><div class="k">${svg}</div></body></html>`;
  const htmlPath = join(work, `${name}.html`);
  writeFileSync(htmlPath, html);
  const out = join(work, `${name}.png`);
  execFileSync(CHROME, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
    `--user-data-dir=${join(work, 'profile')}`, `--force-device-scale-factor=${size / 512}`, '--default-background-color=ffffffff',
    '--window-size=512,512', `--screenshot=${out}`, 'file:///' + htmlPath.replace(/\\/g, '/'),
  ], { stdio: 'ignore', timeout: 60000 });
  return readFileSync(out);
}

/* Content ratios: the glyph grid fills its viewBox edge to edge.
   - favicon sizes: as large as possible, a hairline margin;
   - "any" icons and the Apple icon: 80% (iOS rounds the corners);
   - maskable: the square must sit inside the 80% safe circle -> side <= 0.8/sqrt2 = 0.566. */
const files = {
  'apple-touch-icon.png': render(180, 0.8, 'apple-touch-icon'),
  'icon-192.png': render(192, 0.8, 'icon-192'),
  'icon-512.png': render(512, 0.8, 'icon-512'),
  'icon-maskable-512.png': render(512, 0.56, 'icon-maskable-512'),
};
for (const [name, bytes] of Object.entries(files)) writeFileSync(join(outDir, name), bytes);

/* favicon.ico: PNG-in-ICO (supported by every current browser), 16/32/48. */
const pngs = [16, 32, 48].map((s) => ({ s, b: render(s, 0.92, `ico-${s}`) }));
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(pngs.length, 4);
let offset = 6 + 16 * pngs.length;
const dir = pngs.map(({ s, b }) => {
  const e = Buffer.alloc(16);
  e.writeUInt8(s, 0); e.writeUInt8(s, 1); e.writeUInt8(0, 2); e.writeUInt8(0, 3);
  e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6); e.writeUInt32LE(b.length, 8); e.writeUInt32LE(offset, 12);
  offset += b.length;
  return e;
});
writeFileSync(join(outDir, 'favicon.ico'), Buffer.concat([header, ...dir, ...pngs.map((p) => p.b)]));
console.log('icons written:', [...Object.keys(files), 'favicon.ico'].join(', '));
