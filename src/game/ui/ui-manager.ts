import Phaser from 'phaser';
import { SPECIES, TYPE_COLORS, TYPE_LABELS } from '../data/species';
import {
  CURRICULUM_MODULES,
  CURRICULUM_STAGES,
  TOTAL_MODULE_COUNT,
  TOTAL_WORD_COUNT,
  WORDS,
  WORD_MAP
} from '../data/vocabulary';
import { PRONUNCIATION_FILES } from '../data/pronunciations';
import { state, saveNow, healParty } from '../core/game-state';
import { audio } from '../core/audio-manager';
import type { InputAction } from '../core/input-actions';
import type {
  Inventory,
  MoveDefinition,
  PlayerCharacter,
  PokemonInstance,
  QuizQuestion,
  WordEntry
} from '../types';
import { answersMatch, maskSpelling, QUIZ_ICONS, QUIZ_LABELS } from '../core/quiz-engine';

interface WorldControlHandlers {
  onAction: (action: InputAction) => void;
}

interface OverlayEntry {
  id: number;
  kind: 'dialogue' | 'modal' | 'question';
  layer: HTMLElement;
  previousFocus: HTMLElement | null;
  close: (notify?: boolean) => void;
}

interface BattleHandlers {
  onMove: (move: MoveDefinition) => void;
  onCatch: () => void;
  onBag: () => void;
  onRun: () => void;
}

interface BattleView {
  title: string;
  player: PokemonInstance;
  enemy: PokemonInstance;
  mode: string;
  enemyIndex?: number;
  enemyTotal?: number;
  playerIndex?: number;
  playerTotal?: number;
  bookLabel?: string;
  moduleLabel?: string;
  unitTitles?: [string, string][];
}

const speciesOf = (pokemon: PokemonInstance) => SPECIES[pokemon.speciesId];
const hpPercent = (pokemon: PokemonInstance) => Math.max(0, Math.min(100, (pokemon.hp / pokemon.maxHp) * 100));
const hpState = (pokemon: PokemonInstance): 'healthy' | 'low' | 'critical' => {
  const percent = hpPercent(pokemon);
  return percent <= 25 ? 'critical' : percent <= 50 ? 'low' : 'healthy';
};
const xpPercent = (pokemon: PokemonInstance) =>
  Math.max(0, Math.min(100, ((pokemon.xp ?? 0) / Math.max(1, pokemon.xpToNext ?? 1)) * 100));
const masteryStars = (value: number) => {
  const full = Math.round(value);
  return '★'.repeat(Math.max(0, Math.min(5, full))) + '☆'.repeat(Math.max(0, 5 - full));
};
const studyChunksFor = (value: string): string[] => value.trim().split(/[\s-]+/).filter(Boolean);
const studyLetterCount = (value: string): number => [...value].filter((letter) => /[a-z]/i.test(letter)).length;
const speechTextFor = (value: string): string => value.replace(/[_/]+/g, ' ').replace(/\s+/g, ' ').trim();
const isAutoplayBlocked = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && 'name' in error && (error as { name?: string }).name === 'NotAllowedError';
const pronunciationFileFor = (wordId: string | undefined, spokenText: string): string | undefined => {
  if (wordId && PRONUNCIATION_FILES[wordId]) return PRONUNCIATION_FILES[wordId];
  const normalized = spokenText.toLowerCase();
  const match = WORDS.find((entry) => speechTextFor(entry.word).toLowerCase() === normalized);
  return match ? PRONUNCIATION_FILES[match.id] : undefined;
};

const pokemonImage = (speciesId: string, className = 'pokemon-img') =>
  `<img class="${className}" src="${import.meta.env.BASE_URL}sprites/${speciesId}.png" alt="${SPECIES[speciesId]?.name ?? speciesId}" draggable="false" />`;

const trainerImage = (sprite: string, className = 'trainer-img') =>
  `<img class="${className}" src="${import.meta.env.BASE_URL}trainers/${sprite}.png" alt="" draggable="false" />`;

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] ?? char);

type UiIconName =
  | 'dex'
  | 'party'
  | 'bag'
  | 'map'
  | 'settings'
  | 'steps'
  | 'coin'
  | 'badge'
  | 'save'
  | 'talk'
  | 'interact'
  | 'inspect'
  | 'submit'
  | 'speaker'
  | 'music'
  | 'next'
  | 'catch'
  | 'potion'
  | 'run';

const UI_ICON_PATHS: Record<UiIconName, string> = {
  dex: '<path d="M5 4.5A2.5 2.5 0 0 1 7.5 2H20v17H7.5A2.5 2.5 0 0 0 5 21.5V4.5Z"/><path d="M5 19.5A2.5 2.5 0 0 1 7.5 17H20"/><path d="M9 7h7M9 10h5"/>',
  party: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h5.2M15.3 12h5.2"/><circle cx="12" cy="12" r="2.4"/>',
  bag: '<path d="M5.5 8.5h13l-1 11.5h-11l-1-11.5Z"/><path d="M9 8.5V6a3 3 0 0 1 6 0v2.5"/><path d="M9 13h6"/>',
  map: '<path d="m3.5 6 5.5-2 6 2 5.5-2v14l-5.5 2-6-2-5.5 2V6Z"/><path d="M9 4v14M15 6v14"/>',
  settings: '<circle cx="12" cy="12" r="3.1"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>',
  steps: '<path d="M8.5 4c1.8 0 2.8 1.5 2.8 3.3 0 1.8-1 2.7-2.4 2.7S6 9.2 6 7.6C6 5.6 6.9 4 8.5 4Z"/><path d="M5.5 12.5c1.8-.4 3.2.7 3.4 2.6.2 2-.9 3.1-2.5 2.9-1.6-.2-2.4-1.5-2.2-3.2.1-1.1.5-2 1.3-2.3Z"/><path d="M15.5 5.5c1.6 0 2.5 1.6 2.5 3.5s-1 2.9-2.5 2.9-2.4-1-2.4-2.9.9-3.5 2.4-3.5Z"/><path d="M18.5 14c1.6.2 2.4 1.4 2.2 3.1-.2 1.7-1.2 2.6-2.7 2.4-1.5-.2-2.2-1.4-2-3.1.2-1.4.9-2.4 2.5-2.4Z"/>',
  coin: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v10M9.5 9.2c0-1 1.1-1.7 2.5-1.7s2.5.7 2.5 1.7-1 1.5-2.5 1.8-2.5.8-2.5 1.8 1.1 1.7 2.5 1.7 2.5-.7 2.5-1.7"/>',
  badge: '<path d="m12 3 2.5 5 5.5.8-4 3.9.9 5.5L12 15.6 7.1 18.2l.9-5.5-4-3.9 5.5-.8L12 3Z"/>',
  save: '<path d="M5 3h11l3 3v15H5V3Z"/><path d="M8 3v6h8V3M8 21v-7h8v7"/>',
  talk: '<path d="M4 4.5h16v11H9.5L4 19V4.5Z"/><path d="M8 8.5h8M8 11.5h5"/>',
  interact: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/><circle cx="12" cy="12" r="2.5"/>',
  inspect: '<circle cx="10.5" cy="10.5" r="6.2"/><path d="m15.2 15.2 5 5"/>',
  submit: '<path d="M4 12h15M13.5 6.5 19 12l-5.5 5.5"/>',
  speaker: '<path d="M4 9h4l5-4v14l-5-4H4V9Z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
  music: '<path d="M9 18V5l10-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  next: '<path d="m6 9 6 6 6-6"/>',
  catch: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h5.2M15.3 12h5.2"/><circle cx="12" cy="12" r="2.4"/>',
  potion: '<path d="M9 3h6M10 3v5.2l-4 4.2V20h12v-7.6l-4-4.2V3"/><path d="M8 15h8"/>',
  run: '<path d="M14 4h6v16h-6"/><path d="M3 12h10M9.5 8l4 4-4 4"/>'
};

const uiIcon = (name: UiIconName, className = ''): string =>
  `<svg class="ui-icon${className ? ` ${className}` : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${UI_ICON_PATHS[name]}</svg>`;

export class UIManager {
  private game: Phaser.Game | null = null;
  private hud: HTMLElement;
  private worldUi: HTMLElement;
  private battleUi: HTMLElement;
  private dialogueLayer: HTMLElement;
  private modalLayer: HTMLElement;
  private toastLayer: HTMLElement;
  private titleScreen: HTMLElement;
  private questionLayer: HTMLElement;
  private modalClose: (() => void) | null = null;
  private worldInteractMode: 'talk' | 'interact' | 'inspect' | null = null;
  private overlays: OverlayEntry[] = [];
  private overlaySequence = 0;
  private speechToken = 0;
  private speechFailureNotified = false;
  private speechAudio: HTMLAudioElement | null = null;
  private speechRetryCleanup: (() => void) | null = null;

  lastQuestion: QuizQuestion | null = null;

  get isDialogueOpen(): boolean {
    return this.overlays.some((overlay) => overlay.kind === 'dialogue');
  }

  get isModalOpen(): boolean {
    return this.overlays.some((overlay) => overlay.kind === 'modal');
  }

  get isQuestionOpen(): boolean {
    return this.overlays.some((overlay) => overlay.kind === 'question');
  }

  get isAnyOverlayOpen(): boolean {
    return this.overlays.length > 0;
  }

  constructor() {
    this.hud = document.getElementById('hud')!;
    this.worldUi = document.getElementById('world-ui')!;
    this.battleUi = document.getElementById('battle-ui')!;
    this.dialogueLayer = document.getElementById('dialogue-layer')!;
    this.modalLayer = document.getElementById('modal-layer')!;
    this.toastLayer = document.getElementById('toast-layer')!;
    this.titleScreen = document.getElementById('title-screen')!;
    this.questionLayer = document.createElement('div');
    this.questionLayer.id = 'question-layer';
    this.questionLayer.className = 'hidden';
    document.getElementById('game-shell')!.appendChild(this.questionLayer);
  }

  setGame(game: Phaser.Game): void {
    this.game = game;
  }

