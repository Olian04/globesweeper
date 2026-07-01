import './styles.css';
import { buildBoard } from './geometry/polyhedron';
import { createBoard, remainingMines, type BoardModel } from './game/board';
import { mineCountFor, SIZE_FREQ, type GameConfig } from './game/config';
import { mulberry32 } from './game/generator';
import { holdTile, tapTile } from './game/rules';
import { SceneManager } from './render/scene';
import { SphereMesh } from './render/sphereMesh';
import { Controls } from './render/controls';
import { attachGestures } from './input/gestures';
import { Hud } from './ui/hud';
import { Modal } from './ui/modal';
import { paletteById, type Palette } from './theme/palette';
import {
  EMPTY_STATS,
  loadConfig,
  loadStats,
  recordResult,
  saveConfig,
  saveStats,
  type Stats,
} from './storage';

class App {
  private scene: SceneManager;
  private controls: Controls;
  private hud: Hud;
  private modal: Modal;

  private config: GameConfig = loadConfig();
  private stats: Stats = loadStats();
  private palette: Palette = paletteById(this.config.theme);

  private model!: BoardModel;
  private sphere!: SphereMesh;
  private rand: () => number = Math.random;

  private startTime = 0;
  private timerRunning = false;
  private finished = false;

  constructor(canvas: HTMLCanvasElement) {
    const root = document.getElementById('app')!;
    this.scene = new SceneManager(canvas);
    this.controls = new Controls(this.scene.camera, canvas);

    this.hud = new Hud(root, {
      onOpenSettings: () => this.modal.open('settings'),
      onOpenThemes: () => this.modal.open('themes'),
      onOpenStats: () => this.modal.open('stats'),
    });

    this.modal = new Modal(root, {
      getConfig: () => this.config,
      onGenerate: (cfg) => this.applyConfig(cfg),
      onTheme: (id) => this.applyTheme(id),
      getStats: () => this.stats,
      onResetStats: () => {
        this.stats = { ...EMPTY_STATS };
        saveStats(this.stats);
      },
    });

    attachGestures(canvas, {
      onTap: (x, y) => this.act(x, y, 'tap'),
      onHold: (x, y) => this.act(x, y, 'hold'),
    });

    this.scene.addFrameCallback(() => {
      this.controls.update();
      if (this.timerRunning) this.hud.setTime(performance.now() - this.startTime);
    });

    this.applyBackground();
    this.newGame();
    this.scene.start();
  }

  private applyBackground(): void {
    const app = document.getElementById('app')!;
    app.style.background = `linear-gradient(180deg, ${this.palette.bgTop} 0%, ${this.palette.bgBottom} 100%)`;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', this.palette.bgBottom);
  }

  private buildMesh(): void {
    if (this.sphere) {
      this.scene.scene.remove(this.sphere.group);
      this.sphere.dispose();
    }
    this.sphere = new SphereMesh(this.model.geometry, this.palette);
    this.sphere.updateAll(this.model);
    this.scene.scene.add(this.sphere.group);
  }

  private newGame(): void {
    const geometry = buildBoard(this.config.shape, SIZE_FREQ[this.config.size]);
    const mineCount = mineCountFor(geometry.tiles.length, this.config.mines);
    this.model = createBoard(geometry, mineCount);
    this.rand = mulberry32((Math.random() * 0xffffffff) >>> 0);

    this.timerRunning = false;
    this.finished = false;
    this.startTime = 0;
    this.hud.hideBanner();
    this.hud.setTime(0);
    this.hud.setMines(mineCount);

    this.buildMesh();
  }

  private applyConfig(cfg: GameConfig): void {
    this.config = { ...cfg };
    saveConfig(this.config);
    this.newGame();
  }

  private applyTheme(id: string): void {
    this.config = { ...this.config, theme: id };
    this.palette = paletteById(id);
    saveConfig(this.config);
    this.applyBackground();
    this.buildMesh();
  }

  private act(x: number, y: number, kind: 'tap' | 'hold'): void {
    if (this.finished) return;
    const id = this.controls.pick(x, y, this.sphere);
    if (id === null) return;

    const cfg = { generation: this.config.generation, rand: this.rand };
    const changed = kind === 'tap' ? tapTile(this.model, id, cfg) : holdTile(this.model, id, cfg);
    if (!changed.length) return;

    if (this.model.minesPlaced && !this.timerRunning && !this.finished) {
      this.timerRunning = true;
      this.startTime = performance.now();
    }

    for (const t of changed) this.sphere.updateTile(t, this.model);
    this.hud.setMines(remainingMines(this.model));

    if (this.model.status !== 'playing') this.endGame(this.model.status === 'won');
  }

  private endGame(won: boolean): void {
    this.finished = true;
    this.timerRunning = false;
    const elapsed = this.startTime ? performance.now() - this.startTime : 0;
    this.stats = recordResult(this.stats, won, elapsed);
    saveStats(this.stats);
    this.hud.setTime(elapsed);
    if (won) this.hud.showBanner('🎉 Cleared!', 'Tap ⚙️ to play again');
    else this.hud.showBanner('💥 Boom!', 'Tap ⚙️ to try again');
  }
}

// Bootstrap.
const canvas = document.getElementById('scene') as HTMLCanvasElement;
new App(canvas);
