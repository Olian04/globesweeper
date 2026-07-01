// Generates the Globesweeper app icon: a hex-tiled globe with sphere shading,
// written to public/icons/favicon.svg and rasterized to the PWA PNG sizes.
// Run with: node scripts/gen-icons.mjs   (sharp is a one-off dev dependency).
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const dir = resolve(dirname(fileURLToPath(import.meta.url)), '../public/icons');

const SIZE = 512;
const CX = SIZE / 2;
const CY = SIZE / 2;
const R = 236; // ball radius
const S = 30; // hex size (center → vertex), flat-top

// Deterministic per-cell RNG so the icon is stable across regenerations.
function rng(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const REVEALED = ['#ececee', '#dcdce0'];
const HIDDEN = ['#3a3a42', '#31313a'];
const FLAG = '#e2912f';
const NUM = { 1: '#1f6fd0', 2: '#2f9140', 3: '#cf3030' };

function hexPoints(cx, cy, s, inset = 0.9) {
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i; // flat-top
    pts.push(`${(cx + Math.cos(a) * s * inset).toFixed(1)},${(cy + Math.sin(a) * s * inset).toFixed(1)}`);
  }
  return pts.join(' ');
}

function buildSvg() {
  const tiles = [];
  const dx = 1.5 * S;
  const dy = Math.sqrt(3) * S;
  const cols = Math.ceil((R * 2) / dx) + 2;
  const rows = Math.ceil((R * 2) / dy) + 2;

  for (let c = -cols; c <= cols; c++) {
    for (let r = -rows; r <= rows; r++) {
      const cx = CX + c * dx;
      const cy = CY + r * dy + (c & 1 ? dy / 2 : 0);
      const d = Math.hypot(cx - CX, cy - CY);
      if (d > R + S) continue;

      const rand = rng((c + 100) * 1000 + (r + 100));
      const k = rand();
      let fill;
      let label = '';
      if (k < 0.18) {
        fill = FLAG;
      } else if (k < 0.42) {
        fill = HIDDEN[(c + r) & 1];
      } else {
        fill = REVEALED[(c + r) & 1];
        const n = 1 + Math.floor(rand() * 3);
        if (rand() < 0.7) {
          label = `<text x="${cx.toFixed(1)}" y="${(cy + S * 0.34).toFixed(1)}" font-size="${(S * 1.05).toFixed(0)}" fill="${NUM[n]}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold">${n}</text>`;
        }
      }
      tiles.push(`<polygon points="${hexPoints(cx, cy, S)}" fill="${fill}"/>${label}`);
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}" width="${SIZE}" height="${SIZE}">
  <defs>
    <clipPath id="ball"><circle cx="${CX}" cy="${CY}" r="${R}"/></clipPath>
    <radialGradient id="bg" cx="50%" cy="40%" r="70%">
      <stop offset="0%" stop-color="#f4f4f6"/>
      <stop offset="100%" stop-color="#c9c9d0"/>
    </radialGradient>
    <radialGradient id="shade" cx="38%" cy="32%" r="72%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.35"/>
      <stop offset="45%" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0.55"/>
    </radialGradient>
  </defs>
  <rect width="${SIZE}" height="${SIZE}" rx="104" fill="url(#bg)"/>
  <ellipse cx="${CX}" cy="${CY + R - 6}" rx="${R * 0.82}" ry="26" fill="#000000" opacity="0.16"/>
  <circle cx="${CX}" cy="${CY}" r="${R}" fill="#26262c"/>
  <g clip-path="url(#ball)" stroke="#1b1b20" stroke-width="3" stroke-linejoin="round">
    ${tiles.join('\n    ')}
  </g>
  <circle cx="${CX}" cy="${CY}" r="${R}" fill="url(#shade)" clip-path="url(#ball)"/>
  <circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="#00000033" stroke-width="4"/>
</svg>
`;
}

const svg = buildSvg();
writeFileSync(resolve(dir, 'favicon.svg'), svg);
const buf = Buffer.from(svg);

await sharp(buf).resize(192, 192).png().toFile(resolve(dir, 'icon-192.png'));
await sharp(buf).resize(512, 512).png().toFile(resolve(dir, 'icon-512.png'));

// Maskable: full-bleed dark background with the icon inset into the safe zone.
const inner = await sharp(buf).resize(410, 410).png().toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: '#26262c' } })
  .composite([{ input: inner, gravity: 'center' }])
  .png()
  .toFile(resolve(dir, 'icon-512-maskable.png'));

console.log('icons written to', dir);