  getGame(): Phaser.Game | null {
    return this.game;
  }

  private pushOverlay(kind: OverlayEntry['kind'], layer: HTMLElement): OverlayEntry {
    const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (active && active !== document.body && !layer.contains(active)) active.blur();
    const entry: OverlayEntry = {
      id: ++this.overlaySequence,
      kind,
      layer,
      previousFocus: active && active !== document.body ? active : null,
      close: () => this.removeOverlay(entry)
    };
    this.overlays.push(entry);
    layer.classList.remove('hidden');
    this.syncOverlayStack();
    return entry;
  }

  private removeOverlay(entry: OverlayEntry): boolean {
    const index = this.overlays.findIndex((candidate) => candidate.id === entry.id);
    if (index < 0) return false;
    this.cancelSpeech();
    const wasTop = index === this.overlays.length - 1;
    this.overlays.splice(index, 1);
    if (!this.overlays.some((candidate) => candidate.layer === entry.layer)) {
      entry.layer.classList.add('hidden');
      entry.layer.innerHTML = '';
    }
    this.syncOverlayStack();
    if (wasTop) {
      window.requestAnimationFrame(() => {
        const target = entry.previousFocus;
        if (target?.isConnected && target.offsetParent !== null) {
          target.focus({ preventScroll: true });
        }
      });
    }
    return true;
  }

  private isTopOverlay(entry: OverlayEntry): boolean {
    return this.overlays[this.overlays.length - 1]?.id === entry.id;
  }

  private syncOverlayStack(): void {
    this.overlays.forEach((overlay, index) => {
      overlay.layer.style.zIndex = String(50 + index * 10);
    });
  }

  dismissTopModal(): boolean {
    const entry = [...this.overlays].reverse().find((overlay) => overlay.kind === 'modal');
    if (!entry) return false;
    entry.close(false);
    return true;
  }

  showTitle(hasSaveGame: boolean, onNew: (character: PlayerCharacter) => void, onContinue: () => void): void {
    this.titleScreen.classList.remove('hidden');
    this.titleScreen.classList.add('show');
    this.titleScreen.innerHTML = `
      <div class="title-halftone"></div>
      <div class="title-speed title-speed-a"></div>
      <div class="title-speed title-speed-b"></div>
      <div class="title-panel title-panel-a">
        ${pokemonImage('bulbasaur', 'title-mon title-mon-a')}
        <span class="title-callout">词汇藤鞭！</span>
      </div>
      <div class="title-panel title-panel-b">
        ${pokemonImage('charmander', 'title-mon title-mon-b')}
        <span class="title-callout title-callout-b">听音火花！</span>
      </div>
      <div class="title-panel title-panel-c">
        ${pokemonImage('squirtle', 'title-mon title-mon-c')}
        <span class="title-callout title-callout-c">拼写水枪！</span>
      </div>
      <div class="title-panel title-panel-d">
        ${pokemonImage('pikachu', 'title-mon title-mon-d')}
      </div>
      <div class="title-content">
        <div class="title-kicker">关都地区 · 单词大冒险</div>
        <h1 class="game-logo">
          <span class="logo-word">单词</span>
          <span class="logo-pokemon">宝可梦</span>
        </h1>
        <p class="title-sub">用单词出招，收服伙伴，挑战尼比道馆！</p>
        <div class="title-chips">
          <span>外研社 3–6 年级</span>
          <span>8 册 · ${TOTAL_MODULE_COUNT} Module</span>
          <span>${TOTAL_WORD_COUNT} 个课程词</span>
          <span>自动存档</span>
        </div>
        <div class="title-actions">
          ${hasSaveGame ? '<button class="comic-button primary" id="title-continue">继续冒险</button>' : ''}
          <button class="comic-button ${hasSaveGame ? '' : 'primary'}" id="title-new">新的冒险</button>
        </div>
        <p class="title-help">方向键 / WASD 移动 · E / 空格互动 · 每一步都在积累单词力量</p>
      </div>
      <div class="title-footer">Nintendo-inspired private fan project · 自动保存到本机</div>
    `;
    document.getElementById('title-continue')?.addEventListener('click', () => {
      this.hideTitle();
      onContinue();
    });
    document.getElementById('title-new')?.addEventListener('click', () => {
      if (!hasSaveGame) {
        this.showCharacterChoice(onNew);
        return;
      }

      let confirmed = false;
      this.titleScreen.classList.add('hidden');
      this.openModal(`
        <div class="modal-kicker">覆盖存档</div>
        <h2 class="modal-title">开始新的冒险？</h2>
        <p class="modal-subtitle">当前冒险进度会被覆盖，已经收服的宝可梦和单词图鉴也会重置。</p>
        <div class="title-actions">
          <button class="comic-button primary" id="confirm-new-game">覆盖并开始</button>
          <button class="comic-button" id="cancel-new-game">保留进度</button>
        </div>
      `, {
        onClose: () => {
          if (!confirmed) this.titleScreen.classList.remove('hidden');
        }
      });
      document.getElementById('confirm-new-game')?.addEventListener('click', () => {
        confirmed = true;
        this.closeModal();
        this.showCharacterChoice(onNew);
      });
      document.getElementById('cancel-new-game')?.addEventListener('click', () => {
        this.modalClose?.();
      });
    });
  }

  showCharacterChoice(onPick: (character: PlayerCharacter) => void): void {
    const characters: Array<{ id: PlayerCharacter; name: string; title: string; blurb: string; trainer: string }> = [
      { id: 'red', name: '小智', title: '真新镇的热血少年', blurb: '从真新镇出发，和皮卡丘一起成为单词大师。', trainer: 'red' },
      { id: 'misty', name: '小霞', title: '华蓝道馆的水系训练家', blurb: '用水系宝可梦的冷静头脑，记住每一个单词。', trainer: 'misty' },
      { id: 'may', name: '小遥', title: '丰缘地区的冒险者', blurb: '带着满满好奇心，探索关都的单词秘密。', trainer: 'may' },
      { id: 'brendan', name: '小悠', title: '丰缘地区的稳健训练家', blurb: '一步一个脚印，把单词力量练得扎扎实实。', trainer: 'brendan' }
    ];
    this.titleScreen.classList.add('hidden');
    this.openModal(`
      <div class="modal-kicker">选择主人公</div>
      <h2 class="modal-title">你想和谁一起冒险？</h2>
      <p class="modal-subtitle">每位主人公都能体验完整剧情，选择后会自动保存。</p>
      <div class="hero-grid">
        ${characters.map((character) => `
          <article class="hero-card ${character.id}">
            <div class="hero-art">${trainerImage(character.trainer, 'hero-portrait')}</div>
            <div class="hero-copy">
              <h3>${character.name}</h3>
              <span>${character.title}</span>
              <p>${character.blurb}</p>
            </div>
            <button class="comic-button primary pick-hero" data-character="${character.id}">选择${character.name}</button>
          </article>
        `).join('')}
      </div>
    `, { wide: true, onClose: () => this.titleScreen.classList.remove('hidden') });
    this.modalLayer.querySelectorAll<HTMLButtonElement>('.pick-hero').forEach((button) => {
      button.addEventListener('click', () => {
        const character = button.dataset.character as PlayerCharacter;
        this.closeModal();
        this.hideTitle();
        onPick(character);
      });
    });
  }

  hideTitle(): void {
    this.titleScreen.classList.add('hidden');
    this.titleScreen.classList.remove('show');
  }

  showHUD(): void {
    this.hud.classList.remove('hidden');
  }

  hideHUD(): void {
    this.hud.classList.add('hidden');
  }

  updateHUD(mapName: string, mapSubtitle: string): void {
    const learned = Object.values(state.wordProgress).filter((progress) => progress.mastery > 0).length;
    this.hud.classList.remove('hidden');
    this.hud.innerHTML = `
      <div class="hud-location">
        <span class="hud-map">${escapeHtml(mapName)}</span>
        <span class="hud-sub">${escapeHtml(mapSubtitle)}</span>
      </div>
      <div class="hud-stats">
        <span title="探索步数" aria-label="探索步数">${uiIcon('steps')}<b>${state.totalSteps}</b></span>
        <span title="金币" aria-label="金币">${uiIcon('coin')}<b>${state.coins}</b></span>
        <span title="单词掌握" aria-label="单词掌握">${uiIcon('dex')}<b>${learned}/${WORDS.length}</b></span>
        <span title="徽章" aria-label="徽章">${uiIcon('badge')}<b>${state.badges.length}</b></span>
        <span class="hud-save" title="每次移动、答题和战斗都会自动保存" aria-label="自动保存">${uiIcon('save')}<b>✓</b></span>
      </div>
      <div class="hud-menu">
        <button class="hud-button" data-menu="dex" title="单词图鉴" aria-label="单词图鉴">${uiIcon('dex')}</button>
        <button class="hud-button" data-menu="party" title="队伍" aria-label="队伍">${uiIcon('party')}</button>
        <button class="hud-button" data-menu="bag" title="背包" aria-label="背包">${uiIcon('bag')}</button>
        <button class="hud-button" data-menu="map" title="冒险地图" aria-label="冒险地图">${uiIcon('map')}</button>
        <button class="hud-button" data-menu="settings" title="设置" aria-label="设置">${uiIcon('settings')}</button>
      </div>
    `;
  }

  bindHUD(handlers: WorldControlHandlers): void {
    this.hud.querySelectorAll<HTMLButtonElement>('[data-menu]').forEach((button) => {
      button.addEventListener('click', () => {
        const action = button.dataset.menu as InputAction | undefined;
        if (action) handlers.onAction(action);
      });
    });
  }

