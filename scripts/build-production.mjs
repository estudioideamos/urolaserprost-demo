import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const output = new URL('dist/', root);
const productionUrl = 'https://urolaserprost.com.ar/';
const demoUrl = 'https://estudioideamos.github.io/urolaserprost-demo/';
const previewRobots = '<meta name="robots" content="noindex, nofollow">';

const [previewHtml, css, js] = await Promise.all([
  readFile(new URL('index.html', root), 'utf8'),
  readFile(new URL('styles.css', root), 'utf8'),
  readFile(new URL('main.js', root), 'utf8'),
]);

if (!previewHtml.includes(previewRobots) || !previewHtml.includes(demoUrl)) {
  throw new Error('Faltan las etiquetas de la vista previa que se sustituyen para producción.');
}

const revisions = new Map([
  ['styles.css', css],
  ['main.js', js],
].map(([file, content]) => [file, createHash('sha256').update(content).digest('hex').slice(0, 12)]));

const html = previewHtml
  .replace(' data-palette-preview', '')
  .replace(/^\s*<script src="palette\.js\?v=\d+"><\/script>\r?\n/m, '')
  .replace(/^  <details class="palette-switcher"[^>]*>[\s\S]*?<\/details>\r?\n/m, '')
  .replace(previewRobots, [
    '<meta name="robots" content="max-image-preview:large">',
    `  <link rel="canonical" href="${productionUrl}">`,
    `  <meta property="og:url" content="${productionUrl}">`,
  ].join('\n'))
  .replaceAll(demoUrl, productionUrl)
  .replace(/(styles\.css|main\.js)\?v=\d+/g, (_, file) => `${file}?v=${revisions.get(file)}`);

const robots = [
  'User-agent: OAI-SearchBot',
  'Allow: /',
  '',
  'User-agent: *',
  'Allow: /',
  '',
  `Sitemap: ${productionUrl}sitemap.xml`,
  '',
].join('\n');

const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  `  <url><loc>${productionUrl}</loc></url>`,
  '</urlset>',
  '',
].join('\n');

const assets = new Set(`${html}\n${css}\n${js}`.match(/assets\/[a-z0-9-]+\.[a-z0-9]+/gi) ?? []);
assets.add('assets/roboto-OFL.txt');
assets.add('assets/poppins-OFL.txt');
assets.add('assets/oswald-OFL.txt');
assets.add('assets/lenis-MIT.txt');

await mkdir(new URL('assets/', output), { recursive: true });
await Promise.all([
  writeFile(new URL('index.html', output), html),
  writeFile(new URL('robots.txt', output), robots),
  writeFile(new URL('sitemap.xml', output), sitemap),
  writeFile(new URL('styles.css', output), css),
  writeFile(new URL('main.js', output), js),
  ...[...assets].map((file) =>
    copyFile(new URL(file, root), new URL(file, output))),
]);

console.log('Versión de producción disponible en dist/.');
