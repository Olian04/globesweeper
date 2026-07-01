// Rasterizes public/icons/favicon.svg into the PNG sizes the PWA manifest needs.
// Run once with: node scripts/gen-icons.mjs  (sharp is a one-off dev tool).
import sharp from 'sharp';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const dir = resolve(dirname(fileURLToPath(import.meta.url)), '../public/icons');
const svg = readFileSync(resolve(dir, 'favicon.svg'));

await sharp(svg).resize(192, 192).png().toFile(resolve(dir, 'icon-192.png'));
await sharp(svg).resize(512, 512).png().toFile(resolve(dir, 'icon-512.png'));

// Maskable: full-bleed background with the artwork inset into the safe zone.
const inner = await sharp(svg).resize(410, 410).png().toBuffer();
await sharp({
  create: { width: 512, height: 512, channels: 4, background: '#2b2b30' },
})
  .composite([{ input: inner, gravity: 'center' }])
  .png()
  .toFile(resolve(dir, 'icon-512-maskable.png'));

console.log('icons written to', dir);