  showWorldControls(handlers: WorldControlHandlers): void {
    this.worldUi.classList.remove('hidden');
    this.worldUi.innerHTML = `
      <div class="dpad" aria-label="移动方向">
        <button class="dpad-button up" data-dir="up" aria-label="向上">▲</button>
        <button class="dpad-button left" data-dir="left" aria-label="向左">◀</button>
        <button class="dpad-button center" aria-label="互动">${uiIcon('talk')}<small>E</small></button>
        <button class="dpad-button right" data-dir="right" aria-label="向右">▶</button>
        <button class="dpad-button down" data-dir="down" aria-label="向下">▼</button>
      </div>
      <div class="world-hint">方向键 / WASD 移动 · E / 空格互动 · Tab 图鉴 · P 队伍 · B 背包 · M 地图</div>
      <button class="interact-button" id="interact-button" data-mode="inspect" aria-label="调查" title="调查">
        <span class="interact-icon">${uiIcon('inspect')}</span>
        <small>E</small>
      </button>
    `;
    this.worldInteractMode = 'inspect';
    this.worldUi.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach((button) => {
      const dir = button.dataset.dir!;
      const step = () => {
        handlers.onAction(`move_${dir}` as InputAction);
      };
      button.addEventListener('click', step);
      button.addEventListener('touchstart', (event) => {
        event.preventDefault();
        step();
      }, { passive: false });
    });
    this.worldUi.querySelector('.dpad-button.center')?.addEventListener('click', () => handlers.onAction('interact'));
    document.getElementById('interact-button')?.addEventListener('click', () => handlers.onAction('interact'));
  }

  hideWorldControls(): void {
    this.worldUi.classList.add('hidden');
  }

  setWorldInteractMode(mode: 'talk' | 'interact' | 'inspect'): void {
    if (this.worldInteractMode === mode) return;
    const button = document.querySelector<HTMLButtonElement>('#interact-button');
    const icon = button?.querySelector<HTMLElement>('.interact-icon');
    if (!button || !icon) return;
    const meta = {
      talk: { label: '对话', icon: 'talk' },
      interact: { label: '互动', icon: 'interact' },
      inspect: { label: '调查', icon: 'inspect' }
    } as const;
    button.dataset.mode = mode;
    button.setAttribute('aria-label', meta[mode].label);
    button.title = meta[mode].label;
    icon.innerHTML = uiIcon(meta[mode].icon);
    this.worldInteractMode = mode;
  }

  showDialogue(pages: string[], speaker?: string): Promise<void> {
    if (pages.length === 0) return Promise.resolve();
    const entry = this.pushOverlay('dialogue', this.dialogueLayer);
    let pageIndex = 0;
    let typingTimer: number | null = null;
    let text = '';
    let shown = 0;
    let ready = false;

    this.dialogueLayer.innerHTML = `
      <div class="dialogue-backdrop"></div>
      <div class="dialogue-box" role="dialog" aria-live="polite">
        <div class="dialogue-speaker">${escapeHtml(pages[0].split('：')[0] || speaker || '旁白')}</div>
        <div class="dialogue-text"></div>
        <button class="dialogue-next" type="button" aria-label="继续对话" title="继续对话">${uiIcon('next')}</button>
        <div class="dialogue-dots">${pages.map((_, index) => `<i class="${index === 0 ? 'active' : ''}"></i>`).join('')}</div>
      </div>
    `;
    const textEl = this.dialogueLayer.querySelector<HTMLElement>('.dialogue-text')!;
    const speakerEl = this.dialogueLayer.querySelector<HTMLElement>('.dialogue-speaker')!;
    const nextButton = this.dialogueLayer.querySelector<HTMLButtonElement>('.dialogue-next')!;
    const dots = [...this.dialogueLayer.querySelectorAll<HTMLElement>('.dialogue-dots i')];

    const renderPage = (): void => {
      const raw = pages[pageIndex] ?? '';
      const colonIndex = raw.indexOf('：');
      speakerEl.textContent = colonIndex > 0 ? raw.slice(0, colonIndex) : speaker || '旁白';
      text = colonIndex > 0 ? raw.slice(colonIndex + 1).trim() : raw;
      textEl.textContent = '';
      audio.playSfx('dialogue');
      shown = 0;
      ready = false;
      if (typingTimer !== null) window.clearInterval(typingTimer);
      typingTimer = window.setInterval(() => {
        shown += 1;
        textEl.textContent = text.slice(0, shown);
        if (shown >= text.length) {
          window.clearInterval(typingTimer!);
          typingTimer = null;
          ready = true;
        }
      }, 24);
      dots.forEach((dot, index) => dot.classList.toggle('active', index === pageIndex));
      const isLastPage = pageIndex === pages.length - 1;
      nextButton.innerHTML = uiIcon('next');
      nextButton.setAttribute('aria-label', isLastPage ? '完成对话' : '继续对话');
      nextButton.title = isLastPage ? '完成对话' : '继续对话';
    };

    return new Promise<void>((resolve) => {
      let finished = false;
      const finish = (): void => {
        if (finished) return;
        finished = true;
        if (typingTimer !== null) window.clearInterval(typingTimer);
        document.removeEventListener('keydown', keyHandler);
        this.dialogueLayer.removeEventListener('click', advance);
        this.removeOverlay(entry);
        resolve();
      };
      const advance = (): void => {
        if (!this.isTopOverlay(entry)) return;
        if (!ready) {
          if (typingTimer !== null) window.clearInterval(typingTimer);
          typingTimer = null;
          textEl.textContent = text;
          ready = true;
          return;
        }
        if (pageIndex >= pages.length - 1) {
          finish();
          return;
        }
        pageIndex += 1;
        renderPage();
      };
      const keyHandler = (event: KeyboardEvent): void => {
        if (!this.isTopOverlay(entry)) return;
        if (event.key === ' ' || event.key === 'Enter' || event.key.toLowerCase() === 'e') {
          event.preventDefault();
          event.stopPropagation();
          advance();
        }
      };
      entry.close = finish;
      document.addEventListener('keydown', keyHandler);
      this.dialogueLayer.addEventListener('click', advance);
      nextButton.addEventListener('click', (event) => {
        event.stopPropagation();
        advance();
      });
      renderPage();
    });
  }

  closeDialogue(): void {
    const entry = [...this.overlays].reverse().find((overlay) => overlay.kind === 'dialogue');
    entry?.close(false);
  }

  openModal(content: string, options: { wide?: boolean; onClose?: () => void; closeLabel?: string } = {}): void {
    this.closeModal();
    const entry = this.pushOverlay('modal', this.modalLayer);
    this.modalLayer.innerHTML = `
      <div class="modal-backdrop"></div>
      <section class="comic-modal ${options.wide ? 'wide' : ''}" role="dialog" aria-modal="true">
        <button class="modal-close" type="button" aria-label="关闭">×</button>
        <div class="modal-content">${content}</div>
      </section>
    `;
    let closing = false;
    const close = (notify = true): void => {
      if (closing) return;
      closing = true;
      if (!this.removeOverlay(entry)) return;
      if (notify) audio.playSfx('cancel');
      if (this.modalClose === notifyClose) this.modalClose = null;
      if (notify) options.onClose?.();
    };
    const notifyClose = (): void => close(true);
    entry.close = close;
    this.modalClose = notifyClose;
    audio.playSfx('uiClick');
    this.modalLayer.querySelector('.modal-close')?.addEventListener('click', notifyClose);
    this.modalLayer.querySelector('.modal-backdrop')?.addEventListener('click', notifyClose);
    window.requestAnimationFrame(() => {
      const target = this.modalLayer.querySelector<HTMLElement>(
        '.modal-content input:not([disabled]), .modal-content select:not([disabled]), .modal-content textarea:not([disabled]), .modal-content button.primary:not([disabled]), .modal-content button:not([disabled])'
      );
      target?.focus({ preventScroll: true });
    });
  }

  closeModal(): void {
    const modals = this.overlays.filter((overlay) => overlay.kind === 'modal');
    for (const modal of modals) modal.close(false);
    this.modalClose = null;
  }

  showStarterChoice(onPick: (speciesId: string) => void): void {
    const cards = (['bulbasaur', 'charmander', 'squirtle'] as const)
      .map((id) => {
        const species = SPECIES[id];
        return `
          <article class="starter-card ${id}">
            <div class="starter-art">${pokemonImage(id)}</div>
            <div class="starter-head">
              <span class="type-pill" style="--type-color:${TYPE_COLORS[species.type]}">${TYPE_LABELS[species.type]}</span>
              <h3>${species.name}</h3>
              <p>${species.description}</p>
            </div>
            <div class="starter-moves">
              ${species.moves.map((move) => `<span>${QUIZ_ICONS[move.quiz]} ${move.name}</span>`).join('')}
            </div>
            <button class="comic-button pick-starter" data-species="${id}">选它！</button>
          </article>
        `;
      })
      .join('');
    this.openModal(`
      <div class="modal-kicker">大木博士的研究所</div>
      <h2 class="modal-title">选择你的单词伙伴</h2>
      <p class="modal-subtitle">三只宝可梦都拥有四种“单词招式”。正确填写单词，招式才会命中。</p>
      <div class="starter-grid">${cards}</div>
    `, { wide: true });
    this.modalLayer.querySelectorAll<HTMLButtonElement>('.pick-starter').forEach((button) => {
      button.addEventListener('click', () => {
        const speciesId = button.dataset.species!;
        this.closeModal();
        onPick(speciesId);
      });
    });
  }

