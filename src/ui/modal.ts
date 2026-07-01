import type { Shape } from '../geometry/polyhedron';
import {
  MINE_LEVELS,
  SHAPES,
  SIZES,
  type GameConfig,
  type MineLevel,
  type Size,
} from '../game/config';
import type { Generation } from '../game/generator';
import { PALETTES } from '../theme/palette';
import { formatTime } from './hud';
import type { Stats } from '../storage';

export type Tab = 'settings' | 'themes' | 'stats';

export interface ModalCallbacks {
  getConfig: () => GameConfig;
  onGenerate: (config: GameConfig) => void;
  onTheme: (themeId: string) => void;
  getStats: () => Stats;
  onResetStats: () => void;
}

const label = (s: string) => s.toUpperCase();

export class Modal {
  private backdrop: HTMLElement;
  private body: HTMLElement;
  private tabButtons: Record<Tab, HTMLButtonElement>;
  private draft: GameConfig;

  constructor(
    root: HTMLElement,
    private cb: ModalCallbacks,
  ) {
    this.draft = { ...cb.getConfig() };

    this.backdrop = document.createElement('div');
    this.backdrop.className = 'modal-backdrop';
    this.backdrop.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true">
        <div class="tabs">
          <button data-tab="settings">SETTINGS</button>
          <button data-tab="themes">THEMES</button>
          <button data-tab="stats">STATS</button>
          <button class="close" aria-label="Close">✕</button>
        </div>
        <div class="tab-body"></div>
      </div>`;
    root.appendChild(this.backdrop);

    this.body = this.backdrop.querySelector('.tab-body')!;
    this.tabButtons = {
      settings: this.backdrop.querySelector('[data-tab="settings"]')!,
      themes: this.backdrop.querySelector('[data-tab="themes"]')!,
      stats: this.backdrop.querySelector('[data-tab="stats"]')!,
    };

    for (const tab of Object.keys(this.tabButtons) as Tab[]) {
      this.tabButtons[tab].addEventListener('click', () => this.show(tab));
    }
    this.backdrop.querySelector('.close')!.addEventListener('click', () => this.close());
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) this.close();
    });
  }

  open(tab: Tab): void {
    this.draft = { ...this.cb.getConfig() };
    this.show(tab);
    this.backdrop.classList.add('show');
  }

  close(): void {
    this.backdrop.classList.remove('show');
  }

  private show(tab: Tab): void {
    for (const t of Object.keys(this.tabButtons) as Tab[]) {
      this.tabButtons[t].classList.toggle('active', t === tab);
    }
    if (tab === 'settings') this.renderSettings();
    else if (tab === 'themes') this.renderThemes();
    else this.renderStats();
  }

  private optionRow<T extends string>(
    heading: string,
    values: readonly T[],
    current: T,
    onPick: (v: T) => void,
  ): HTMLElement {
    const wrap = document.createElement('div');
    const h = document.createElement('h2');
    h.textContent = heading;
    const row = document.createElement('div');
    row.className = 'option-row';
    const buttons = new Map<T, HTMLButtonElement>();
    for (const v of values) {
      const b = document.createElement('button');
      b.textContent = label(v);
      b.classList.toggle('selected', v === current);
      b.addEventListener('click', () => {
        onPick(v);
        for (const [val, btn] of buttons) btn.classList.toggle('selected', val === v);
      });
      buttons.set(v, b);
      row.appendChild(b);
    }
    wrap.append(h, row);
    return wrap;
  }

  private renderSettings(): void {
    this.body.innerHTML = '';
    this.body.appendChild(
      this.optionRow<Shape>('Shape', SHAPES, this.draft.shape, (v) => (this.draft.shape = v)),
    );
    this.body.appendChild(
      this.optionRow<Size>('Size', SIZES, this.draft.size, (v) => (this.draft.size = v)),
    );
    this.body.appendChild(
      this.optionRow<MineLevel>('Mines', MINE_LEVELS, this.draft.mines, (v) => (this.draft.mines = v)),
    );
    this.body.appendChild(
      this.optionRow<Generation>(
        'Generation',
        ['classic', 'solvable'],
        this.draft.generation,
        (v) => (this.draft.generation = v),
      ),
    );

    const gen = document.createElement('button');
    gen.className = 'generate';
    gen.textContent = 'GENERATE';
    gen.addEventListener('click', () => {
      this.cb.onGenerate({ ...this.draft });
      this.close();
    });
    this.body.appendChild(gen);
  }

  private renderThemes(): void {
    this.body.innerHTML = '';
    const current = this.cb.getConfig().theme;
    for (const p of PALETTES) {
      const card = document.createElement('div');
      card.className = 'theme-card';
      const swatch = document.createElement('div');
      swatch.className = 'swatch';
      const c = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
      swatch.style.background = `linear-gradient(135deg, ${c(p.revealed)} 0 50%, ${c(p.hidden)} 50% 100%)`;
      swatch.style.boxShadow = `inset 0 0 0 6px ${c(p.flag)}`;
      const name = document.createElement('div');
      name.className = 'name';
      name.textContent = p.name;
      const use = document.createElement('button');
      const isCurrent = p.id === current;
      use.textContent = isCurrent ? 'IN USE' : 'USE';
      use.classList.toggle('in-use', isCurrent);
      use.addEventListener('click', () => {
        this.cb.onTheme(p.id);
        this.draft.theme = p.id;
        this.renderThemes();
      });
      card.append(swatch, name, use);
      this.body.appendChild(card);
    }
  }

  private renderStats(): void {
    const s = this.cb.getStats();
    const winPct = s.games ? ((s.wins / s.games) * 100).toFixed(1) : '0.0';
    this.body.innerHTML = `
      <h2>STATISTICS</h2>
      <div class="stats-grid">
        <div>Games</div><div class="val">${s.games}</div>
        <div>Wins</div><div class="val">${s.wins}</div>
        <div>Win %</div><div class="val">${winPct}%</div>
        <div>Best time</div><div class="val">${s.bestTimeMs === null ? '—' : formatTime(s.bestTimeMs)}</div>
        <div>Current streak</div><div class="val">${s.currentStreak}</div>
        <div>Best streak</div><div class="val">${s.bestStreak}</div>
      </div>
      <button class="stats-reset">RESET STATISTICS</button>
      <div class="build-info">
        <div>cache <span class="val">${__BUILD_VERSION__}</span></div>
        <div>built <span class="val">${__BUILD_TIME__}</span></div>
      </div>`;
    this.body.querySelector('.stats-reset')!.addEventListener('click', () => {
      this.cb.onResetStats();
      this.renderStats();
    });
  }
}
