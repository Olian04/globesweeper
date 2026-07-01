// Top HUD (mine counter + timer) and bottom toolbar, plus the win/lose banner.
export interface HudCallbacks {
  onOpenSettings: () => void;
  onOpenThemes: () => void;
  onOpenStats: () => void;
}

export class Hud {
  private mineEl: HTMLElement;
  private timeEl: HTMLElement;
  private banner: HTMLElement;

  constructor(root: HTMLElement, cb: HudCallbacks) {
    const hud = document.createElement('div');
    hud.className = 'hud';
    hud.innerHTML = `
      <div class="chip"><span class="icon">💣</span><span id="mine-count">0</span></div>
      <div class="chip"><span class="icon">⏱️</span><span id="timer">0:00</span></div>
    `;
    root.appendChild(hud);

    this.banner = document.createElement('div');
    this.banner.className = 'banner';
    root.appendChild(this.banner);

    const toolbar = document.createElement('div');
    toolbar.className = 'toolbar';
    const stats = document.createElement('button');
    stats.textContent = '📊';
    stats.title = 'Statistics';
    stats.addEventListener('click', cb.onOpenStats);
    const themes = document.createElement('button');
    themes.textContent = '🎨';
    themes.title = 'Themes';
    themes.addEventListener('click', cb.onOpenThemes);
    const settings = document.createElement('button');
    settings.textContent = '⚙️';
    settings.title = 'Settings';
    settings.addEventListener('click', cb.onOpenSettings);
    toolbar.append(stats, themes, settings);
    root.appendChild(toolbar);

    this.mineEl = hud.querySelector('#mine-count')!;
    this.timeEl = hud.querySelector('#timer')!;
  }

  setMines(n: number): void {
    this.mineEl.textContent = String(n);
  }

  setTime(ms: number): void {
    this.timeEl.textContent = formatTime(ms);
  }

  showBanner(text: string, sub?: string): void {
    this.banner.innerHTML = sub ? `${text}<small>${sub}</small>` : text;
    this.banner.classList.add('show');
  }

  hideBanner(): void {
    this.banner.classList.remove('show');
  }
}

export function formatTime(ms: number): string {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}