  showDex(): void {
    const learned = Object.values(state.wordProgress).filter((progress) => progress.mastery > 0).length;
    const bookKeys = [...new Set(CURRICULUM_MODULES.map((module) => `${module.grade}${module.term}`))];
    const sections = bookKeys
      .map((bookKey) => {
        const modules = CURRICULUM_MODULES.filter((module) => `${module.grade}${module.term}` === bookKey);
        const bookLabel = modules[0]?.bookLabel ?? '课程';
        const bookWords = modules.flatMap((module) => module.wordIds);
        const bookLearned = bookWords.filter((id) => (state.wordProgress[id]?.mastery ?? 0) > 0).length;
        return `
          <section class="dex-book">
            <div class="dex-book-head">
              <h3>${escapeHtml(bookLabel)}</h3>
              <span>${bookLearned}/${bookWords.length}</span>
            </div>
            ${modules.map((module) => {
              const words = module.wordIds.map((id) => WORD_MAP[id]).filter(Boolean);
              const moduleLearned = words.filter((word) => (state.wordProgress[word.id]?.mastery ?? 0) > 0).length;
              return `
                <section class="dex-section">
                  <div class="dex-section-head">
                    <div>
                      <h3>${escapeHtml(module.bookLabel)} · Module ${module.module}</h3>
                      <p class="dex-units">Unit 1：${escapeHtml(module.unitTitles[0])} · Unit 2：${escapeHtml(module.unitTitles[1])}</p>
                    </div>
                    <span>${moduleLearned}/${words.length}</span>
                  </div>
                  <div class="dex-grid">
                    ${words.map((word) => {
                      const progress = state.wordProgress[word.id];
                      return `
                        <button class="dex-card ${progress?.mastery ? 'learned' : ''}" data-word="${word.id}" aria-label="播放 ${escapeHtml(word.word)} 的发音" title="播放 ${escapeHtml(word.word)} 的发音">
                          <span class="dex-speak">${uiIcon('speaker')}</span>
                          <span class="dex-word">${escapeHtml(word.word)}</span>
                          ${word.phonetic ? `<span class="dex-phonetic">${escapeHtml(word.phonetic)}</span>` : ''}
                          <span class="dex-meaning">${escapeHtml(word.meaning)}</span>
                          <span class="dex-stars">${masteryStars(progress?.mastery ?? 0)}</span>
                          <span class="dex-stats">✓${progress?.correct ?? 0} ×${progress?.wrong ?? 0}</span>
                        </button>
                      `;
                    }).join('')}
                  </div>
                </section>
              `;
            }).join('')}
          </section>
        `;
      })
      .join('');
    this.openModal(`
      <div class="modal-kicker">单词图鉴 · ${learned}/${TOTAL_WORD_COUNT} 已点亮</div>
      <h2 class="modal-title">关都单词图鉴</h2>
      <p class="modal-subtitle">按年级、学期和 Module 整理，共 8 册 ${TOTAL_MODULE_COUNT} 个 Module。点击单词可以听发音，答错会被记入重点复习。</p>
      <div class="dex-progress"><i style="width:${(learned / TOTAL_WORD_COUNT) * 100}%"></i></div>
      <div class="dex-body">${sections}</div>
    `, { wide: true });
    this.modalLayer.querySelectorAll<HTMLButtonElement>('.dex-card').forEach((button) => {
      button.addEventListener('click', () => {
        const word = WORD_MAP[button.dataset.word!];
        if (word) {
          this.speakEnglish(word.word, word.id);
          button.classList.add('speaking');
          window.setTimeout(() => button.classList.remove('speaking'), 500);
        }
      });
    });
  }

  showParty(): void {
    const party = state.party.length > 0 ? state.party : state.pc;
    const cards = party.map((pokemon) => {
      const species = speciesOf(pokemon);
      return `
        <article class="party-card">
          ${pokemonImage(pokemon.speciesId, 'party-art')}
          <div class="party-info">
            <div class="party-name"><b>${species.name}</b><span>Lv.${pokemon.level}</span></div>
            <div class="type-pill" style="--type-color:${TYPE_COLORS[species.type]}">${TYPE_LABELS[species.type]}</div>
            <div class="mini-hp"><i style="width:${hpPercent(pokemon)}%"></i></div>
            <div class="party-hp">HP ${pokemon.hp}/${pokemon.maxHp}</div>
            <div class="mini-xp"><i style="width:${xpPercent(pokemon)}%"></i></div>
            <div class="party-xp">EXP ${pokemon.xp}/${pokemon.xpToNext}</div>
            <div class="party-moves">${pokemon.moves.map((move) => `<span>${QUIZ_ICONS[move.quiz]} ${move.name}</span>`).join('')}</div>
          </div>
        </article>
      `;
    }).join('');
    this.openModal(`
      <div class="modal-kicker">队伍 · ${state.party.length}/6</div>
      <h2 class="modal-title">我的宝可梦</h2>
      <p class="modal-subtitle">每只宝可梦有四种单词招式。答对题目，才能打出伤害。</p>
      <div class="party-grid">${cards || '<p class="empty-note">还没有宝可梦。先去研究所选择伙伴吧。</p>'}</div>
    `, { wide: true });
  }

  showBag(): void {
    const inventory = state.inventory;
    this.openModal(`
      <div class="modal-kicker">背包</div>
      <h2 class="modal-title">冒险道具</h2>
      <div class="bag-grid">
        <article class="bag-card"><span class="bag-icon pokeball-icon">●</span><h3>精灵球</h3><p>收服野生宝可梦时使用。收服前要连续回答单词题。</p><b>${inventory.pokeballs} 个</b></article>
        <article class="bag-card"><span class="bag-icon potion-icon">+</span><h3>伤药</h3><p>战斗中恢复 25 点 HP。</p><b>${inventory.potions} 瓶</b></article>
        <article class="bag-card"><span class="bag-icon coin-icon">币</span><h3>金币</h3><p>在友好商店购买道具。</p><b>${state.coins} 枚</b></article>
      </div>
    `);
  }

  showMap(): void {
    const forestComplete = [
      'forestBugDefeated',
      'forestScoutDefeated',
      'forestRangerDefeated',
      'forestRocketDefeated'
    ].every((flag) => Boolean(state.flags[flag]));
    const stages = [
      { id: 'pallet', label: '真新镇', done: state.flags.hasStarter },
      { id: 'route1', label: '1 号道路', done: state.flags.rivalDefeated },
      { id: 'viridian', label: '常磐市', done: state.flags.rocketViridianDefeated },
      { id: 'route2', label: '2 号道路', done: state.flags.route2GuardDefeated },
      { id: 'forest', label: '常磐森林', done: forestComplete },
      { id: 'cave', label: '月见山洞窟', done: state.flags.caveTabletRead },
      { id: 'pewter', label: '尼比市', done: forestComplete },
      { id: 'gym', label: '尼比道馆', done: state.badges.includes('灰色徽章') }
    ];
    const planned = CURRICULUM_STAGES.filter((chapter) => chapter.status === 'planned');
    this.openModal(`
      <div class="modal-kicker">冒险进度</div>
      <h2 class="modal-title">关都地图</h2>
      <h3 class="map-section-title">当前可玩 · 第一章 · 尼比篇</h3>
      <div class="route-map">
        ${stages.map((stage, index) => `
          <div class="route-node ${stage.done ? 'done' : ''}">
            <span class="route-dot">${stage.done ? '✓' : index + 1}</span>
            <b>${stage.label}</b>
          </div>
          ${index < stages.length - 1 ? '<span class="route-line"></span>' : ''}
        `).join('')}
      </div>
      <h3 class="map-section-title">后续课程规划</h3>
      <div class="chapter-plan">
        ${planned.map((chapter) => `
          <article class="chapter-card planned">
            <div class="chapter-card-head">
              <div>
                <b>${escapeHtml(chapter.title)}</b>
                <span>${escapeHtml(chapter.bookLabel)}</span>
              </div>
              <em>待制作</em>
            </div>
            <p>${chapter.locations.map((location) => escapeHtml(location)).join(' · ')}</p>
            <small>${escapeHtml(chapter.note)}</small>
          </article>
        `).join('')}
      </div>
      <div class="map-tip">第一章主线：击败小茂与沿路训练家，调查月见山石板，再战胜三名道馆学徒和小刚。课程已覆盖 8 册、${TOTAL_MODULE_COUNT} 个 Module、${TOTAL_WORD_COUNT} 个词条；答错不会卡关，宝可梦倒下后会回到最近的中心。</div>
    `);
  }

