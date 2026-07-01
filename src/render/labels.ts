import * as THREE from 'three';
import type { Palette } from '../theme/palette';

// Builds cached canvas textures for tile glyphs (digits 1-8, flag, question,
// mine) in the current palette. Regenerated whenever the theme changes.
export type Glyph = '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | 'flag' | 'question' | 'mine';

const SIZE = 128;

function makeCanvas(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d')!;
  return { canvas, ctx };
}

function drawGlyph(ctx: CanvasRenderingContext2D, glyph: Glyph, palette: Palette): void {
  ctx.clearRect(0, 0, SIZE, SIZE);
  const cx = SIZE / 2;
  const cy = SIZE / 2;

  if (glyph === 'flag') {
    ctx.fillStyle = '#2b2b30';
    ctx.fillRect(cx - 4, cy - 40, 6, 80); // pole
    ctx.fillStyle = palette.flagIcon;
    ctx.beginPath();
    ctx.moveTo(cx + 2, cy - 40);
    ctx.lineTo(cx + 44, cy - 24);
    ctx.lineTo(cx + 2, cy - 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2b2b30';
    ctx.fillRect(cx - 22, cy + 38, 46, 8); // base
    return;
  }

  if (glyph === 'question') {
    ctx.fillStyle = palette.questionIcon;
    ctx.font = `bold ${SIZE * 0.72}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', cx, cy + 4);
    return;
  }

  if (glyph === 'mine') {
    ctx.fillStyle = palette.mineIcon;
    ctx.beginPath();
    ctx.arc(cx, cy, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.mineIcon;
    ctx.lineWidth = 8;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 20, cy + Math.sin(a) * 20);
      ctx.lineTo(cx + Math.cos(a) * 46, cy + Math.sin(a) * 46);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(cx - 9, cy - 9, 6, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // Digit.
  ctx.fillStyle = palette.numberColors[Number(glyph)] ?? '#000';
  ctx.font = `bold ${SIZE * 0.82}px "Trebuchet MS", Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(glyph, cx, cy + 4);
}

export class GlyphTextures {
  private cache = new Map<Glyph, THREE.CanvasTexture>();

  constructor(private palette: Palette) {}

  get(glyph: Glyph): THREE.CanvasTexture {
    const cached = this.cache.get(glyph);
    if (cached) return cached;
    const { canvas, ctx } = makeCanvas();
    drawGlyph(ctx, glyph, this.palette);
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    this.cache.set(glyph, tex);
    return tex;
  }

  dispose(): void {
    for (const tex of this.cache.values()) tex.dispose();
    this.cache.clear();
  }
}
