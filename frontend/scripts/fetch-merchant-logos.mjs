// Downloads a logo for each merchant in shared/brands/merchant-list.json into
// public/logos/merchants/<slug>.svg, so the app serves them itself and never sends a
// user's merchants to a third party. Run from frontend/; existing files are kept
// (pass --force to refetch). Merchants it can't find a sharp logo for are listed —
// drop a square SVG in by hand or remove the entry.
//   node scripts/fetch-merchant-logos.mjs [--force]
import { readFile, writeFile, access } from 'node:fs/promises';
import { resolve } from 'node:path';
import process from 'node:process';
import { Buffer } from 'node:buffer';

const root = process.cwd();
const merchants = JSON.parse(
  await readFile(resolve(root, '../shared/brands/merchant-list.json'), 'utf8'),
);
const outDir = resolve(root, 'public/logos/merchants');
const force = process.argv.includes('--force');
const SIZE = 128;
const MIN_SIZE = 32; // smaller icons look blurry in the tile

const exists = (path) =>
  access(path).then(
    () => true,
    () => false,
  );

/** { mime, width } of a PNG or JPEG, read from its header; null for anything else. */
function rasterInfo(buf) {
  if (buf.subarray(1, 4).toString() === 'PNG')
    return { mime: 'image/png', width: buf.readUInt32BE(16) };
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  for (let i = 2; i + 9 < buf.length; i += 2 + buf.readUInt16BE(i + 2)) {
    const marker = buf[i + 1];
    if (marker >= 0xc0 && marker <= 0xc3)
      return { mime: 'image/jpeg', width: buf.readUInt16BE(i + 7) };
  }
  return null;
}

// A raster icon is wrapped in an SVG so every logo is <slug>.svg and the app needs no manifest.
const wrap = (buf, mime) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}"><image width="${SIZE}" height="${SIZE}" href="data:${mime};base64,${buf.toString('base64')}"/></svg>\n`;

async function get(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    return res.ok ? Buffer.from(await res.arrayBuffer()) : null;
  } catch {
    return null;
  }
}

async function siteIcon(domain) {
  const buf = await get(
    `https://t1.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://${domain}&size=${SIZE}`,
  );
  const info = buf && rasterInfo(buf);
  return info && info.width >= MIN_SIZE ? wrap(buf, info.mime) : null;
}

// simple-icons (CC0): a brand-coloured vector glyph, used when the site's own icon is too small.
async function simpleIcon(slug) {
  const buf = await get(`https://cdn.simpleicons.org/${slug}`);
  return buf?.toString().startsWith('<svg') ? buf.toString() : null;
}

const missing = [];
for (const { slug, domain, simpleIconSlug } of merchants) {
  const file = resolve(outDir, `${slug}.svg`);
  if (!force && (await exists(file))) continue;
  const svg =
    (await siteIcon(domain)) ??
    (await siteIcon(`www.${domain}`)) ??
    (await simpleIcon(simpleIconSlug ?? slug));
  if (!svg) {
    missing.push(`${slug} (${domain})`);
    continue;
  }
  await writeFile(file, svg);
  console.log(`✓ ${slug}`);
}
if (missing.length) {
  console.warn(`No logo for: ${missing.join(', ')}`);
  process.exitCode = 1;
}