  showSettings(): void {
    const reduced = state.settings.reducedEffects === true;
    const musicEnabled = state.settings.musicEnabled !== false;
    const musicVolume = Math.round(state.settings.musicVolume * 100);
    const sfxEnabled = state.settings.sfxEnabled !== false;
    const sfxVolume = Math.round(state.settings.sfxVolume * 100);
    this.openModal(`
      <div class="modal-kicker">冒险设置</div>
      <h2 class="modal-title">画面、声音与体验</h2>
      <p class="modal-subtitle">设置会立即保存，对之后的战斗和野外遭遇生效。</p>
      <div class="settings-list">
        <label class="settings-row" for="setting-reduced-effects">
          <input id="setting-reduced-effects" type="checkbox" ${reduced ? 'checked' : ''} />
          <span class="settings-copy">
            <b>减少闪光与镜头震动</b>
            <small>关闭战斗闪光和震屏，保留场景切换需要的淡入淡出。</small>
          </span>
        </label>
        <div class="settings-row settings-music-row">
          <span class="settings-badge">${uiIcon('music')}</span>
          <span class="settings-copy">
            <b>背景音乐</b>
            <small>原创多层合成配乐，会随标题、地图和战斗自动切换。</small>
          </span>
          <label class="settings-switch" for="setting-music-enabled" aria-label="开启或关闭背景音乐">
            <input id="setting-music-enabled" type="checkbox" ${musicEnabled ? 'checked' : ''} />
            <span class="settings-switch-track" aria-hidden="true"></span>
          </label>
        </div>
        <label class="settings-row settings-volume-row" for="setting-music-volume">
          <span class="settings-badge">${uiIcon('speaker')}</span>
          <span class="settings-copy">
            <b>音乐音量</b>
            <small>单词朗读时音乐会自动降低，避免盖住发音。</small>
          </span>
          <input id="setting-music-volume" type="range" min="0" max="100" step="5" value="${musicVolume}" ${musicEnabled ? '' : 'disabled'} />
          <output id="setting-music-volume-value" for="setting-music-volume">${musicVolume}%</output>
        </label>
        <div class="settings-row settings-sfx-row">
          <span class="settings-badge">${uiIcon('speaker')}</span>
          <span class="settings-copy">
            <b>游戏音效</b>
            <small>脚步、草丛、答题、战斗、收服与升级提示音。</small>
          </span>
          <label class="settings-switch" for="setting-sfx-enabled" aria-label="开启或关闭游戏音效">
            <input id="setting-sfx-enabled" type="checkbox" ${sfxEnabled ? 'checked' : ''} />
            <span class="settings-switch-track" aria-hidden="true"></span>
          </label>
        </div>
        <label class="settings-row settings-volume-row settings-sfx-volume-row" for="setting-sfx-volume">
          <span class="settings-badge">${uiIcon('speaker')}</span>
          <span class="settings-copy">
            <b>音效音量</b>
            <small>与背景音乐独立保存；播放单词发音时音效不会被压低。</small>
          </span>
          <input id="setting-sfx-volume" type="range" min="0" max="100" step="5" value="${sfxVolume}" ${sfxEnabled ? '' : 'disabled'} />
          <output id="setting-sfx-volume-value" for="setting-sfx-volume">${sfxVolume}%</output>
        </label>
      </div>
      <button class="comic-button primary" id="settings-close" type="button">返回冒险</button>
    `);
    const toggle = document.getElementById('setting-reduced-effects') as HTMLInputElement | null;
    toggle?.addEventListener('change', () => {
      state.settings.reducedEffects = toggle.checked;
      this.battleUi.dataset.reducedEffects = toggle.checked ? 'true' : 'false';
      saveNow();
      this.showToast(toggle.checked ? '已减少闪光与镜头震动' : '已恢复完整战斗特效', 'good');
    });
    const musicToggle = document.getElementById('setting-music-enabled') as HTMLInputElement | null;
    const volumeInput = document.getElementById('setting-music-volume') as HTMLInputElement | null;
    const volumeOutput = document.getElementById('setting-music-volume-value') as HTMLOutputElement | null;
    const volumeRow = volumeInput?.closest('.settings-volume-row') as HTMLElement | null;
    const updateVolumeLabel = (): void => {
      if (volumeOutput && volumeInput) volumeOutput.textContent = `${volumeInput.value}%`;
    };
    musicToggle?.addEventListener('change', () => {
      void audio.unlock();
      state.settings.musicEnabled = musicToggle.checked;
      audio.setEnabled(musicToggle.checked);
      if (volumeInput) volumeInput.disabled = !musicToggle.checked;
      volumeRow?.classList.toggle('is-muted', !musicToggle.checked);
      saveNow();
      this.showToast(musicToggle.checked ? '背景音乐已开启' : '背景音乐已关闭', 'good');
    });
    volumeInput?.addEventListener('input', () => {
      state.settings.musicVolume = Number(volumeInput.value) / 100;
      audio.setVolume(state.settings.musicVolume);
      updateVolumeLabel();
    });
    volumeInput?.addEventListener('change', () => {
      updateVolumeLabel();
      saveNow();
    });
    volumeRow?.classList.toggle('is-muted', !musicEnabled);

    const sfxToggle = document.getElementById('setting-sfx-enabled') as HTMLInputElement | null;
    const sfxVolumeInput = document.getElementById('setting-sfx-volume') as HTMLInputElement | null;
    const sfxVolumeOutput = document.getElementById('setting-sfx-volume-value') as HTMLOutputElement | null;
    const sfxVolumeRow = sfxVolumeInput?.closest('.settings-volume-row') as HTMLElement | null;
    const updateSfxVolumeLabel = (): void => {
      if (sfxVolumeOutput && sfxVolumeInput) sfxVolumeOutput.textContent = `${sfxVolumeInput.value}%`;
    };
    sfxToggle?.addEventListener('change', () => {
      void audio.unlock();
      state.settings.sfxEnabled = sfxToggle.checked;
      audio.setSfxEnabled(sfxToggle.checked);
      if (sfxVolumeInput) sfxVolumeInput.disabled = !sfxToggle.checked;
      sfxVolumeRow?.classList.toggle('is-muted', !sfxToggle.checked);
      saveNow();
      if (sfxToggle.checked) audio.playSfx('confirm');
      this.showToast(sfxToggle.checked ? '游戏音效已开启' : '游戏音效已关闭', 'good');
    });
    sfxVolumeInput?.addEventListener('input', () => {
      state.settings.sfxVolume = Number(sfxVolumeInput.value) / 100;
      audio.setSfxVolume(state.settings.sfxVolume);
      updateSfxVolumeLabel();
    });
    sfxVolumeInput?.addEventListener('change', () => {
      updateSfxVolumeLabel();
      audio.playSfx('uiClick');
      saveNow();
    });
    sfxVolumeRow?.classList.toggle('is-muted', !sfxEnabled);

    document.getElementById('settings-close')?.addEventListener('click', () => this.modalClose?.());
  }

  showShop(onBuy: (kind: 'pokeball' | 'potion') => void): void {
    this.openModal(`
      <div class="modal-kicker">友好商店</div>
      <h2 class="modal-title">补给与准备</h2>
      <div class="shop-grid">
        <article class="shop-card">
          <span class="bag-icon pokeball-icon">●</span>
          <h3>精灵球</h3><p>收服野生宝可梦。</p><b>100 金币</b>
          <button class="comic-button buy-item" data-kind="pokeball">购买</button>
        </article>
        <article class="shop-card">
          <span class="bag-icon potion-icon">+</span>
          <h3>伤药</h3><p>恢复 25 点 HP。</p><b>40 金币</b>
          <button class="comic-button buy-item" data-kind="potion">购买</button>
        </article>
      </div>
      <p class="shop-coins">当前金币：${state.coins}</p>
    `);
    this.modalLayer.querySelectorAll<HTMLButtonElement>('.buy-item').forEach((button) => {
      button.addEventListener('click', () => {
        onBuy(button.dataset.kind as 'pokeball' | 'potion');
      });
    });
  }

  showNurse(onHeal: () => void): void {
    this.openModal(`
      <div class="modal-kicker">宝可梦中心</div>
      <h2 class="modal-title">休息一下</h2>
      <p class="modal-subtitle">乔伊小姐会免费治疗全部宝可梦，并恢复它们的单词斗志。</p>
      <div class="nurse-panel">
        <div class="nurse-heart">♥</div>
        <div><b>全部队伍成员</b><p>HP 将恢复至最大值</p></div>
      </div>
      <button class="comic-button primary" id="heal-confirm">请治疗我的宝可梦</button>
    `);
    document.getElementById('heal-confirm')?.addEventListener('click', () => {
      healParty();
      audio.playSfx('heal');
      this.closeModal();
      onHeal();
    });
  }

  showEnding(onContinue: () => void): void {
    let handled = false;
    const finish = (): void => {
      if (handled) return;
      handled = true;
      if (state.flags.endingPending) {
        delete state.flags.endingPending;
        saveNow();
      }
      onContinue();
    };
    this.openModal(`
      <div class="ending-burst"></div>
      <div class="modal-kicker">第一章完成</div>
      <h2 class="ending-title">灰色徽章 GET!</h2>
      <div class="badge-art">⬟</div>
      <p class="ending-copy">你闯过森林训练家的考验，读懂了月见山石板，并在三位学徒之后击败小刚。单词和宝可梦都成为了真正的力量。</p>
      <p class="ending-copy small">火箭队的阴谋还没有结束。月见山洞窟深处，似乎还有新的单词石板……</p>
      <button class="comic-button primary" id="ending-continue">继续探索</button>
    `, { wide: true, onClose: finish });
    document.getElementById('ending-continue')?.addEventListener('click', () => {
      this.modalClose?.();
    });
  }

  showBattle(view: BattleView): void {
    this.hideHUD();
    this.hideWorldControls();
    this.battleUi.classList.remove('hidden');
    this.battleUi.dataset.battleMode = view.mode;
    this.battleUi.dataset.reducedEffects = state.settings.reducedEffects === true ? 'true' : 'false';
    const rule = view.mode === 'wild'
      ? '野外交战 · 野生宝可梦不能对战，只能投出精灵球收服'
      : view.mode === 'gym'
        ? '道馆战 · 使用你的队伍，击败馆主全部宝可梦'
        : view.mode === 'rocket'
          ? '火箭队战 · 使用你的队伍，击退对手'
          : '训练家对战 · 使用你的队伍，击败对方全部宝可梦';
    const units = (view.unitTitles ?? [])
      .map(([first, second]) => `${first} / ${second}`)
      .join(' · ');
    const sourceLine = [view.bookLabel, view.moduleLabel].filter(Boolean).join(' · ');
    const sourceBlock = sourceLine || units
      ? `<div class="battle-source">
          ${sourceLine ? `<span class="battle-source-book">${escapeHtml(sourceLine)}</span>` : ''}
          ${units ? `<span class="battle-source-units">${escapeHtml(units)}</span>` : ''}
        </div>`
      : '';
    this.battleUi.innerHTML = `
      <div class="battle-speedlines"></div>
      <div class="battle-banner" id="battle-banner">
        <span class="battle-banner-kicker">${escapeHtml(view.title)}</span>
        <b>${view.mode === 'wild' ? '精灵球收服！' : '队伍对战！'}</b>
      </div>
      ${sourceBlock}
      <div class="battle-cards">
        <div class="battle-card enemy-card" id="enemy-card"></div>
        <div class="battle-card player-card" id="player-card"></div>
      </div>
      <div class="battle-command" id="battle-command">
        <div class="battle-rule" id="battle-rule">${escapeHtml(rule)}</div>
        <div class="battle-message" id="battle-message">选择招式，正确填写单词才能命中。</div>
        <div class="move-grid" id="move-grid"></div>
        <div class="battle-actions" id="battle-actions"></div>
      </div>
    `;
    this.updateBattleCards(
      view.player,
      view.enemy,
      view.enemyIndex,
      view.enemyTotal,
      view.playerIndex,
      view.playerTotal
    );
    this.showBattleBanner(view.title, view.mode === 'wild' ? '精灵球收服！' : '队伍对战！');
  }

  updateBattleCards(
    player: PokemonInstance,
    enemy: PokemonInstance,
    enemyIndex = 0,
    enemyTotal = 1,
    playerIndex = 0,
    playerTotal = 1
  ): void {
    const playerSpecies = speciesOf(player);
    const enemySpecies = speciesOf(enemy);
    const playerState = hpState(player);
    const enemyState = hpState(enemy);
    const enemyCard = document.getElementById('enemy-card');
    const playerCard = document.getElementById('player-card');
    if (enemyCard) {
      enemyCard.innerHTML = `
        <div class="battle-name-row">
          <span class="battle-name">${enemySpecies.name}</span>
          <span class="battle-level">Lv.${enemy.level}</span>
          ${enemyTotal > 1 ? `<span class="battle-count">${enemyIndex + 1}/${enemyTotal}</span>` : ''}
        </div>
        <div class="battle-type-row">
          <span class="type-pill" style="--type-color:${TYPE_COLORS[enemySpecies.type]}">${TYPE_LABELS[enemySpecies.type]}</span>
          <span class="battle-hp-text hp-${enemyState}" id="enemy-hp-text">${enemy.hp}/${enemy.maxHp}</span>
        </div>
        <div class="hp-track hp-${enemyState}"><i id="enemy-hp" style="width:${hpPercent(enemy)}%"></i></div>
      `;
    }
    if (playerCard) {
      playerCard.innerHTML = `
        <div class="battle-name-row">
          <span class="battle-name">${playerSpecies.name}</span>
          <span class="battle-level">Lv.${player.level}</span>
          ${playerTotal > 1 ? `<span class="battle-count">${playerIndex + 1}/${playerTotal}</span>` : ''}
        </div>
        <div class="battle-type-row">
          <span class="type-pill" style="--type-color:${TYPE_COLORS[playerSpecies.type]}">${TYPE_LABELS[playerSpecies.type]}</span>
          <span class="battle-hp-text hp-${playerState}" id="player-hp-text">${player.hp}/${player.maxHp}</span>
        </div>
        <div class="hp-track hp-${playerState}"><i id="player-hp" style="width:${hpPercent(player)}%"></i></div>
      `;
    }
  }

  updateBattleHP(player: PokemonInstance, enemy: PokemonInstance): void {
    const enemyHp = document.getElementById('enemy-hp') as HTMLElement | null;
    const playerHp = document.getElementById('player-hp') as HTMLElement | null;
    const enemyText = document.getElementById('enemy-hp-text');
    const playerText = document.getElementById('player-hp-text');
    const enemyState = hpState(enemy);
    const playerState = hpState(player);
    if (enemyHp) {
      const nextWidth = `${hpPercent(enemy)}%`;
      const changed = enemyHp.style.width !== '' && enemyHp.style.width !== nextWidth;
      enemyHp.style.width = nextWidth;
      enemyHp.parentElement?.classList.remove('hp-healthy', 'hp-low', 'hp-critical');
      enemyHp.parentElement?.classList.add(`hp-${enemyState}`);
      if (changed) this.pulseHpTrack(enemyHp.parentElement);
    }
    if (playerHp) {
      const nextWidth = `${hpPercent(player)}%`;
      const changed = playerHp.style.width !== '' && playerHp.style.width !== nextWidth;
      playerHp.style.width = nextWidth;
      playerHp.parentElement?.classList.remove('hp-healthy', 'hp-low', 'hp-critical');
      playerHp.parentElement?.classList.add(`hp-${playerState}`);
      if (changed) this.pulseHpTrack(playerHp.parentElement);
    }
    if (enemyText) {
      enemyText.textContent = `${Math.max(0, enemy.hp)}/${enemy.maxHp}`;
      enemyText.className = `battle-hp-text hp-${enemyState}`;
    }
    if (playerText) {
      playerText.textContent = `${Math.max(0, player.hp)}/${player.maxHp}`;
      playerText.className = `battle-hp-text hp-${playerState}`;
    }
  }

  private pulseHpTrack(track: HTMLElement | null): void {
    if (!track) return;
    track.classList.remove('is-hit');
    void track.offsetWidth;
    track.classList.add('is-hit');
    window.setTimeout(() => track.classList.remove('is-hit'), 360);
  }

  pulseBattleCard(target: 'enemy' | 'player', kind: 'hit' | 'switch' | 'heal' = 'hit'): void {
    const card = document.getElementById(`${target}-card`);
    if (!card) return;
    card.classList.remove('is-hit', 'is-switch', 'is-heal');
    void card.offsetWidth;
    card.classList.add(`is-${kind}`);
    window.setTimeout(() => card.classList.remove(`is-${kind}`), 460);
  }

  showBattleBanner(title: string, text: string): void {
    const banner = document.getElementById('battle-banner');
    if (!banner) return;
    banner.innerHTML = `<span class="battle-banner-kicker">${escapeHtml(title)}</span><b>${escapeHtml(text)}</b>`;
    banner.classList.add('show');
    window.setTimeout(() => banner.classList.remove('show'), 1400);
  }

  showBattleMessage(text: string): void {
    const message = document.getElementById('battle-message');
    if (!message) return;
    message.textContent = text;
    message.classList.remove('is-pulsing');
    void message.offsetWidth;
    message.classList.add('is-pulsing');
  }

  showMoves(
    player: PokemonInstance,
    handlers: BattleHandlers,
    options: { catchable: boolean; pokeballs: number }
  ): void {
    const moveGrid = document.getElementById('move-grid');
    const actions = document.getElementById('battle-actions');
    if (moveGrid) {
      if (options.catchable) {
        moveGrid.innerHTML = `
          <div class="battle-no-moves">
            <b>野生宝可梦不能对战</b>
            <span>投出精灵球，完成 6 道单词题来收服它。</span>
          </div>
        `;
      } else {
        moveGrid.innerHTML = player.moves.map((move) => `
          <button class="move-button" data-move="${move.id}" data-move-effect="${move.effect ?? ''}" data-move-quiz="${move.quiz}" style="--move-color:${TYPE_COLORS[move.type]}">
            <span class="move-top"><b>${move.name}</b><em>${TYPE_LABELS[move.type]}</em></span>
            <span class="move-desc">${escapeHtml(move.description)}</span>
            <span class="move-quiz">${QUIZ_ICONS[move.quiz]} ${QUIZ_LABELS[move.quiz]}</span>
            <span class="move-power">威力 ${move.power}</span>
          </button>
        `).join('');
        moveGrid.querySelectorAll<HTMLButtonElement>('.move-button').forEach((button) => {
          button.addEventListener('click', () => {
            const move = player.moves.find((candidate) => candidate.id === button.dataset.move);
            if (move) handlers.onMove(move);
          });
        });
      }
    }
    if (actions) {
      const hasPokeballs = options.pokeballs > 0;
      const catchLabel = hasPokeballs ? `投出精灵球收服，剩余 ${options.pokeballs} 个` : '没有精灵球，请先去友好商店购买';
      actions.innerHTML = `
        ${options.catchable ? `<button class="battle-action catch icon-only" id="battle-catch" type="button" ${hasPokeballs ? '' : 'disabled aria-disabled="true"'} aria-label="${catchLabel}" title="${catchLabel}">${uiIcon('catch')}<span class="battle-action-count">${options.pokeballs}</span></button>` : ''}
        <button class="battle-action icon-only" id="battle-bag" type="button" aria-label="使用伤药，剩余 ${state.inventory.potions} 瓶" title="使用伤药，剩余 ${state.inventory.potions} 瓶">${uiIcon('potion')}<span class="battle-action-count">${state.inventory.potions}</span></button>
        ${options.catchable ? `<button class="battle-action icon-only" id="battle-run" type="button" aria-label="逃跑" title="逃跑">${uiIcon('run')}</button>` : ''}
      `;
      if (hasPokeballs) {
        document.getElementById('battle-catch')?.addEventListener('click', handlers.onCatch);
      }
      document.getElementById('battle-bag')?.addEventListener('click', handlers.onBag);
      document.getElementById('battle-run')?.addEventListener('click', handlers.onRun);
    }
  }

  hideBattleCommand(): void {
    document.getElementById('battle-command')?.classList.add('hidden');
  }

  showBattleCommand(): void {
    document.getElementById('battle-command')?.classList.remove('hidden');
  }

  showBattleResult(win: boolean, title: string, text: string, onContinue: () => void): void {
    const layer = this.questionLayer;
    const entry = this.pushOverlay('question', layer);
    layer.innerHTML = `
      <div class="question-backdrop"></div>
      <section class="battle-result-panel ${win ? 'win' : 'lose'}">
        <div class="result-stamp">${win ? 'WIN' : 'RETRY'}</div>
        <div class="modal-kicker">${win ? '战斗胜利' : '暂时撤退'}</div>
        <h2>${escapeHtml(title)}</h2>
        <p>${escapeHtml(text)}</p>
        <button class="comic-button primary icon-only" id="battle-result-continue" type="button" aria-label="继续冒险" title="继续冒险">${uiIcon('next')}</button>
      </section>
    `;
    let finished = false;
    const finish = (notify = true): void => {
      if (finished) return;
      finished = true;
      this.removeOverlay(entry);
      if (notify) onContinue();
    };
    entry.close = finish;
    document.getElementById('battle-result-continue')?.addEventListener('click', () => {
      finish(true);
    });
  }

  hideBattle(): void {
    this.battleUi.classList.add('hidden');
    this.battleUi.innerHTML = '';
    const questions = this.overlays.filter((overlay) => overlay.kind === 'question');
    for (const question of questions) question.close(false);
  }

  async askQuestion(
    question: QuizQuestion,
    opts: {
      label?: string;
      progress?: string;
      index?: number;
      mode?: 'battle' | 'catch' | 'trail' | 'dialogue';
    } = {}
  ): Promise<boolean> {
    const entry = this.pushOverlay('question', this.questionLayer);
    this.lastQuestion = question;
    const mode = opts.mode ?? 'dialogue';
    const copy = {
      battle: { correct: '命中！', wrong: '招式落空', next: '继续攻击', retry: '记住它，继续' },
      catch: { correct: '答对了！', wrong: '再想想', next: '继续收服', retry: '记住它，继续收服' },
      trail: { correct: '答对了！', wrong: '再想想', next: '继续', retry: '记住它，继续' },
      dialogue: { correct: '答对了！', wrong: '再想想', next: '继续对话', retry: '记住它，继续对话' }
    }[mode];
    const keyboardManager = this.game?.input.keyboard;
    const previousPreventDefault = keyboardManager?.preventDefault ?? true;
    if (keyboardManager) keyboardManager.preventDefault = false;
    const layer = this.questionLayer;
    const speakText = question.speakText ?? question.word.word;
    return new Promise<boolean>((resolve) => {
      const ui = this;
      let answered = false;
      let settled = false;
      let learnedOnce = false;
      let recallMask = maskSpelling(question.word.word);
      const finish = (correct: boolean): void => {
        if (settled) return;
        settled = true;
        if (!this.removeOverlay(entry)) return;
        if (!this.isQuestionOpen) this.lastQuestion = null;
        if (keyboardManager) keyboardManager.preventDefault = previousPreventDefault;
        resolve(correct);
      };
      entry.close = () => finish(false);

      const stopGameKeys = (event: Event): void => event.stopPropagation();
      const bindInteractionGuards = (panel: HTMLElement | null): void => {
        if (!panel) return;
        panel.addEventListener('keydown', stopGameKeys);
        panel.addEventListener('keyup', stopGameKeys);
        panel.addEventListener('pointerdown', stopGameKeys);
      };
      const focusInput = (input: HTMLInputElement | null): void => {
        if (!input) return;
        input.focus({ preventScroll: true });
        window.setTimeout(() => input.focus({ preventScroll: true }), 0);
      };
      const studyStepLabels = ['认一认', '拆一拆', '跟拼', '遮一遮'];
      const studyProgress = (active: number): string => `
        <div class="study-progress" aria-label="学习进度">
          ${studyStepLabels.map((label, index) => `
            <span class="${index === active ? 'active' : index < active ? 'done' : ''}" ${index === active ? 'aria-current="step"' : ''}>${index + 1}. ${label}</span>
          `).join('')}
        </div>
      `;

      function renderQuestion(): void {
        const speakingButton = `<button class="speaker-button" id="question-speaker" type="button" aria-label="播放发音" title="播放 ${escapeHtml(question.word.word)} 的发音">${uiIcon('speaker')}</button>`;
        layer.innerHTML = `
          <div class="question-backdrop"></div>
          <section class="question-panel kind-${question.kind}" data-question-mode="${mode}">
            <div class="question-head">
              <span class="question-kind">${QUIZ_ICONS[question.kind]} ${opts.label ?? QUIZ_LABELS[question.kind]}</span>
              ${opts.progress ? `<span class="question-progress">${escapeHtml(opts.progress)}</span>` : ''}
            </div>
            <div class="question-prompt">
              ${speakingButton}
              <div>
                <h2>${escapeHtml(question.prompt)}</h2>
                ${question.promptZh ? `<p>${escapeHtml(question.promptZh)}</p>` : ''}
              </div>
            </div>
            <div class="question-fill-hint">填空 · 输入完整英文</div>
            ${question.hint ? `<div class="question-hint">中文提示：${escapeHtml(question.hint)}</div>` : ''}
            ${question.hintEn ? `<div class="question-hint-en">English clue: ${escapeHtml(question.hintEn)}</div>` : ''}
            <div class="question-input-wrap">
              <input id="question-input" type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="填写英文单词或短语" aria-label="填写英文答案" />
              <button id="question-submit" class="icon-only" type="button" aria-label="提交答案" title="提交答案">${uiIcon('submit')}</button>
            </div>
            <div class="question-tools">
              <button class="comic-button question-learn-button" id="question-learn" type="button" ${learnedOnce ? 'disabled aria-disabled="true"' : ''}>
                ${uiIcon('inspect')}
                <span>${learnedOnce ? '本词已学习 · 请作答' : '不会？先学一下'}</span>
              </button>
              <span class="question-learn-note">${learnedOnce ? '学习不代替答题，答案仍要自己填写' : '约 40 秒微学习 · 不消耗回合'}</span>
            </div>
            <div class="question-feedback" id="question-feedback"></div>
          </section>
        `;
        const panel = layer.querySelector<HTMLElement>('.question-panel');
        bindInteractionGuards(panel);
        const input = layer.querySelector<HTMLInputElement>('#question-input');
        const submit = layer.querySelector<HTMLButtonElement>('#question-submit');
        layer.querySelector('#question-speaker')?.addEventListener('click', () => {
          ui.speakEnglish(speakText, question.word.id);
        });
        layer.querySelector('#question-learn')?.addEventListener('click', () => {
          if (learnedOnce) return;
          learnedOnce = true;
          renderStudy('recognize');
          ui.speakEnglish(speakText, question.word.id);
        });
        input?.addEventListener('keydown', stopGameKeys);
        input?.addEventListener('keyup', stopGameKeys);
        input?.addEventListener('pointerdown', (event) => event.stopPropagation());
        submit?.addEventListener('keydown', stopGameKeys);
        focusInput(input);

        const submitAnswer = (): void => {
          if (answered || !input) return;
          answered = true;
          const correct = answersMatch(input.value, question.answer);
          audio.playSfx(correct ? 'correct' : 'wrong');
          input.disabled = true;
          input.classList.add(correct ? 'correct' : 'wrong');
          if (submit) submit.disabled = true;
          const feedback = layer.querySelector<HTMLElement>('#question-feedback');
          if (!feedback) return;
          feedback.classList.add('show', correct ? 'good' : 'bad');
          feedback.innerHTML = `
            <div class="feedback-stamp">${correct ? copy.correct : copy.wrong}</div>
            <div class="feedback-answer">
              <b>${escapeHtml(question.word.word)}</b>
              <span>${escapeHtml([question.word.phonetic, question.word.meaning].filter(Boolean).join(' · '))}</span>
              ${question.word.definition
                ? `<small class="feedback-definition">English: ${escapeHtml(question.word.definition)}</small>`
                : question.hintEn
                  ? `<small class="feedback-definition">English: ${escapeHtml(question.hintEn)}</small>`
                  : ''}
              ${question.word.example
                ? `<small>${escapeHtml(question.word.example)}${question.word.exampleZh ? `  ${escapeHtml(question.word.exampleZh)}` : ''}</small>`
                : ''}
            </div>
            <button class="feedback-speaker icon-only" type="button" aria-label="再次播放发音" title="再次播放 ${escapeHtml(question.word.word)} 的发音">${uiIcon('speaker')}</button>
            <button class="comic-button primary icon-only" id="question-continue" type="button" aria-label="${correct ? copy.next : copy.retry}" title="${correct ? copy.next : copy.retry}">${uiIcon('next')}</button>
          `;
          layer.querySelector('.feedback-speaker')?.addEventListener('click', () => ui.speakEnglish(speakText, question.word.id));
          layer.querySelector('#question-continue')?.addEventListener('click', () => {
            finish(correct);
          });
          window.setTimeout(() => ui.speakEnglish(speakText, question.word.id), 120);
        };
        submit?.addEventListener('click', submitAnswer);
        input?.addEventListener('keydown', (event) => {
          if (event.key !== 'Enter') return;
          event.preventDefault();
          submitAnswer();
        });
      }

      function renderStudy(step: 'recognize' | 'chunk' | 'spell' | 'recall'): void {
        const activeStep = { recognize: 0, chunk: 1, spell: 2, recall: 3 }[step];
        const word = question.word;
        const letters = studyLetterCount(word.word);
        const chunks = studyChunksFor(word.word);
        const englishClue = word.definition ?? question.hintEn ?? '';
        const head = `
          <div class="question-head">
            <span class="question-kind">${uiIcon('inspect')} 先学后答</span>
            <button class="comic-button study-exit-button" id="study-exit" type="button">返回原题</button>
          </div>
        `;
        let content = '';

        if (step === 'recognize') {
          const phonetic = word.phonetic
            ? `<span class="study-phonetic">${escapeHtml(word.phonetic)}</span>`
            : '<span class="study-phonetic">音标暂未收录，可点喇叭听发音</span>';
          const example = word.example
            ? `<div class="study-example"><p>${escapeHtml(word.example)}</p>${word.exampleZh ? `<span>${escapeHtml(word.exampleZh)}</span>` : ''}</div>`
            : '<div class="study-example empty"><p>例句暂未收录，先记住上面的英文解释。</p></div>';
          content = `
            <div class="study-word-card">
              <button class="speaker-button study-speaker" id="study-speaker" type="button" aria-label="播放发音" title="播放 ${escapeHtml(word.word)} 的发音">${uiIcon('speaker')}</button>
              <div class="study-word-main">
                <div class="study-word">${escapeHtml(word.word)}</div>
                <div class="study-word-meta">${phonetic}<span class="study-meaning">${escapeHtml(word.meaning)}</span></div>
              </div>
            </div>
            <div class="study-definition-box"><b>English clue</b><p>${escapeHtml(englishClue)}</p></div>
            ${example}
            <div class="study-note">先认词形和意思。下一步只拆真实词块，不伪造音节。</div>
            <div class="study-actions">
              <span></span>
              <button class="comic-button primary" id="study-next" type="button">拆一拆 ${uiIcon('next')}</button>
            </div>
          `;
        } else if (step === 'chunk') {
          const first = [...word.word].find((letter) => /[a-z]/i.test(letter)) ?? '';
          const last = [...word.word].reverse().find((letter) => /[a-z]/i.test(letter)) ?? '';
          const middle = '_'.repeat(Math.max(0, letters - 2));
          const shape = middle ? `${first} ${[...middle].join(' ')} ${last}` : word.word;
          const chunkHtml = chunks.map((chunk, index) => `
            <div class="study-chunk"><b>${escapeHtml(chunk)}</b><small>${studyLetterCount(chunk)} 个字母</small></div>
            ${index < chunks.length - 1 ? '<span class="study-plus">+</span>' : ''}
          `).join('');
          content = `
            <div class="study-instruction"><b>拆一拆</b><span>${chunks.length > 1 ? '空格或连字符把短语分成真实词块，作答时要保留间隔。' : '这是一个完整单词，先记住首尾字母和字母数量。'}</span></div>
            <div class="study-chunks">${chunkHtml}</div>
            <div class="study-shape">${escapeHtml(shape)}</div>
            <div class="study-note">共 ${letters} 个字母${chunks.length > 1 ? `，${chunks.length} 个词块` : ''}。按真实词块记忆，不猜音节。</div>
            <div class="study-actions">
              <button class="comic-button" id="study-back" type="button">再看释义</button>
              <button class="comic-button primary" id="study-next" type="button">跟拼一次 ${uiIcon('next')}</button>
            </div>
          `;
        } else if (step === 'spell') {
          content = `
            <div class="study-instruction"><b>跟拼一次</b><span>照着完整词形输入一遍，让眼睛和手指先熟悉拼写。</span></div>
            <div class="study-target">${escapeHtml(word.word)}</div>
            <div class="study-input-row">
              <input id="study-input" class="study-input" type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="照着上面的单词输入" aria-label="照着输入英文单词" />
              <button class="comic-button primary study-check" id="study-check" type="button">检查拼写</button>
            </div>
            <div class="study-feedback" id="study-feedback"></div>
            <div class="study-actions">
              <button class="comic-button" id="study-back" type="button">再看释义</button>
              <button class="comic-button primary hidden" id="study-next" type="button">遮一遮 ${uiIcon('next')}</button>
            </div>
          `;
        } else {
          recallMask = maskSpelling(word.word);
          content = `
            <div class="study-instruction"><b>遮一遮</b><span>至少一半字母已被遮住。根据词形和发音，主动写出完整单词。</span></div>
            <div class="study-mask" data-mask="${escapeHtml(recallMask)}">${escapeHtml(recallMask)}</div>
            <div class="study-input-row">
              <input id="study-input" class="study-input" type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="填写完整英文单词或短语" aria-label="回忆并填写英文单词" />
              <button class="comic-button primary study-check" id="study-check" type="button">检查回忆</button>
            </div>
            <div class="study-feedback" id="study-feedback"></div>
            <div class="study-actions">
              <button class="comic-button" id="study-back" type="button">回到跟拼</button>
              <button class="comic-button primary hidden" id="study-return" type="button">回到原题作答 ${uiIcon('next')}</button>
            </div>
          `;
        }

        layer.innerHTML = `
          <div class="question-backdrop"></div>
          <section class="question-panel study-panel" data-study-step="${step}">
            ${head}
            ${studyProgress(activeStep)}
            ${content}
          </section>
        `;
        const panel = layer.querySelector<HTMLElement>('.study-panel');
        bindInteractionGuards(panel);
        layer.querySelector('#study-exit')?.addEventListener('click', () => renderQuestion());
        layer.querySelector('#study-speaker')?.addEventListener('click', () => ui.speakEnglish(speakText, question.word.id));
        layer.querySelector('#study-next')?.addEventListener('click', () => {
          if (step === 'recognize') renderStudy('chunk');
          else if (step === 'chunk') renderStudy('spell');
          else if (step === 'spell') renderStudy('recall');
        });
        layer.querySelector('#study-back')?.addEventListener('click', () => {
          if (step === 'chunk') renderStudy('recognize');
          else if (step === 'spell') renderStudy('recognize');
          else if (step === 'recall') renderStudy('spell');
        });
        layer.querySelector('#study-return')?.addEventListener('click', () => renderQuestion());

        if (step === 'spell' || step === 'recall') {
          const input = layer.querySelector<HTMLInputElement>('#study-input');
          const check = layer.querySelector<HTMLButtonElement>('#study-check');
          const feedback = layer.querySelector<HTMLElement>('#study-feedback');
          const next = layer.querySelector<HTMLButtonElement>(step === 'spell' ? '#study-next' : '#study-return');
          const direct = step === 'spell';
          const verify = (): void => {
            if (!input || !check || check.disabled) return;
            const correct = answersMatch(input.value, word.word);
            audio.playSfx(correct ? 'correct' : 'wrong');
            if (!feedback) return;
            feedback.classList.add('show', correct ? 'good' : 'bad');
            if (correct) {
              input.disabled = true;
              check.disabled = true;
              next?.classList.remove('hidden');
              feedback.innerHTML = direct
                ? '<div class="study-feedback-copy"><b>跟拼正确！</b><span>下一关会遮住至少一半字母，靠回忆写出来。</span></div>'
                : '<div class="study-feedback-copy"><b>回忆正确！</b><span>学习结束。现在回到原题，自己完成作答。</span></div>';
              return;
            }
            feedback.innerHTML = direct
              ? `<div class="study-feedback-copy"><b>再看一眼完整词形</b><span>${escapeHtml(word.word)}</span></div>`
              : `<div class="study-feedback-copy"><b>再回忆一次</b><span>完整词形是 <strong>${escapeHtml(word.word)}</strong>，看清后重新输入。</span></div>`;
            input.select();
          };
          check?.addEventListener('click', verify);
          input?.addEventListener('keydown', (event) => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            verify();
          });
          focusInput(input);
        }
      }

      renderQuestion();
      if (question.kind === 'listen') {
        window.setTimeout(() => ui.speakEnglish(speakText, question.word.id), 180);
      }
    });
  }

  showToast(text: string, tone: 'normal' | 'good' | 'warn' = 'normal'): void {
    const duplicate = [...this.toastLayer.querySelectorAll<HTMLElement>('.game-toast')]
      .some((existing) => existing.textContent === text);
    if (duplicate) return;
    const toast = document.createElement('div');
    toast.className = `game-toast ${tone}`;
    toast.textContent = text;
    this.toastLayer.appendChild(toast);
    window.setTimeout(() => toast.classList.add('show'), 10);
    window.setTimeout(() => {
      toast.classList.remove('show');
      window.setTimeout(() => toast.remove(), 300);
    }, 2600);
  }

  clearToasts(): void {
    this.toastLayer.replaceChildren();
  }

  speakEnglish(text: string, wordId?: string): void {
    const spokenText = speechTextFor(text);
    if (!spokenText) return;
    const token = ++this.speechToken;
    this.stopSpeechAudio();
    audio.setSpeechDucking(false);

    const pronunciationFile = pronunciationFileFor(wordId, spokenText);
    if (!pronunciationFile) {
      this.notifySpeechFailure(`没有找到 “${spokenText}” 的本地发音`);
      return;
    }
    if (typeof Audio === 'undefined') {
      this.notifySpeechFailure('当前环境无法播放单词发音');
      return;
    }

    const element = new Audio();
    this.speechAudio = element;
    element.preload = 'auto';
    let started = false;
    let settled = false;

    const finish = (failed: boolean, error?: unknown): void => {
      if (settled) return;
      settled = true;
      this.clearSpeechRetry();
      if (this.speechAudio === element) this.speechAudio = null;
      element.onplaying = null;
      element.onended = null;
      element.onerror = null;
      element.pause();
      element.removeAttribute('src');
      element.load();
      if (token !== this.speechToken) return;
      audio.setSpeechDucking(false);
      if (failed && !isAutoplayBlocked(error)) {
        this.notifySpeechFailure(`“${spokenText}” 的本地发音播放失败，请检查设备音量或刷新页面重试`);
      }
    };

    const markStarted = (): void => {
      if (settled || started || token !== this.speechToken) return;
      started = true;
      this.speechFailureNotified = false;
      audio.setSpeechDucking(true);
    };

    element.onplaying = markStarted;
    element.onended = () => finish(false);
    element.onerror = () => finish(true, new Error('Audio playback failed'));

    const retryOnGesture = (event: Event): void => {
      if (settled || token !== this.speechToken) {
        this.clearSpeechRetry();
        return;
      }
      const target = event.target;
      if (target instanceof Element && target.closest('#question-speaker, #study-speaker, .feedback-speaker, .dex-card')) {
        this.clearSpeechRetry();
        return;
      }
      this.clearSpeechRetry();
      this.speakEnglish(spokenText, wordId);
    };
    const awaitGesture = (): void => {
      this.clearSpeechRetry();
      const cleanup = (): void => {
        document.removeEventListener('pointerdown', retryOnGesture, true);
        document.removeEventListener('keydown', retryOnGesture, true);
        if (this.speechRetryCleanup === cleanup) this.speechRetryCleanup = null;
      };
      this.speechRetryCleanup = cleanup;
      document.addEventListener('pointerdown', retryOnGesture, true);
      document.addEventListener('keydown', retryOnGesture, true);
    };

    element.src = `${import.meta.env.BASE_URL}${pronunciationFile}`;
    void element.play()
      .then(markStarted)
      .catch((error: unknown) => {
        if (token !== this.speechToken || settled) return;
        if (isAutoplayBlocked(error)) {
          element.pause();
          awaitGesture();
          return;
        }
        finish(!started, error);
      });
  }

  private cancelSpeech(): void {
    this.speechToken += 1;
    this.stopSpeechAudio();
    audio.setSpeechDucking(false);
  }

  private clearSpeechRetry(): void {
    this.speechRetryCleanup?.();
    this.speechRetryCleanup = null;
  }

  private stopSpeechAudio(): void {
    this.clearSpeechRetry();
    const element = this.speechAudio;
    if (!element) return;
    this.speechAudio = null;
    element.onplaying = null;
    element.onended = null;
    element.onerror = null;
    element.pause();
    element.removeAttribute('src');
    element.load();
  }

  private notifySpeechFailure(message: string): void {
    if (this.speechFailureNotified) return;
    this.speechFailureNotified = true;
    this.showToast(message, 'warn');
  }

  refreshHUD(mapName: string, mapSubtitle: string): void {
    this.updateHUD(mapName, mapSubtitle);
  }

  addInventory(kind: keyof Inventory, amount: number): void {
    state.inventory[kind] += amount;
    saveNow();
  }

  wordOf(id: string): WordEntry | undefined {
    return WORD_MAP[id];
  }
}

export const ui = new UIManager();
