import Phaser from 'phaser';
import { titleIllustrationDataUri } from '../art/title-art';
import { trainerPortraitDataUri } from '../art/trainer-art';
import { SPECIES, STARTERS, TYPE_COLORS, TYPE_LABELS } from '../data/species';
import { MAPS } from '../data/maps';
import { CHAPTER_MAINLINES, LEGACY_BADGE_ALIASES, MAINLINE_BADGES, badgeById, mainlineByChapterId, mainlineByMapId } from '../data/chapter-mainline';
import {
  CURRICULUM_STAGES
} from '../data/vocabulary';
import {
  TEXTBOOK_CHOOSER_LIST,
  DEFAULT_CHOOSER_SELECTION,
  ENGLISH58_TEXTBOOK_COUNT,
  ENGLISH58_BOOK_COUNT,
  ENGLISH58_UNIT_COUNT,
  ENGLISH58_UNIQUE_WORD_COUNT,
  LEGACY_TEXTBOOK_ID,
  coverTheme,
  getSelectedTextbookIds,
  getSelectedWordCount,
  getTextbookById,
  getWordById,
  normalizeTextbookSelection,
  validateTextbookSelection,
  type TextbookCoverTheme,
  type TextbookDefinition,
  type TextbookSelection
} from '../data/textbooks';
import {
  PLAYER_NAME_MAX_LENGTH,
  normalizePlayerName,
  state,
  saveNow,
  getLearnedCount,
  healParty,
  upgradePokemonAtCenter,
  validatePlayerName,
  type CenterTrainingSuccess,
  type PlayerProfileSummary
} from '../core/game-state';
import {
  TRAINING_XP_PER_COIN,
  trainingCostForPokemon,
  xpNeededForNextLevel,
  xpToNextLevel
} from '../core/progression';
import { audio } from '../core/audio-manager';
import { MUSIC_LICENSE, TRACKS } from '../core/audio-tracks';
import type { InputAction } from '../core/input-actions';
import type {
  ElementType,
  HabitatMethod,
  Inventory,
  MapId,
  MoveDefinition,
  PlayerCharacter,
  PokemonInstance,
  QuizQuestion,
  SpeciesDefinition,
  WordEntry
} from '../types';
import { answersMatch, maskSpelling, QUIZ_ICONS, QUIZ_LABELS } from '../core/quiz-engine';
import {
  canSpeakWord,
  hasSystemSpeech,
  pronunciationFileFor,
  speechTextFor
} from '../core/pronunciation';

export interface MapTravelDestination {
  id: MapId;
  label: string;
  kind: 'town' | 'center';
  unlocked: boolean;
  current: boolean;
}

export interface WorldTravelDestination {
  id: string;
  name: string;
  subtitle: string;
  bookLabel: string;
  current: boolean;
  status: 'playable' | 'planned';
}

export interface TitleOptions {
  players: PlayerProfileSummary[];
  onNew: (name: string, character: PlayerCharacter, selection: TextbookSelection) => string | null;
  onContinue: (playerId: string) => string | null;
}

interface HeroChoice {
  id: PlayerCharacter;
  name: string;
  title: string;
  blurb: string;
  trainer: string;
}

const HERO_CHOICES: HeroChoice[] = [
  { id: 'red', name: '小智', title: '真新镇的热血少年', blurb: '从真新镇出发，和皮卡丘一起成为单词大师。', trainer: 'red' },
  { id: 'misty', name: '小霞', title: '华蓝道馆的水系训练家', blurb: '用水系宝可梦的冷静头脑，记住每一个单词。', trainer: 'misty' },
  { id: 'may', name: '小遥', title: '丰缘地区的冒险者', blurb: '带着满满好奇心，探索关都的单词秘密。', trainer: 'may' },
  { id: 'brendan', name: '小悠', title: '丰缘地区的稳健训练家', blurb: '一步一个脚印，把单词力量练得扎扎实实。', trainer: 'brendan' }
];

const formatSavedAt = (timestamp: number): string => {
  if (!Number.isFinite(timestamp) || timestamp <= 0) return '尚未保存';
  try {
    return new Date(timestamp).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  } catch {
    return new Date(timestamp).toLocaleString();
  }
};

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
const typePills = (types: ElementType[]) => `
  <div class="type-pills">
    ${types.map((type) => `<span class="type-pill" style="--type-color:${TYPE_COLORS[type]}">${TYPE_LABELS[type]}</span>`).join('')}
  </div>
`;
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
const isAutoplayBlocked = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && 'name' in error && (error as { name?: string }).name === 'NotAllowedError';

const englishVoiceFor = (voices: readonly SpeechSynthesisVoice[]): SpeechSynthesisVoice | null => {
  const english = voices.filter((voice) => /^en(?:-|$)/i.test(voice.lang));
  const preferred = english.find((voice) =>
    voice.localService && /zira|aria|samantha|google us english|natural/i.test(voice.name)
  );
  return preferred
    ?? english.find((voice) => voice.localService && /^en-US/i.test(voice.lang))
    ?? english.find((voice) => voice.localService)
    ?? english.find((voice) => /^en-US/i.test(voice.lang))
    ?? english[0]
    ?? null;
};

const pokemonImage = (speciesId: string, className = 'pokemon-img') =>
  `<img class="${className}" src="${import.meta.env.BASE_URL}sprites/${speciesId}.png" alt="${SPECIES[speciesId]?.name ?? speciesId}" draggable="false" />`;

const trainerImage = (sprite: string, className = 'trainer-img') =>
  `<img class="${className}" src="${trainerPortraitDataUri(sprite)}" alt="" draggable="false" />`;

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] ?? char);

const KANTO_LAND_PATH = 'M 108 336 C 86 300 106 258 150 234 C 128 194 152 148 202 130 C 218 84 276 62 326 84 C 366 54 430 56 472 86 C 524 54 592 60 640 90 C 696 52 770 60 816 96 C 878 76 942 104 952 156 C 994 180 992 236 954 270 C 976 318 938 368 884 376 C 858 420 796 430 750 404 C 704 438 636 436 590 408 C 540 446 462 444 418 410 C 374 432 306 424 272 392 C 226 408 166 394 152 362 C 122 364 108 352 108 336 Z';
const KANTO_ROAD_PATH = 'M 182 336 C 208 318 236 300 270 290 C 312 278 350 258 385 238 C 392 218 394 192 405 170 C 432 180 464 172 495 164 C 532 162 566 162 600 144 C 612 137 622 133 634 132 C 670 130 704 122 734 114 C 762 108 786 128 812 139 C 832 148 846 154 860 160';
const KANTO_ASTRAL_ROUTE_PATH = 'M 300 356 C 352 424 438 462 560 462 C 736 462 884 404 976 306 C 1012 270 1036 222 1042 174';

const KANTO_MAP_DEFS = `
  <defs>
    <linearGradient id="map-sea" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#58b8c5"/>
      <stop offset="0.55" stop-color="#3b97ab"/>
      <stop offset="1" stop-color="#286f87"/>
    </linearGradient>
    <linearGradient id="map-land" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0" stop-color="#b9dc84"/>
      <stop offset="0.58" stop-color="#9bc973"/>
      <stop offset="1" stop-color="#82b365"/>
    </linearGradient>
    <linearGradient id="map-sand" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f8e8b1"/>
      <stop offset="1" stop-color="#e8cb82"/>
    </linearGradient>
    <linearGradient id="map-river" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#a2e5e8"/>
      <stop offset="1" stop-color="#4faabf"/>
    </linearGradient>
    <linearGradient id="map-roof-red" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ec735b"/>
      <stop offset="1" stop-color="#be4139"/>
    </linearGradient>
    <linearGradient id="map-roof-blue" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#67a8dc"/>
      <stop offset="1" stop-color="#386fa8"/>
    </linearGradient>
    <linearGradient id="map-roof-gray" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#9aa8ad"/>
      <stop offset="1" stop-color="#64757e"/>
    </linearGradient>
    <linearGradient id="map-mountain" x1="0.15" y1="0" x2="0.85" y2="1">
      <stop offset="0" stop-color="#a8bbc2"/>
      <stop offset="1" stop-color="#566c79"/>
    </linearGradient>
    <pattern id="map-dots" width="30" height="30" patternUnits="userSpaceOnUse">
      <circle cx="4" cy="5" r="0.9" fill="#173a3d" opacity="0.2"/>
      <circle cx="18" cy="12" r="0.7" fill="#fff2c9" opacity="0.28"/>
      <path d="M8 22 l5 -2 M23 25 l4 -1" stroke="#153a3c" stroke-width="0.8" opacity="0.16" stroke-linecap="round"/>
    </pattern>
    <g id="map-wave">
      <path d="M0 0 q10 -8 20 0 q10 8 20 0" fill="none" stroke="#b6ebea" stroke-width="3" stroke-linecap="round"/>
    </g>
    <g id="map-pine">
      <ellipse cx="0" cy="17" rx="19" ry="6" fill="#153c3a" opacity="0.28"/>
      <rect x="-4.5" y="1" width="9" height="18" rx="2.5" fill="#8e5c3b" stroke="#203a35" stroke-width="2.5"/>
      <path d="M0 -38 L17 -14 H8 L23 4 H10 L26 19 H-26 L-10 4 H-23 L-8 -14 H-17 Z" fill="#3f8f60" stroke="#203a35" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M0 -32 L7 -18 H-3 Z M-4 -6 L6 9 H-10 Z" fill="#73bd7a" opacity="0.8"/>
    </g>
    <g id="map-tree">
      <ellipse cx="0" cy="15" rx="17" ry="5.5" fill="#153c3a" opacity="0.26"/>
      <rect x="-4" y="2" width="8" height="15" rx="2" fill="#8e5c3b" stroke="#203a35" stroke-width="2.5"/>
      <circle cx="0" cy="-7" r="17" fill="#5eae68" stroke="#203a35" stroke-width="3.5"/>
      <circle cx="-8" cy="-13" r="7" fill="#85cc7c" opacity="0.9"/>
      <circle cx="9" cy="-2" r="6" fill="#3d8958" opacity="0.7"/>
      <path d="M-7 -8 q5 -4 11 -1" fill="none" stroke="#2a5e44" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
    </g>
    <g id="map-bush">
      <path d="M-16 9 C -20 -2 -10 -10 -1 -7 C 8 -13 20 -5 17 6 C 13 13 -9 15 -16 9 Z" fill="#66aa65" stroke="#203a35" stroke-width="2.5"/>
      <path d="M-8 2 q6 -5 12 -1" fill="none" stroke="#9bd28b" stroke-width="2" stroke-linecap="round" opacity="0.8"/>
    </g>
    <g id="map-flower">
      <circle cx="-4" cy="0" r="3.2" fill="#fff4da"/>
      <circle cx="4" cy="0" r="3.2" fill="#fff4da"/>
      <circle cx="0" cy="-4" r="3.2" fill="#fff4da"/>
      <circle cx="0" cy="4" r="3.2" fill="#fff4da"/>
      <circle cx="0" cy="0" r="2.4" fill="#f0b93e"/>
    </g>
    <g id="map-grass">
      <path d="M-10 8 Q-11 -4 -5 -7 Q-5 3 -4 8 M0 9 Q-1 -3 4 -9 Q5 2 4 9 M10 8 Q9 -2 14 -5 Q14 3 14 8" fill="none" stroke="#3d7c4f" stroke-width="2.5" stroke-linecap="round"/>
    </g>
    <g id="map-cloud">
      <path d="M-42 14 C-54 12 -55 -4 -40 -7 C-39 -22 -18 -26 -10 -13 C1 -28 26 -23 27 -7 C42 -9 51 5 40 15 C29 24 -27 24 -42 14 Z" fill="#fff5d8" stroke="#203a39" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M-31 5 q11 -8 22 -2 M4 4 q10 -7 20 -1" fill="none" stroke="#d7c69c" stroke-width="2" stroke-linecap="round"/>
    </g>
  </defs>
`;

const KANTO_MAP_BUILDINGS = `
  <defs>
    <g id="map-house-red">
      <ellipse cx="0" cy="2" rx="25" ry="7" fill="#173d3a" opacity="0.28"/>
      <rect x="-18" y="-20" width="36" height="22" rx="3" fill="#fff0c8" stroke="#203a35" stroke-width="3"/>
      <path d="M-24 -18 L0 -39 L24 -18 Z" fill="url(#map-roof-red)" stroke="#203a35" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M-17 -19 H17" stroke="#7b2c2b" stroke-width="2" opacity="0.5"/>
      <rect x="-5" y="-13" width="10" height="15" rx="2" fill="#8f5a3c" stroke="#203a35" stroke-width="2"/>
      <rect x="8" y="-12" width="7" height="7" rx="1.5" fill="#77c5da" stroke="#203a35" stroke-width="1.8"/>
      <rect x="10" y="-37" width="6" height="12" fill="#b9a183" stroke="#203a35" stroke-width="2"/>
    </g>
    <g id="map-house-blue">
      <ellipse cx="0" cy="2" rx="25" ry="7" fill="#173d3a" opacity="0.28"/>
      <rect x="-18" y="-20" width="36" height="22" rx="3" fill="#fff3d2" stroke="#203a35" stroke-width="3"/>
      <path d="M-24 -18 L0 -39 L24 -18 Z" fill="url(#map-roof-blue)" stroke="#203a35" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M-17 -19 H17" stroke="#254f78" stroke-width="2" opacity="0.5"/>
      <rect x="-5" y="-13" width="10" height="15" rx="2" fill="#7f5539" stroke="#203a35" stroke-width="2"/>
      <rect x="-14" y="-12" width="7" height="7" rx="1.5" fill="#f6d574" stroke="#203a35" stroke-width="1.8"/>
    </g>
    <g id="map-house-stone">
      <ellipse cx="0" cy="2" rx="26" ry="7" fill="#173d3a" opacity="0.28"/>
      <rect x="-19" y="-21" width="38" height="23" rx="2" fill="#d8d0bc" stroke="#203a35" stroke-width="3"/>
      <path d="M-24 -20 L-18 -36 H18 L24 -20 Z" fill="url(#map-roof-gray)" stroke="#203a35" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M-14 -10 h8 v11 h-8z M7 -10 h8 v11 h-8z" fill="#60717a" stroke="#203a35" stroke-width="2"/>
      <path d="M-6 -20 v-14 h9 v14" fill="#b8a58a" stroke="#203a35" stroke-width="2.2"/>
      <path d="M-16 -27 h32" stroke="#41545a" stroke-width="2" opacity="0.55"/>
    </g>
    <g id="map-tower">
      <ellipse cx="0" cy="3" rx="20" ry="6" fill="#173d3a" opacity="0.28"/>
      <rect x="-13" y="-26" width="26" height="29" rx="2" fill="#e1d7c1" stroke="#203a35" stroke-width="3"/>
      <path d="M-16 -26 h8 v-6 h-8z M-4 -26 h8 v-6 h-8z M8 -26 h8 v-6 h-8z" fill="#e1d7c1" stroke="#203a35" stroke-width="2"/>
      <path d="M-18 -31 L0 -51 L18 -31 Z" fill="url(#map-roof-blue)" stroke="#203a35" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M0 -51 V-59" stroke="#203a35" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M0 -59 L11 -55 L0 -50 Z" fill="#f2c84b" stroke="#203a35" stroke-width="1.8"/>
      <rect x="-4" y="-17" width="8" height="11" rx="4" fill="#5c91ae" stroke="#203a35" stroke-width="2"/>
    </g>
    <g id="map-lab">
      <ellipse cx="0" cy="3" rx="27" ry="7" fill="#173d3a" opacity="0.28"/>
      <path d="M-22 2 V-13 C-22 -32 22 -32 22 -13 V2 Z" fill="#fff0cf" stroke="#203a35" stroke-width="3.5"/>
      <path d="M-17 -10 C-14 -25 14 -25 17 -10 Z" fill="#7bc5d9" stroke="#203a35" stroke-width="2.5"/>
      <path d="M-9 -12 C-6 -20 6 -20 9 -12" fill="none" stroke="#fff4d8" stroke-width="2" stroke-linecap="round" opacity="0.8"/>
      <rect x="-6" y="-8" width="12" height="11" rx="2" fill="#8a5b3d" stroke="#203a35" stroke-width="2"/>
      <path d="M0 -26 V-39 M-8 -33 H8" stroke="#203a35" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="0" cy="-40" r="3.5" fill="#f2c84b" stroke="#203a35" stroke-width="2"/>
    </g>
    <g id="map-museum">
      <ellipse cx="0" cy="3" rx="30" ry="8" fill="#173d3a" opacity="0.28"/>
      <rect x="-24" y="-12" width="48" height="15" fill="#dfd5bd" stroke="#203a35" stroke-width="3"/>
      <path d="M-28 -12 L0 -35 L28 -12 Z" fill="#e7ddc4" stroke="#203a35" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M-8 -19 q8 -6 16 0" fill="none" stroke="#b89a63" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M-20 -11 V2 M-10 -11 V2 M0 -11 V2 M10 -11 V2 M20 -11 V2" stroke="#6f7d80" stroke-width="4"/>
      <path d="M-27 4 H27" stroke="#203a35" stroke-width="3" stroke-linecap="round"/>
    </g>
    <g id="map-gym">
      <ellipse cx="0" cy="4" rx="32" ry="8" fill="#173d3a" opacity="0.3"/>
      <rect x="-25" y="-15" width="50" height="19" rx="2" fill="#d9c7a2" stroke="#203a35" stroke-width="3"/>
      <path d="M-33 -12 C-24 -18 -20 -32 0 -35 C20 -32 24 -18 33 -12 C21 -6 -21 -6 -33 -12 Z" fill="url(#map-roof-gray)" stroke="#203a35" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M-15 -19 H15" stroke="#3e4f55" stroke-width="2.5" opacity="0.65" stroke-linecap="round"/>
      <rect x="-6" y="-9" width="12" height="13" fill="#5b4638" stroke="#203a35" stroke-width="2"/>
      <circle cx="-16" cy="-6" r="5" fill="#aeb4b3" stroke="#203a35" stroke-width="2"/>
      <path d="M-19 -4 q4 -4 7 0" fill="none" stroke="#5c676b" stroke-width="1.5"/>
      <path d="M23 -17 V4" stroke="#203a35" stroke-width="2.5"/>
      <path d="M23 -16 L35 -12 L23 -7 Z" fill="#df5148" stroke="#203a35" stroke-width="2"/>
      <circle cx="0" cy="-29" r="4.5" fill="#c7a761" stroke="#203a35" stroke-width="2"/>
    </g>
    <g id="map-windmill">
      <ellipse cx="0" cy="3" rx="15" ry="5" fill="#173d3a" opacity="0.28"/>
      <path d="M-9 2 L-6 -25 H6 L9 2 Z" fill="#f1dfb7" stroke="#203a35" stroke-width="2.8" stroke-linejoin="round"/>
      <circle cx="0" cy="-25" r="4" fill="#a76e48" stroke="#203a35" stroke-width="2"/>
      <g stroke="#203a35" stroke-width="2.6" stroke-linecap="round">
        <path d="M0 -25 L0 -47 M0 -25 L20 -14 M0 -25 L0 -3 M0 -25 L-20 -14"/>
      </g>
      <path d="M0 -47 l10 4 -10 4z M20 -14 l-5 10 -5 -8z M-20 -14 l5 -8 5 10z" fill="#fff0c6" stroke="#203a35" stroke-width="1.8"/>
    </g>
    <g id="map-mountain">
      <path d="M-50 28 L0 -64 L50 28 Z" fill="url(#map-mountain)" stroke="#203a35" stroke-width="4" stroke-linejoin="round"/>
      <path d="M0 -64 L15 -34 L3 -38 L-6 -20 L-21 28 H50 Z" fill="#425866" opacity="0.58"/>
      <path d="M0 -64 L11 -42 L2 -46 L-8 -33 L-16 -30 Z" fill="#eef1df" opacity="0.82"/>
      <path d="M-35 8 L-18 0 M-24 18 L-8 12 M18 10 L34 4" stroke="#314b57" stroke-width="2.4" stroke-linecap="round" opacity="0.6"/>
    </g>
    <g id="map-pagoda">
      <ellipse cx="0" cy="3" rx="20" ry="6" fill="#153c3a" opacity="0.28"/>
      <rect x="-12" y="-11" width="24" height="14" fill="#f2e3bd" stroke="#203a35" stroke-width="2.5"/>
      <path d="M-21 -10 C-15 -14 -10 -21 0 -22 C10 -21 15 -14 21 -10 C12 -6 -12 -6 -21 -10 Z" fill="#6f5cb1" stroke="#203a35" stroke-width="2.8" stroke-linejoin="round"/>
      <rect x="-8" y="-25" width="16" height="12" fill="#f2e3bd" stroke="#203a35" stroke-width="2.5"/>
      <path d="M-16 -24 C-10 -28 -7 -34 0 -36 C7 -34 10 -28 16 -24 C8 -20 -8 -20 -16 -24 Z" fill="#8d77d0" stroke="#203a35" stroke-width="2.8" stroke-linejoin="round"/>
      <path d="M0 -36 V-44" stroke="#203a35" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="0" cy="-45" r="3" fill="#f2c84b" stroke="#203a35" stroke-width="1.8"/>
    </g>
  </defs>
`;

const KANTO_MAP_BACKDROP = `
  <rect width="1200" height="500" fill="url(#map-sea)"/>
  <path d="M0 78 C 190 45 350 108 560 76 C 760 46 950 94 1200 62 L1200 0 L0 0 Z" fill="#78cbd2" opacity="0.2"/>
  <path d="M0 438 C 250 402 470 470 700 438 C 930 406 1060 448 1200 426 L1200 500 L0 500 Z" fill="#1d6078" opacity="0.3"/>
  <g fill="none" stroke="#c9f2ee" stroke-width="2" opacity="0.16">
    <path d="M-20 142 C 110 92 214 188 354 154 C 500 120 586 76 736 124 C 890 174 1030 188 1230 132"/>
    <path d="M-20 270 C 140 216 288 322 446 282 C 612 240 716 222 884 270 C 1032 312 1110 292 1230 260"/>
    <path d="M-20 394 C 190 348 360 444 560 400 C 760 356 862 362 1024 408 C 1110 432 1168 420 1230 400"/>
  </g>
  <g class="map-wave-layer" opacity="0.55">
    <use href="#map-wave" transform="translate(62 28)"/>
    <use href="#map-wave" transform="translate(238 20) scale(0.85)"/>
    <use href="#map-wave" transform="translate(470 26) scale(1.1)"/>
    <use href="#map-wave" transform="translate(716 20) scale(0.9)"/>
    <use href="#map-wave" transform="translate(934 30)"/>
    <use href="#map-wave" transform="translate(1118 22) scale(0.8)"/>
    <use href="#map-wave" transform="translate(34 122) scale(0.85)"/>
    <use href="#map-wave" transform="translate(26 214)"/>
    <use href="#map-wave" transform="translate(38 302) scale(0.9)"/>
    <use href="#map-wave" transform="translate(34 404) scale(1.05)"/>
    <use href="#map-wave" transform="translate(104 468) scale(0.9)"/>
    <use href="#map-wave" transform="translate(284 480) scale(0.8)"/>
    <use href="#map-wave" transform="translate(486 474) scale(1.05)"/>
    <use href="#map-wave" transform="translate(690 482) scale(0.9)"/>
    <use href="#map-wave" transform="translate(1014 478) scale(0.85)"/>
    <use href="#map-wave" transform="translate(1136 418)"/>
    <use href="#map-wave" transform="translate(1128 322) scale(0.85)"/>
    <use href="#map-wave" transform="translate(1142 232) scale(1.05)"/>
    <use href="#map-wave" transform="translate(1146 110) scale(0.8)"/>
    <use href="#map-wave" transform="translate(1038 420) scale(0.75)"/>
    <use href="#map-wave" transform="translate(948 458) scale(0.8)"/>
  </g>
  <g transform="translate(100 104)" opacity="0.95">
    <circle r="35" fill="#2c7f94" fill-opacity="0.36" stroke="#f6e5b7" stroke-width="2.5" stroke-dasharray="3 5"/>
    <circle r="23" fill="none" stroke="#f6e5b7" stroke-width="1.5" opacity="0.72"/>
    <path d="M0 -44 L8 -8 L37 0 L8 8 L0 44 L-8 8 L-37 0 L-8 -8 Z" fill="#f8e9b7" stroke="#203a39" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M0 -44 V44 M-37 0 H37" stroke="#203a39" stroke-width="1.4" opacity="0.55"/>
    <path d="M0 -44 L8 -8 L0 0 Z" fill="#dc554b" stroke="#203a39" stroke-width="1.6" stroke-linejoin="round"/>
    <circle r="4.8" fill="#36899d" stroke="#203a39" stroke-width="2"/>
    <text x="0" y="-50" text-anchor="middle" font-size="12" font-weight="900" fill="#fff1c8" stroke="#203a39" stroke-width="0.6" paint-order="stroke">N</text>
  </g>
  <g transform="translate(214 44)"><g class="map-cloud"><use href="#map-cloud" transform="scale(0.82)"/></g></g>
  <g transform="translate(1034 42)"><g class="map-cloud"><use href="#map-cloud" transform="scale(0.9)"/></g></g>
  <g transform="translate(112 462)"><g class="map-cloud"><use href="#map-cloud" transform="scale(0.62)"/></g></g>
  <g fill="none" stroke="#fff3d1" stroke-width="2.4" stroke-linecap="round" opacity="0.8">
    <path d="M282 46 q8 -8 16 0 q8 -8 16 0"/>
    <path d="M828 40 q7 -7 14 0 q7 -7 14 0"/>
    <path d="M1106 380 q7 -7 14 0 q7 -7 14 0"/>
  </g>
  <g transform="translate(902 452) scale(0.72)">
    <g class="map-boat">
      <path d="M-38 12 Q0 27 40 10 L29 -2 H-27 Z" fill="#9c5d3c" stroke="#203a39" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M-25 10 Q0 18 29 8" fill="none" stroke="#f1d8a1" stroke-width="2" opacity="0.72"/>
      <path d="M0 -46 V2" stroke="#203a39" stroke-width="3"/>
      <path d="M4 -43 C26 -35 28 -18 4 -8 Z" fill="#fff4d8" stroke="#203a39" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M-4 -38 C-22 -31 -23 -17 -4 -10 Z" fill="#f2d18a" stroke="#203a39" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M4 -46 L16 -41 L4 -36 Z" fill="#df4b45" stroke="#203a39" stroke-width="2"/>
    </g>
    <path d="M-58 26 q14 -6 28 0 M-42 36 q12 -5 24 0" fill="none" stroke="#b7ecea" stroke-width="2.5" stroke-linecap="round" opacity="0.75"/>
  </g>
  <g class="map-sea-label" fill="#f8e9bd" opacity="0.62" font-size="15" font-weight="900" letter-spacing="6">
    <text x="50" y="392" transform="rotate(-8 50 392)">关都外海</text>
    <text x="1072" y="96" transform="rotate(7 1072 96)" font-size="12">星界航路</text>
  </g>
`;

interface KantoMapStage {
  id: string;
  label: string;
  done: boolean;
}

const KANTO_STAGE_LAYOUT: Record<string, { x: number; y: number; labelDy: number }> = {
  pallet: { x: 178, y: 342, labelDy: 43 },
  route1: { x: 292, y: 294, labelDy: 40 },
  viridian: { x: 430, y: 212, labelDy: 43 },
  route2: { x: 520, y: 164, labelDy: 41 },
  forest: { x: 646, y: 136, labelDy: 42 },
  cave: { x: 772, y: 120, labelDy: -43 },
  pewter: { x: 858, y: 154, labelDy: 39 },
  gym: { x: 918, y: 186, labelDy: 48 }
};

const KANTO_REGION_BY_MAP: Partial<Record<MapId, string>> = {
  pallet: 'pallet',
  centerPallet: 'pallet',
  martPallet: 'pallet',
  lab: 'pallet',
  'pallet-cavern': 'pallet',
  route1: 'route1',
  'route1-meadow': 'route1',
  'route1-grove': 'route1',
  'route1-hill': 'route1',
  'route1-north': 'route1',
  viridian: 'viridian',
  centerViridian: 'viridian',
  martViridian: 'viridian',
  'viridian-cavern': 'viridian',
  route2: 'route2',
  'route2-grove': 'route2',
  forest: 'forest',
  'forest-deep': 'forest',
  'forest-north': 'forest',
  cave: 'cave',
  'cave-depths-1': 'cave',
  'cave-depths-2': 'cave',
  'cave-core': 'cave',
  'pewter-mine': 'pewter',
  pewter: 'pewter',
  centerPewter: 'pewter',
  martPewter: 'pewter',
  gym: 'gym'
};

const kantoPropList = (
  items: Array<[symbol: string, x: number, y: number, scale: number, rotate?: number]>
): string => items
  .map(([symbol, x, y, scale, rotate = 0]) =>
    `<use href="#${symbol}" transform="translate(${x} ${y}) rotate(${rotate}) scale(${scale})"/>`)
  .join('');

const kantoMapScenery = (): string => {
  const pines: Array<[string, number, number, number, number?]> = [
    ['map-pine', 592, 126, 0.58, -4],
    ['map-pine', 616, 96, 0.64, 3],
    ['map-pine', 642, 110, 0.55, -3],
    ['map-pine', 668, 93, 0.66, 4],
    ['map-pine', 691, 122, 0.6, -2],
    ['map-pine', 716, 99, 0.54, 3],
    ['map-pine', 604, 159, 0.44, 4],
    ['map-pine', 628, 174, 0.4, -5],
    ['map-pine', 684, 161, 0.47, 2],
    ['map-pine', 713, 143, 0.43, -3],
    ['map-pine', 238, 128, 0.44, -2],
    ['map-pine', 286, 102, 0.4, 3],
    ['map-pine', 356, 97, 0.38, -3],
    ['map-pine', 508, 104, 0.39, 2],
    ['map-pine', 846, 102, 0.38, -4],
    ['map-pine', 914, 123, 0.36, 3],
    ['map-pine', 592, 332, 0.42, 2],
    ['map-pine', 744, 352, 0.4, -3]
  ];
  const trees: Array<[string, number, number, number, number?]> = [
    ['map-tree', 121, 286, 0.48, -3],
    ['map-tree', 266, 224, 0.42, 2],
    ['map-tree', 342, 229, 0.42, -2],
    ['map-tree', 360, 326, 0.46, 3],
    ['map-tree', 478, 286, 0.43, -3],
    ['map-tree', 568, 239, 0.4, 2],
    ['map-tree', 720, 232, 0.4, -2],
    ['map-tree', 800, 264, 0.46, 3],
    ['map-tree', 873, 300, 0.44, -2],
    ['map-tree', 778, 345, 0.42, 1],
    ['map-tree', 648, 356, 0.44, -3],
    ['map-tree', 496, 360, 0.42, 2],
    ['map-tree', 411, 370, 0.42, -2],
    ['map-tree', 224, 246, 0.38, 3],
    ['map-tree', 194, 292, 0.38, -1],
    ['map-tree', 242, 369, 0.36, 1],
    ['map-tree', 526, 402, 0.34, -2]
  ];
  const groundCover: Array<[string, number, number, number, number?]> = [
    ['map-bush', 133, 248, 0.6, 0],
    ['map-bush', 214, 205, 0.55, 0],
    ['map-bush', 324, 206, 0.56, 0],
    ['map-bush', 386, 166, 0.5, 0],
    ['map-bush', 458, 298, 0.56, 0],
    ['map-bush', 564, 286, 0.55, 0],
    ['map-bush', 754, 210, 0.5, 0],
    ['map-bush', 842, 240, 0.55, 0],
    ['map-bush', 768, 310, 0.5, 0],
    ['map-bush', 604, 392, 0.5, 0],
    ['map-grass', 238, 180, 0.62, 0],
    ['map-grass', 330, 304, 0.58, 0],
    ['map-grass', 382, 292, 0.54, 0],
    ['map-grass', 486, 346, 0.55, 0],
    ['map-grass', 566, 360, 0.53, 0],
    ['map-grass', 692, 286, 0.58, 0],
    ['map-grass', 826, 342, 0.52, 0],
    ['map-flower', 148, 304, 0.7, 0],
    ['map-flower', 166, 318, 0.55, 0],
    ['map-flower', 224, 286, 0.65, 0],
    ['map-flower', 380, 216, 0.58, 0],
    ['map-flower', 470, 214, 0.62, 0],
    ['map-flower', 558, 192, 0.58, 0],
    ['map-flower', 676, 214, 0.6, 0],
    ['map-flower', 814, 222, 0.6, 0],
    ['map-flower', 884, 242, 0.58, 0],
    ['map-flower', 898, 328, 0.56, 0]
  ];
  const buildings: Array<[string, number, number, number, number?]> = [
    ['map-house-red', 151, 356, 0.58, -2],
    ['map-lab', 205, 360, 0.58, 2],
    ['map-windmill', 255, 272, 0.62, 0],
    ['map-house-red', 318, 328, 0.5, 2],
    ['map-tower', 400, 184, 0.66, -2],
    ['map-house-red', 397, 249, 0.55, 1],
    ['map-house-blue', 463, 247, 0.6, -1],
    ['map-pagoda', 548, 145, 0.58, 0],
    ['map-house-blue', 487, 186, 0.47, 2],
    ['map-mountain', 774, 109, 0.45, 0],
    ['map-mountain', 728, 102, 0.34, 0],
    ['map-mountain', 814, 106, 0.33, 0],
    ['map-museum', 840, 134, 0.58, -1],
    ['map-house-stone', 864, 187, 0.54, 1],
    ['map-gym', 918, 180, 0.62, 0],
    ['map-house-red', 880, 219, 0.45, -2]
  ];

  return `
    <g class="kanto-scenery">
      <path d="${KANTO_LAND_PATH}" fill="#173a41" opacity="0.3" transform="translate(8 12)"/>
      <path d="${KANTO_LAND_PATH}" fill="#f3dfa4" stroke="#203a35" stroke-width="9" stroke-linejoin="round"/>
      <path d="${KANTO_LAND_PATH}" fill="url(#map-land)" stroke="#dcb970" stroke-width="4" transform="translate(550 252) scale(0.965) translate(-550 -252)"/>
      <g clip-path="url(#map-land-clip)">
        <rect width="1200" height="500" fill="url(#map-dots)" opacity="0.85"/>
        <path d="M118 272 C 174 238 228 244 274 274 C 236 296 166 302 118 272 Z" fill="#d7d67e" opacity="0.48"/>
        <path d="M354 246 C 392 222 448 228 492 262 C 440 278 386 278 354 246 Z" fill="#d7d67e" opacity="0.42"/>
        <path d="M702 276 C 770 246 846 260 894 304 C 822 326 742 318 702 276 Z" fill="#89bd6b" opacity="0.55"/>
        <path d="M512 80 C 566 62 640 68 692 96 C 652 116 564 114 512 80 Z" fill="#75ae65" opacity="0.48"/>
      </g>
      <g class="kanto-pond">
        <ellipse cx="568" cy="106" rx="52" ry="21" fill="#1e4750" opacity="0.26" transform="translate(3 5)"/>
        <ellipse cx="568" cy="106" rx="52" ry="21" fill="url(#map-river)" stroke="#203a35" stroke-width="4"/>
        <path d="M532 104 q12 -8 24 0 M560 114 q12 -8 24 0 M590 101 q9 -7 18 -1" fill="none" stroke="#d5f7f1" stroke-width="2.5" stroke-linecap="round" opacity="0.82"/>
      </g>
      <g class="kanto-fields" opacity="0.76">
        <path d="M124 320 l57 -15 l7 25 l-57 15 z" fill="#dcd688" stroke="#6f9a5c" stroke-width="2.2" stroke-dasharray="4 4"/>
        <path d="M337 261 l65 -16 l7 27 l-65 16 z" fill="#e0d98e" stroke="#6f9a5c" stroke-width="2.2" stroke-dasharray="4 4"/>
        <path d="M776 235 l54 3 l-3 25 l-54 -3 z" fill="#dcd688" stroke="#6f9a5c" stroke-width="2.2" stroke-dasharray="4 4"/>
      </g>
      <g class="kanto-buildings">${kantoPropList(buildings)}</g>
      <g class="kanto-trees">${kantoPropList(pines)}${kantoPropList(trees)}</g>
      <g class="kanto-ground-cover">${kantoPropList(groundCover)}</g>
    </g>
  `;
};

const kantoMapNodes = (stages: KantoMapStage[], currentRegion: string): string => {
  const nextStage = stages.find((stage) => !stage.done)?.id ?? '';
  return stages.map((stage, index) => {
    const layout = KANTO_STAGE_LAYOUT[stage.id] ?? { x: 600, y: 250, labelDy: 42 };
    const isCurrent = stage.id === currentRegion;
    const isNext = stage.id === nextStage;
    const labelWidth = Math.max(50, stage.label.length * 15 + 22);
    const stateClass = `${stage.done ? 'done' : 'pending'} ${isCurrent ? 'current' : ''} ${isNext && !isCurrent ? 'next' : ''}`.trim();
    return `
      <g class="kanto-stage ${stateClass}" transform="translate(${layout.x} ${layout.y})">
        ${isCurrent ? '<circle class="stage-pulse" cy="-9" r="28"/><circle class="stage-pulse stage-pulse-delay" cy="-9" r="28"/>' : ''}
        ${isNext && !isCurrent ? '<circle class="stage-next-ring" cy="-9" r="25"/>' : ''}
        <ellipse class="stage-shadow" cx="0" cy="22" rx="19" ry="6"/>
        <path class="stage-pin" d="M0 25 C-11 13 -22 4 -22 -9 A22 22 0 1 1 22 -9 C22 4 11 13 0 25 Z"/>
        <circle class="stage-core" cy="-9" r="13"/>
        <text class="stage-index" y="-4.5" text-anchor="middle">${stage.done ? '✓' : index + 1}</text>
        <g class="kanto-stage-label" transform="translate(0 ${layout.labelDy})">
          <rect x="${-labelWidth / 2}" y="-12" width="${labelWidth}" height="24" rx="12"/>
          <text y="5" text-anchor="middle">${escapeHtml(stage.label)}</text>
        </g>
      </g>
    `;
  }).join('');
};

const renderKantoMapSvg = (
  stages: KantoMapStage[],
  currentRegion: string,
  worldTeleportUnlocked: boolean
): string => `
  <svg class="kanto-map-svg" viewBox="0 0 1200 500" preserveAspectRatio="xMidYMid meet" role="img" aria-labelledby="kanto-map-title kanto-map-desc">
    <title id="kanto-map-title">关都冒险航图</title>
    <desc id="kanto-map-desc">从真新镇出发，经 1 号道路、常磐市、2 号道路、常磐森林、月见山洞窟到尼比市与尼比道馆的手绘路线图。</desc>
    ${KANTO_MAP_DEFS}
    ${KANTO_MAP_BUILDINGS}
    <defs>
      <clipPath id="map-land-clip"><path d="${KANTO_LAND_PATH}"/></clipPath>
    </defs>
    ${KANTO_MAP_BACKDROP}
    ${kantoMapScenery()}
    <g class="kanto-roads">
      <path d="${KANTO_ROAD_PATH}" fill="none" stroke="#203a35" stroke-width="17" stroke-linecap="round" opacity="0.18" transform="translate(3 5)"/>
      <path d="${KANTO_ROAD_PATH}" fill="none" stroke="#f3dfa9" stroke-width="14" stroke-linecap="round"/>
      <path d="${KANTO_ROAD_PATH}" fill="none" stroke="#d5ad67" stroke-width="8" stroke-linecap="round" stroke-dasharray="1 13"/>
      <path d="${KANTO_ROAD_PATH}" fill="none" stroke="#fff4d8" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="2 15"/>
    </g>
    <g class="kanto-astral ${worldTeleportUnlocked ? 'unlocked' : 'locked'}">
      <path class="astral-route-shadow" d="${KANTO_ASTRAL_ROUTE_PATH}" fill="none" stroke="#16333e" stroke-width="11" stroke-linecap="round" opacity="0.28" transform="translate(4 6)"/>
      <path class="astral-route-glow" d="${KANTO_ASTRAL_ROUTE_PATH}" fill="none" stroke="#8defff" stroke-width="12" stroke-linecap="round"/>
      <path class="astral-route" d="${KANTO_ASTRAL_ROUTE_PATH}" fill="none" stroke="#fff0a8" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="3 16"/>
      <g class="astral-stars">
        <path d="m990 286 4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4z"/>
        <path d="m1052 218 3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z"/>
        <path d="m1018 354 2.6 6.5 6.5 2.6 -6.5 2.6 -2.6 6.5 -2.6 -6.5 -6.5 -2.6 6.5 -2.6z"/>
      </g>
    </g>
    <g class="astral-gate ${worldTeleportUnlocked ? 'unlocked' : 'locked'}" transform="translate(312 368)">
      <circle class="gate-halo" r="34"/>
      <circle class="gate-ring" r="24"/>
      <circle class="gate-ring-inner" r="16"/>
      <path class="gate-ticks" d="M0 -32 V-24 M0 24 V32 M-32 0 H-24 M24 0 H32 M-22 -22 l6 6 M16 16 l6 6 M22 -22 l-6 6 M-16 16 l-6 6"/>
      ${worldTeleportUnlocked
        ? '<path class="gate-star" d="m0 -13 4 8.5 9.5 1.4 -6.8 6.6 1.6 9.5 -8.3 -4.4 -8.3 4.4 1.6 -9.5 -6.8 -6.6 9.5 -1.4z"/>'
        : '<path class="gate-lock" d="M-6 -2 V-7 a6 6 0 0 1 12 0 V-2 M-8 -2 H8 V10 H-8 Z"/>'}
      <g class="gate-label" transform="translate(0 35)">
        <rect x="-37" y="-12" width="74" height="24" rx="12"/>
        <text y="5" text-anchor="middle">星界装置</text>
      </g>
    </g>
    ${kantoMapNodes(stages, currentRegion)}
    <g class="map-foreground-clouds">
      <g transform="translate(462 443)"><g class="map-cloud"><use href="#map-cloud" transform="scale(0.52)"/></g></g>
      <g transform="translate(258 61)"><g class="map-cloud"><use href="#map-cloud" transform="scale(0.48)"/></g></g>
    </g>
  </svg>
`;

const coverMotifSvg = (theme: TextbookCoverTheme): string => {
  const accent = theme.accent;
  const light = '#ffffff';
  switch (theme.motif) {
    case 'sunrise':
      return `<circle cx="60" cy="72" r="30" fill="${accent}" opacity="0.95"/><path d="M10 110h100M20 124h80M32 138h56" stroke="${light}" stroke-width="5" stroke-linecap="round" opacity="0.6"/>`;
    case 'wave':
      return `<path d="M0 82c22-20 40 18 62 0s38 18 58 0M0 108c22-20 40 18 62 0s38 18 58 0M0 134c22-20 40 18 62 0s38 18 58 0" fill="none" stroke="${accent}" stroke-width="7" stroke-linecap="round"/>`;
    case 'rings':
      return `<circle cx="60" cy="90" r="42" fill="none" stroke="${accent}" stroke-width="9"/><circle cx="60" cy="90" r="24" fill="none" stroke="${light}" stroke-width="5" opacity="0.65"/><circle cx="60" cy="90" r="8" fill="${light}"/>`;
    case 'peaks':
      return `<path d="m8 142 34-60 21 34 15-24 34 50Z" fill="${accent}" opacity="0.92"/><path d="m42 82 11 18 10-10 12 18-18-1-5-9-10 5Z" fill="${light}" opacity="0.65"/>`;
    case 'orbit':
      return `<ellipse cx="60" cy="92" rx="46" ry="21" transform="rotate(-22 60 92)" fill="none" stroke="${accent}" stroke-width="7"/><circle cx="60" cy="92" r="23" fill="${light}" opacity="0.85"/><circle cx="95" cy="66" r="8" fill="${accent}"/>`;
    case 'grid':
      return `<g fill="none" stroke="${accent}" stroke-width="5" opacity="0.9"><path d="M18 58h84v76H18zM46 58v76M74 58v76M18 83h84M18 108h84"/></g>`;
    case 'spark':
      return `<path d="m60 54 10 28 29 10-29 10-10 29-10-29-29-10 29-10Z" fill="${accent}"/><circle cx="27" cy="58" r="6" fill="${light}" opacity="0.75"/><circle cx="96" cy="128" r="5" fill="${light}" opacity="0.75"/>`;
    case 'blocks':
      return `<g opacity="0.92"><rect x="18" y="64" width="30" height="30" rx="5" fill="${accent}"/><rect x="54" y="64" width="48" height="30" rx="5" fill="${light}" opacity="0.7"/><rect x="18" y="100" width="48" height="30" rx="5" fill="${light}" opacity="0.7"/><rect x="72" y="100" width="30" height="30" rx="5" fill="${accent}"/></g>`;
    case 'book':
    default:
      return `<path d="M14 74c18-8 32-8 46 2 14-10 28-10 46-2v48c-18-8-32-8-46 2-14-10-28-10-46-2V74Z" fill="${light}" opacity="0.82"/><path d="M60 76v48" stroke="${accent}" stroke-width="5"/><path d="M25 90c8-3 15-3 23 1M25 103c8-3 15-3 23 1M72 91c8-4 15-4 23-1M72 104c8-4 15-4 23-1" fill="none" stroke="${theme.primary}" stroke-width="3" stroke-linecap="round" opacity="0.55"/>`;
  }
};

const textbookCoverHtml = (textbook: TextbookDefinition): string => {
  const theme = coverTheme(textbook.id);
  return `
    <div class="textbook-cover" style="--cover-primary:${theme.primary};--cover-secondary:${theme.secondary};--cover-accent:${theme.accent}" aria-hidden="true">
      <span class="textbook-cover-spine"></span>
      <svg class="textbook-cover-art" viewBox="0 0 120 150" focusable="false">${coverMotifSvg(theme)}</svg>
      <span class="textbook-cover-grade">${escapeHtml(textbook.stageLabel ?? '3–6 年级')}</span>
      <span class="textbook-cover-label">${escapeHtml(textbook.shortName)}</span>
    </div>
  `;
};

type UiIconName =
  | 'dex'
  | 'pokedex'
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
  pokedex: '<rect x="4" y="3" width="16" height="18" rx="2.5"/><circle cx="12" cy="10" r="3.5"/><path d="M4 10h4.5M15.5 10H20M8 17h8"/>',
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

const HABITAT_METHOD_LABELS: Record<HabitatMethod, string> = {
  overworld: '陆地',
  water: '水面',
  special: '特殊出现',
  static: '定点',
  gift: '礼物',
  pokeflute: '宝可梦笛子',
  evolution: '进化',
  'special-obtain': '特殊获得'
};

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
  private areaBanner: HTMLElement;
  private modalClose: (() => void) | null = null;
  private worldInteractMode: 'talk' | 'interact' | 'inspect' | null = null;
  private hudBound = false;
  private hudHandlers: WorldControlHandlers | null = null;
  private worldBound = false;
  private worldHandlers: WorldControlHandlers | null = null;
  private toastTimers = new Set<number>();
  private areaBannerTimer: number | null = null;
  private areaBannerMap: MapId | null = null;
  private overlays: OverlayEntry[] = [];
  private overlaySequence = 0;
  private speechToken = 0;
  private speechFailureNotified = false;
  private speechAudio: HTMLAudioElement | null = null;
  private speechRetryCleanup: (() => void) | null = null;
  private speechTimers = new Set<number>();
  private speechSystemCleanup: (() => void) | null = null;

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
    this.areaBanner = document.createElement('div');
    this.areaBanner.id = 'area-banner';
    this.areaBanner.className = 'area-banner';
    this.areaBanner.setAttribute('aria-live', 'polite');
    this.areaBanner.innerHTML = `
      <span class="area-banner-kicker">关都 · 第一章</span>
      <strong class="area-banner-title"></strong>
      <span class="area-banner-sub"></span>
    `;
    const shell = document.getElementById('game-shell')!;
    shell.appendChild(this.questionLayer);
    shell.appendChild(this.areaBanner);
    this.syncReducedEffects();
  }

  setGame(game: Phaser.Game): void {
    this.game = game;
  }

  syncSettings(): void {
    this.syncReducedEffects();
  }

  private syncReducedEffects(): void {
    const reduced = state.settings.reducedEffects === true;
    document.documentElement.dataset.reducedEffects = reduced ? 'true' : 'false';
    this.battleUi.dataset.reducedEffects = reduced ? 'true' : 'false';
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

  showTitle(options: TitleOptions): void {
    this.syncReducedEffects();
    this.titleScreen.classList.remove('hidden');
    this.titleScreen.classList.add('show');
    const hasSaveGame = options.players.length > 0;
    this.titleScreen.innerHTML = `
      <div class="title-halftone"></div>
      <div class="title-scene" aria-hidden="true">
        <img class="title-illustration" src="${titleIllustrationDataUri}" alt="" draggable="false" />
        <span class="title-sun-glow"></span>
        <span class="title-sun-rays"></span>
        <span class="title-cloud title-cloud-a"></span>
        <span class="title-cloud title-cloud-b"></span>
        <span class="title-cloud title-cloud-c"></span>
        <span class="title-mist title-mist-a"></span>
        <span class="title-mist title-mist-b"></span>
        <span class="title-fireflies"></span>
        <span class="title-petal title-petal-a"></span>
        <span class="title-petal title-petal-b"></span>
        <span class="title-petal title-petal-c"></span>
      </div>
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
          <span>${ENGLISH58_TEXTBOOK_COUNT} 套官网教材 · ${ENGLISH58_BOOK_COUNT} 册</span>
          <span>多选 · 主教材优先</span>
          <span>${ENGLISH58_UNIQUE_WORD_COUNT} 个去重词条</span>
          <span>${ENGLISH58_UNIT_COUNT} 个单元</span>
          <span>多玩家独立存档</span>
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
      this.showPlayerList(options);
    });
    document.getElementById('title-new')?.addEventListener('click', () => {
      this.showPlayerNameEntry(options.onNew);
    });
  }

  private showPlayerNameEntry(
    onNew: (name: string, character: PlayerCharacter, selection: TextbookSelection) => string | null,
    initialName = '',
    initialError = ''
  ): void {
    this.titleScreen.classList.add('hidden');
    this.openModal(`
      <div class="modal-kicker">新的冒险</div>
      <h2 class="modal-title">训练家，你叫什么名字？</h2>
      <p class="modal-subtitle">输入玩家名称后选择主人公。每位玩家都有独立存档，队伍、背包、地图进度和单词记录互不影响。</p>
      <form class="player-name-form" id="player-name-form" novalidate>
        <label class="player-name-label" for="player-name-input">玩家名称</label>
        <input class="player-name-input" id="player-name-input" name="player-name" type="text" maxlength="24" autocomplete="off" enterkeyhint="done" placeholder="例如：小明" value="${escapeHtml(initialName)}" aria-describedby="player-name-hint player-name-error" />
        <p class="player-name-hint" id="player-name-hint">最多 ${PLAYER_NAME_MAX_LENGTH} 个字符，名称不能与已有玩家重复。</p>
        <p class="player-name-error" id="player-name-error" role="alert"${initialError ? '' : ' hidden'}>${escapeHtml(initialError)}</p>
        <div class="player-name-actions">
          <button class="comic-button primary" id="confirm-player-name" type="submit">下一步：选择主人公</button>
          <button class="comic-button" id="cancel-player-name" type="button">返回标题</button>
        </div>
      </form>
    `, { onClose: () => this.titleScreen.classList.remove('hidden') });
    const form = this.modalLayer.querySelector<HTMLFormElement>('#player-name-form');
    const input = this.modalLayer.querySelector<HTMLInputElement>('#player-name-input');
    const errorElement = this.modalLayer.querySelector<HTMLElement>('#player-name-error');
    const showError = (message: string): void => {
      if (!errorElement) return;
      errorElement.textContent = message;
      errorElement.hidden = !message;
    };
    input?.addEventListener('input', () => {
      if (!errorElement?.hidden) showError('');
    });
    form?.addEventListener('submit', (event) => {
      event.preventDefault();
      const rawName = input?.value ?? '';
      const error = validatePlayerName(rawName);
      if (error) {
        showError(error);
        input?.focus();
        return;
      }
      const name = normalizePlayerName(rawName);
      this.closeModal();
      this.showCharacterChoice(name, onNew, () => {
        this.showPlayerNameEntry(onNew, name);
      });
    });
    this.modalLayer.querySelector('#cancel-player-name')?.addEventListener('click', () => {
      this.modalClose?.();
    });
  }

  private showPlayerList(options: TitleOptions): void {
    const players = options.players;
    if (players.length === 0) {
      this.showPlayerNameEntry(options.onNew);
      return;
    }
    this.titleScreen.classList.add('hidden');
    this.openModal(`
      <div class="modal-kicker">继续冒险</div>
      <h2 class="modal-title">选择要继续的玩家</h2>
      <p class="modal-subtitle">每位玩家都有独立的队伍、背包、金币、地图进度、剧情与单词掌握记录。选择一名玩家继续冒险。</p>
      <div class="player-list" id="player-list">
        ${players.map((player) => {
          const hero = HERO_CHOICES.find((character) => character.id === player.playerCharacter);
          const mapName = MAPS[player.currentMap as MapId]?.name ?? player.currentMap;
          const savedAt = formatSavedAt(player.savedAt);
          return `
            <button class="player-profile-card" type="button" data-player-id="${escapeHtml(player.id)}" data-player-name="${escapeHtml(player.name)}" aria-label="${escapeHtml(`继续玩家 ${player.name}`)}">
              <span class="player-profile-avatar">${trainerImage(hero?.trainer ?? 'red', 'player-profile-avatar-img')}</span>
              <span class="player-profile-main">
                <span class="player-profile-name">${escapeHtml(player.name)}</span>
                <span class="player-profile-map">${escapeHtml(mapName)} · ${escapeHtml(hero?.name ?? '小智')}</span>
                <span class="player-profile-stats">${player.badges} 枚徽章 · ${player.partyCount} 只同行宝可梦 · ${player.learnedCount} 个已掌握单词</span>
                <span class="player-profile-saved">上次保存：${escapeHtml(savedAt)}</span>
              </span>
              <span class="player-profile-go">继续 →</span>
            </button>
          `;
        }).join('')}
      </div>
      <p class="player-name-error player-list-error" id="player-select-error" role="alert" hidden></p>
      <div class="player-list-actions">
        <button class="comic-button" id="player-list-new" type="button">创建新玩家</button>
        <button class="comic-button" id="player-list-cancel" type="button">返回标题</button>
      </div>
    `, { wide: players.length >= 2, onClose: () => this.titleScreen.classList.remove('hidden') });
    const errorElement = this.modalLayer.querySelector<HTMLElement>('#player-select-error');
    const showError = (message: string): void => {
      if (!errorElement) return;
      errorElement.textContent = message;
      errorElement.hidden = !message;
    };
    this.modalLayer.querySelectorAll<HTMLButtonElement>('.player-profile-card').forEach((button) => {
      button.addEventListener('click', () => {
        const playerId = button.dataset.playerId;
        if (!playerId) return;
        const error = options.onContinue(playerId);
        if (error) {
          showError(error);
          return;
        }
        this.closeModal();
        this.hideTitle();
      });
    });
    this.modalLayer.querySelector('#player-list-new')?.addEventListener('click', () => {
      this.closeModal();
      this.showPlayerNameEntry(options.onNew);
    });
    this.modalLayer.querySelector('#player-list-cancel')?.addEventListener('click', () => {
      this.modalClose?.();
    });
  }

  showCharacterChoice(
    playerName: string,
    onNew: (name: string, character: PlayerCharacter, selection: TextbookSelection) => string | null,
    onBack?: () => void
  ): void {
    this.titleScreen.classList.add('hidden');
    this.openModal(`
      <div class="modal-kicker">选择主人公</div>
      <h2 class="modal-title">你想和谁一起冒险？</h2>
      <p class="modal-subtitle">玩家「${escapeHtml(playerName)}」将开始一段全新的冒险。每位主人公都能体验完整剧情，选择后会自动保存。</p>
      <div class="hero-grid">
        ${HERO_CHOICES.map((character) => `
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
      <div class="hero-footer">
        <span>当前玩家：<b>${escapeHtml(playerName)}</b></span>
        <button class="comic-button" id="edit-player-name" type="button">修改名称</button>
      </div>
    `, { wide: true, onClose: () => this.titleScreen.classList.remove('hidden') });
    this.modalLayer.querySelectorAll<HTMLButtonElement>('.pick-hero').forEach((button) => {
      button.addEventListener('click', () => {
        const character = button.dataset.character as PlayerCharacter;
        this.closeModal();
        this.showTextbookSelection(playerName, character, onNew, () => this.showCharacterChoice(playerName, onNew, onBack));
      });
    });
    this.modalLayer.querySelector('#edit-player-name')?.addEventListener('click', () => {
      if (onBack) {
        this.closeModal();
        onBack();
      }
    });
  }

  private showTextbookSelection(
    playerName: string,
    character: PlayerCharacter,
    onNew: (name: string, character: PlayerCharacter, selection: TextbookSelection) => string | null,
    onBack?: () => void
  ): void {
    this.titleScreen.classList.add('hidden');
    let selection = normalizeTextbookSelection(DEFAULT_CHOOSER_SELECTION);
    const hero = HERO_CHOICES.find((entry) => entry.id === character);
    this.openModal(`
      <div class="modal-kicker">选择教材</div>
      <h2 class="modal-title">选择要学习的教材</h2>
      <p class="modal-subtitle">收录 english58.com 的小学、初中、高中英语教材，并保留旧外研社兼容课程。可多选并指定一本主教材，游戏出词会优先使用主教材，再依次加入其他已选教材；每位玩家的选择与进度彼此隔离。</p>
      <div class="textbook-selection-toolbar">
        <div class="textbook-selection-summary" id="textbook-selection-summary"></div>
        <span class="textbook-selection-legend"><i class="legend-selected"></i>已选 <i class="legend-main"></i>主教材</span>
      </div>
      <div class="textbook-selection-grid" role="group" aria-label="教材列表">
        ${TEXTBOOK_CHOOSER_LIST.map((textbook) => `
          <article class="textbook-card" data-textbook-id="${escapeHtml(textbook.id)}">
            ${textbookCoverHtml(textbook)}
            <div class="textbook-copy">
              <div class="textbook-card-head">
                <h3>${escapeHtml(textbook.name)}</h3>
                <span class="textbook-word-count">${textbook.uniqueWordCount ?? textbook.wordCount} 词</span>
              </div>
              <p>${escapeHtml(textbook.description)}</p>
              <div class="textbook-card-actions">
                <button class="textbook-toggle" type="button" data-textbook-toggle="${escapeHtml(textbook.id)}" aria-pressed="false">选择教材</button>
                <button class="textbook-main" type="button" data-main-textbook="${escapeHtml(textbook.id)}" aria-pressed="false">设为主教材</button>
              </div>
            </div>
          </article>
        `).join('')}
      </div>
      <p class="player-name-error textbook-selection-error" id="textbook-selection-error" role="alert" hidden></p>
      <div class="textbook-selection-footer">
        <div class="textbook-selection-player">
          <span>当前玩家</span>
          <b>${escapeHtml(playerName)}</b>
          <small>${escapeHtml(hero?.name ?? '训练家')}</small>
        </div>
        <div class="textbook-selection-actions">
          <button class="comic-button" id="back-to-heroes" type="button">上一步</button>
          <button class="comic-button primary" id="confirm-textbooks" type="button">开始冒险</button>
        </div>
      </div>
    `, {
      wide: true,
      onClose: () => this.titleScreen.classList.remove('hidden'),
      closeLabel: '取消并返回标题'
    });
    const errorElement = this.modalLayer.querySelector<HTMLElement>('#textbook-selection-error');
    const summaryElement = this.modalLayer.querySelector<HTMLElement>('#textbook-selection-summary');
    const showError = (message: string): void => {
      if (!errorElement) return;
      errorElement.textContent = message;
      errorElement.hidden = !message;
    };
    const renderSelection = (): void => {
      this.modalLayer.querySelectorAll<HTMLElement>('.textbook-card').forEach((card) => {
        const textbookId = card.dataset.textbookId;
        if (!textbookId) return;
        const selected = selection.selectedTextbookIds.includes(textbookId);
        const main = selection.mainTextbookId === textbookId;
        card.classList.toggle('is-selected', selected);
        card.classList.toggle('is-main', main);
        const toggle = card.querySelector<HTMLButtonElement>('[data-textbook-toggle]');
        const mainButton = card.querySelector<HTMLButtonElement>('[data-main-textbook]');
        if (toggle) {
          toggle.textContent = selected ? '已选教材' : '选择教材';
          toggle.classList.toggle('is-active', selected);
          toggle.setAttribute('aria-pressed', String(selected));
        }
        if (mainButton) {
          mainButton.textContent = main ? '主教材' : '设为主教材';
          mainButton.classList.toggle('is-active', main);
          mainButton.setAttribute('aria-pressed', String(main));
        }
      });
      if (summaryElement) {
        const mainTextbook = getTextbookById(selection.mainTextbookId);
        const selectedTextbooks = getSelectedTextbookIds(selection)
          .map((id) => getTextbookById(id)?.shortName ?? id);
        summaryElement.innerHTML = selection.selectedTextbookIds.length === 0
          ? '<b>尚未选择教材</b><span>请至少选择一本教材</span>'
          : `<b>已选 ${selection.selectedTextbookIds.length} 套 · 共 ${getSelectedWordCount(selection)} 个词</b><span>主教材：${escapeHtml(mainTextbook?.name ?? '未指定')}</span><span class="textbook-order">${escapeHtml(selectedTextbooks.join(' → '))}</span>`;
      }
    };
    this.modalLayer.querySelectorAll<HTMLButtonElement>('[data-textbook-toggle]').forEach((button) => {
      button.addEventListener('click', () => {
        const textbookId = button.dataset.textbookToggle;
        if (!textbookId) return;
        showError('');
        const selected = selection.selectedTextbookIds.includes(textbookId);
        if (selected) {
          selection = {
            selectedTextbookIds: selection.selectedTextbookIds.filter((id) => id !== textbookId),
            mainTextbookId: selection.mainTextbookId === textbookId
              ? selection.selectedTextbookIds.find((id) => id !== textbookId) ?? ''
              : selection.mainTextbookId
          };
        } else {
          selection = {
            selectedTextbookIds: [...selection.selectedTextbookIds, textbookId],
            mainTextbookId: selection.mainTextbookId || textbookId
          };
        }
        renderSelection();
      });
    });
    this.modalLayer.querySelectorAll<HTMLButtonElement>('[data-main-textbook]').forEach((button) => {
      button.addEventListener('click', () => {
        const textbookId = button.dataset.mainTextbook;
        if (!textbookId) return;
        showError('');
        selection = {
          selectedTextbookIds: selection.selectedTextbookIds.includes(textbookId)
            ? selection.selectedTextbookIds
            : [...selection.selectedTextbookIds, textbookId],
          mainTextbookId: textbookId
        };
        renderSelection();
      });
    });
    this.modalLayer.querySelector('#back-to-heroes')?.addEventListener('click', () => {
      this.closeModal();
      onBack?.();
    });
    this.modalLayer.querySelector('#confirm-textbooks')?.addEventListener('click', () => {
      const validationError = validateTextbookSelection(selection);
      if (validationError) {
        showError(validationError);
        return;
      }
      showError('');
      const error = onNew(playerName, character, normalizeTextbookSelection(selection));
      if (error) {
        this.closeModal();
        this.titleScreen.classList.remove('hidden');
        this.showPlayerNameEntry(onNew, playerName, error);
        return;
      }
      this.closeModal();
      this.hideTitle();
    });
    renderSelection();
  }

  hideTitle(): void {
    this.titleScreen.classList.add('hidden');
    this.titleScreen.classList.remove('show');
    this.areaBanner.classList.remove('show');
    this.areaBannerMap = null;
    if (this.areaBannerTimer !== null) {
      window.clearTimeout(this.areaBannerTimer);
      this.areaBannerTimer = null;
    }
  }

  showHUD(): void {
    this.hud.classList.remove('hidden');
  }

  hideHUD(): void {
    this.hud.classList.add('hidden');
  }

  updateHUD(mapName: string, mapSubtitle: string): void {
    const learned = getLearnedCount();
    const totalWords = getSelectedWordCount(state);
    this.hud.classList.remove('hidden');
    if (!this.hud.querySelector('.hud-location')) {
      this.hud.innerHTML = `
        <div class="hud-location">
          <span class="hud-map"></span>
          <span class="hud-sub"></span>
        </div>
        <div class="hud-stats">
          <span title="探索步数" aria-label="探索步数">${uiIcon('steps')}<b data-hud-stat="steps"></b></span>
          <span title="金币" aria-label="金币">${uiIcon('coin')}<b data-hud-stat="coins"></b></span>
          <span title="单词掌握" aria-label="单词掌握">${uiIcon('dex')}<b data-hud-stat="learned"></b></span>
          <span title="徽章" aria-label="徽章">${uiIcon('badge')}<b data-hud-stat="badges"></b></span>
          <span class="hud-save" title="每次移动、答题和战斗都会自动保存" aria-label="自动保存">${uiIcon('save')}<b>✓</b></span>
        </div>
        <div class="hud-menu">
          <button class="hud-button" data-menu="pokedex" title="宝可梦图鉴" aria-label="宝可梦图鉴">${uiIcon('pokedex')}</button>
          <button class="hud-button" data-menu="dex" title="单词图鉴" aria-label="单词图鉴">${uiIcon('dex')}</button>
          <button class="hud-button" data-menu="party" title="队伍" aria-label="队伍">${uiIcon('party')}</button>
          <button class="hud-button" data-menu="bag" title="背包" aria-label="背包">${uiIcon('bag')}</button>
          <button class="hud-button" data-menu="map" title="冒险地图" aria-label="冒险地图">${uiIcon('map')}</button>
          <button class="hud-button" data-menu="settings" title="设置" aria-label="设置">${uiIcon('settings')}</button>
        </div>
      `;
    }
    const setText = (selector: string, value: string): void => {
      const element = this.hud.querySelector<HTMLElement>(selector);
      if (element) element.textContent = value;
    };
    setText('.hud-map', mapName);
    setText('.hud-sub', mapSubtitle);
    setText('[data-hud-stat="steps"]', String(state.totalSteps));
    setText('[data-hud-stat="coins"]', String(state.coins));
    setText('[data-hud-stat="learned"]', `${learned}/${totalWords}`);
    setText('[data-hud-stat="badges"]', String(state.badges.length));
  }

  bindHUD(handlers: WorldControlHandlers): void {
    this.hudHandlers = handlers;
    if (this.hudBound) return;
    this.hudBound = true;
    this.hud.addEventListener('click', (event) => {
      const target = event.target instanceof Element
        ? event.target.closest<HTMLButtonElement>('[data-menu]')
        : null;
      if (!target || !this.hud.contains(target)) return;
      const action = target.dataset.menu as InputAction | undefined;
      if (action) this.hudHandlers?.onAction(action);
    });
  }

  showWorldControls(handlers: WorldControlHandlers): void {
    this.worldHandlers = handlers;
    this.worldUi.classList.remove('hidden');
    if (this.worldBound && this.worldUi.querySelector('.dpad')) return;
    this.worldUi.innerHTML = `
        <div class="dpad" aria-label="移动方向">
          <button class="dpad-button up" data-dir="up" aria-label="向上">▲</button>
          <button class="dpad-button left" data-dir="left" aria-label="向左">◀</button>
          <button class="dpad-button center" aria-label="互动">${uiIcon('talk')}<small>E</small></button>
          <button class="dpad-button right" data-dir="right" aria-label="向右">▶</button>
          <button class="dpad-button down" data-dir="down" aria-label="向下">▼</button>
        </div>
        <div class="world-hint">方向键 / WASD 移动 · E / 空格互动 · Q 宝可梦图鉴 · Tab 单词图鉴 · P 队伍 · B 背包 · M 地图</div>
        <button class="interact-button" id="interact-button" data-mode="inspect" aria-label="调查" title="调查">
          <span class="interact-icon">${uiIcon('inspect')}</span>
          <small>E</small>
        </button>
      `;
    this.worldBound = true;
    if (this.worldInteractMode === null) this.worldInteractMode = 'inspect';
    this.worldUi.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach((button) => {
      const dir = button.dataset.dir!;
      const step = () => {
        this.worldHandlers?.onAction(`move_${dir}` as InputAction);
      };
      button.addEventListener('click', step);
      button.addEventListener('touchstart', (event) => {
        event.preventDefault();
        step();
      }, { passive: false });
    });
    this.worldUi.querySelector('.dpad-button.center')?.addEventListener('click', () => this.worldHandlers?.onAction('interact'));
    document.getElementById('interact-button')?.addEventListener('click', () => this.worldHandlers?.onAction('interact'));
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

  openModal(content: string, options: { wide?: boolean; onClose?: () => void; closeLabel?: string; className?: string } = {}): void {
    this.closeModal();
    const entry = this.pushOverlay('modal', this.modalLayer);
    this.modalLayer.innerHTML = `
      <div class="modal-backdrop"></div>
      <section class="comic-modal ${options.wide ? 'wide' : ''} ${options.className ?? ''}" role="dialog" aria-modal="true">
        <button class="modal-close" type="button" aria-label="${escapeHtml(options.closeLabel ?? '关闭')}">×</button>
        <div class="modal-content">${content}</div>
      </section>
    `;
    let closing = false;
    let handleKeyDown: ((event: KeyboardEvent) => void) | null = null;
    const close = (notify = true): void => {
      if (closing) return;
      closing = true;
      if (handleKeyDown) document.removeEventListener('keydown', handleKeyDown);
      if (!this.removeOverlay(entry)) return;
      if (notify) audio.playSfx('cancel');
      if (this.modalClose === notifyClose) this.modalClose = null;
      if (notify) options.onClose?.();
    };
    const notifyClose = (): void => close(true);
    entry.close = close;
    this.modalClose = notifyClose;
    audio.playSfx('uiClick');
    handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape' || !this.isTopOverlay(entry)) return;
      event.preventDefault();
      event.stopPropagation();
      close(true);
    };
    document.addEventListener('keydown', handleKeyDown);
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
    const cards = STARTERS
      .map((id) => {
        const species = SPECIES[id];
        return `
          <article class="starter-card ${id}">
            <div class="starter-art">${pokemonImage(id)}</div>
            <div class="starter-head">
              ${typePills(species.types)}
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
      <p class="modal-subtitle">四只宝可梦都拥有四种“单词招式”。正确填写单词，招式才会命中。</p>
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

  showPokemonDex(): void {
    type PokemonDexFilter = 'all' | 'caught' | 'seen' | 'kanto' | 'special';
    const allSpecies = Object.values(SPECIES).sort((a, b) => a.nationalDex - b.nationalDex);
    const caughtIds = new Set(state.caughtSpecies);
    const seenIds = new Set([...state.seenSpecies, ...state.caughtSpecies]);
    const filters: Array<{ id: PokemonDexFilter; label: string }> = [
      { id: 'all', label: '全部' },
      { id: 'caught', label: '已捕获' },
      { id: 'seen', label: '已发现' },
      { id: 'kanto', label: '关都 1–151' },
      { id: 'special', label: '特殊 808–809' }
    ];
    const dexNumber = (value: number): string => `#${String(value).padStart(3, '0')}`;
    const itemsHtml = allSpecies.map((species) => {
      const caught = caughtIds.has(species.id);
      const seen = seenIds.has(species.id);
      const stateClass = caught ? 'is-caught' : seen ? 'is-seen' : '';
      const stateLabel = caught ? '捕获' : seen ? '发现' : '';
      const number = dexNumber(species.nationalDex);
      return `
        <button type="button" class="pokemon-dex-item ${stateClass}" data-species="${escapeHtml(species.id)}" aria-label="${escapeHtml(`No.${species.nationalDex} ${species.name}`)}">
          <span class="pokemon-dex-item-number">${number}</span>
          <span class="pokemon-dex-item-name">${escapeHtml(species.name)}</span>
          <span class="pokemon-dex-item-en">${escapeHtml(species.enName)}</span>
          <span class="pokemon-dex-item-state">${stateLabel}</span>
        </button>
      `;
    }).join('');
    this.openModal(`
      <div class="modal-kicker">宝可梦图鉴 · ${allSpecies.length} 只</div>
      <h2 class="modal-title">关都宝可梦图鉴</h2>
      <p class="modal-subtitle">收录《宝可梦 Let’s Go，皮卡丘！》全部 153 只宝可梦：关都地区 151 只，以及幻之宝可梦美录坦和进化型美录梅塔。属性、招式和出现地均按本作整理。</p>
      <div class="pokemon-dex-toolbar">
        <input class="pokemon-dex-search" data-pokedex-search type="search" placeholder="搜索中文名、英文名或全国图鉴号" aria-label="搜索宝可梦" autocomplete="off" />
        <div class="pokemon-dex-filters" role="group" aria-label="宝可梦图鉴筛选">
          ${filters.map((filter) => `<button type="button" class="pokemon-dex-filter ${filter.id === 'all' ? 'is-active' : ''}" data-pokedex-filter="${filter.id}" aria-pressed="${filter.id === 'all'}">${filter.label}</button>`).join('')}
        </div>
      </div>
      <div class="pokemon-dex-summary">
        <span data-pokedex-progress></span>
        <span data-pokedex-count></span>
      </div>
      <div class="pokemon-dex-layout">
        <div class="pokemon-dex-list" role="list" aria-label="宝可梦列表">${itemsHtml}</div>
        <section class="pokemon-dex-detail" aria-live="polite"></section>
      </div>
    `, { wide: true });

    const searchInput = this.modalLayer.querySelector<HTMLInputElement>('[data-pokedex-search]');
    const countElement = this.modalLayer.querySelector<HTMLElement>('[data-pokedex-count]');
    const progressElement = this.modalLayer.querySelector<HTMLElement>('[data-pokedex-progress]');
    const detailElement = this.modalLayer.querySelector<HTMLElement>('.pokemon-dex-detail');
    const listItems = [...this.modalLayer.querySelectorAll<HTMLButtonElement>('.pokemon-dex-item')];
    const filterButtons = [...this.modalLayer.querySelectorAll<HTMLButtonElement>('[data-pokedex-filter]')];
    if (!searchInput || !countElement || !progressElement || !detailElement) return;

    const caughtCount = allSpecies.filter((species) => caughtIds.has(species.id)).length;
    const seenCount = allSpecies.filter((species) => seenIds.has(species.id)).length;
    progressElement.textContent = `已捕获 ${caughtCount}/${allSpecies.length} · 已发现 ${seenCount}/${allSpecies.length}`;

    let currentFilter: PokemonDexFilter = 'all';
    let selectedSpeciesId: string | null = allSpecies[0]?.id ?? null;

    const renderDetail = (speciesId: string | null): void => {
      for (const item of listItems) {
        item.classList.toggle('is-active', item.dataset.species === speciesId);
      }
      if (!speciesId) {
        detailElement.innerHTML = '<div class="pokemon-dex-empty">没有符合条件的宝可梦，试试其他关键词或筛选。</div>';
        return;
      }
      const species: SpeciesDefinition | undefined = SPECIES[speciesId];
      if (!species) return;
      const caught = caughtIds.has(species.id);
      const seen = caught || seenIds.has(species.id);
      const statusLabel = caught ? '已捕获' : seen ? '已发现' : '未发现';
      const statusClass = caught ? 'is-caught' : seen ? 'is-seen' : 'is-unknown';
      const moveItems = species.moves.map((move) => `
        <span class="pokemon-dex-move">${QUIZ_ICONS[move.quiz]} ${escapeHtml(move.name)}</span>
      `).join('');
      const habitats = species.habitats.map((habitat) => {
        const methods = habitat.methods.map((method) => HABITAT_METHOD_LABELS[method] ?? method).join(' / ');
        const min = habitat.minLevel;
        const max = habitat.maxLevel;
        const levelText = min !== undefined && max !== undefined
          ? (min === max ? `Lv.${min}` : `Lv.${min}–${max}`)
          : min !== undefined
            ? `Lv.${min}+`
            : max !== undefined
              ? `最高 Lv.${max}`
              : '';
        const where = habitat.area ? `${habitat.location} · ${habitat.area}` : habitat.location;
        return `
          <li class="pokemon-dex-habitat">
            <div class="pokemon-dex-habitat-head">
              <b>${escapeHtml(where)}</b>
              <span>${escapeHtml(methods)}${levelText ? ` · ${escapeHtml(levelText)}` : ''}</span>
            </div>
            ${habitat.note ? `<small>${escapeHtml(habitat.note)}</small>` : ''}
          </li>
        `;
      }).join('');
      detailElement.innerHTML = `
        <div class="pokemon-dex-hero">
          <div class="pokemon-dex-art-wrap">${pokemonImage(species.id, 'pokemon-dex-art')}</div>
          <div class="pokemon-dex-heading">
            <span class="pokemon-dex-number">No.${String(species.nationalDex).padStart(3, '0')}</span>
            <h3>${escapeHtml(species.name)}</h3>
            <p class="pokemon-dex-en">${escapeHtml(species.enName)}</p>
            <div class="pokemon-dex-meta">
              ${typePills(species.types)}
              <span class="pokemon-dex-status ${statusClass}">${statusLabel}</span>
            </div>
          </div>
        </div>
        <p class="pokemon-dex-desc">${escapeHtml(species.description)}</p>
        <section class="pokemon-dex-section">
          <h4>单词招式</h4>
          <div class="pokemon-dex-moves">${moveItems}</div>
        </section>
        <section class="pokemon-dex-section">
          <h4>《Let’s Go，皮卡丘！》出现地</h4>
          <ul class="pokemon-dex-habitats">${habitats}</ul>
          ${species.habitatNote ? `<p class="pokemon-dex-note">${escapeHtml(species.habitatNote)}</p>` : ''}
        </section>
        ${species.evolutionText ? `
          <section class="pokemon-dex-section">
            <h4>进化</h4>
            <p class="pokemon-dex-evolution">${escapeHtml(species.evolutionText)}</p>
          </section>
        ` : ''}
      `;
    };

    const applyFilters = (): void => {
      const query = searchInput.value.trim().toLowerCase();
      const digits = query.replace(/^#/, '');
      const visibleIds: string[] = [];
      for (const item of listItems) {
        const speciesId = item.dataset.species ?? '';
        const species = SPECIES[speciesId];
        if (!species) {
          item.classList.add('is-hidden');
          continue;
        }
        let matchesFilter = true;
        if (currentFilter === 'caught') matchesFilter = caughtIds.has(species.id);
        else if (currentFilter === 'seen') matchesFilter = seenIds.has(species.id);
        else if (currentFilter === 'kanto') matchesFilter = species.nationalDex >= 1 && species.nationalDex <= 151;
        else if (currentFilter === 'special') matchesFilter = species.nationalDex >= 808 && species.nationalDex <= 809;
        const dex = String(species.nationalDex);
        const paddedDex = dex.padStart(3, '0');
        const matchesQuery = !query
          || species.name.toLowerCase().includes(query)
          || species.enName.toLowerCase().includes(query)
          || (digits.length > 0 && (dex === digits || paddedDex === digits || dex.includes(digits)));
        const visible = matchesFilter && matchesQuery;
        item.classList.toggle('is-hidden', !visible);
        if (visible) visibleIds.push(species.id);
      }
      countElement.textContent = `显示 ${visibleIds.length}/${allSpecies.length} 只`;
      if (!selectedSpeciesId || !visibleIds.includes(selectedSpeciesId)) {
        selectedSpeciesId = visibleIds[0] ?? null;
      }
      renderDetail(selectedSpeciesId);
    };

    searchInput.addEventListener('input', applyFilters);
    for (const button of filterButtons) {
      button.addEventListener('click', () => {
        const nextFilter = button.dataset.pokedexFilter as PokemonDexFilter | undefined;
        if (!nextFilter) return;
        currentFilter = nextFilter;
        for (const candidate of filterButtons) {
          const active = candidate === button;
          candidate.classList.toggle('is-active', active);
          candidate.setAttribute('aria-pressed', String(active));
        }
        applyFilters();
      });
    }
    for (const item of listItems) {
      item.addEventListener('click', () => {
        const speciesId = item.dataset.species;
        if (!speciesId) return;
        selectedSpeciesId = speciesId;
        renderDetail(speciesId);
      });
    }
    applyFilters();
  }

  showDex(): void {
    const learned = getLearnedCount();
    const totalWords = getSelectedWordCount(state);
    const selectedIds = getSelectedTextbookIds(state);
    const sections = selectedIds
      .map((textbookId) => {
        const textbook = getTextbookById(textbookId);
        if (!textbook) return '';
        const textbookWords = [...new Set(textbook.books.flatMap((book) => book.wordIds))];
        const textbookLearned = textbookWords.filter((id) => (state.wordProgress[id]?.mastery ?? 0) > 0).length;
        return `
          <section class="dex-book" data-dex-textbook="${escapeHtml(textbook.id)}">
            <div class="dex-book-head">
              <div class="dex-book-title">
                <h3>${escapeHtml(textbook.name)}${textbook.id === state.mainTextbookId && selectedIds.length > 1 ? ' · 主教材' : ''}</h3>
                <p>${textbook.books.length} 册 · ${textbook.uniqueWordCount ?? textbook.wordCount} 词${textbook.source === 'legacy' ? ' · 含本地发音与例句' : textbook.source === 'english58' ? ' · 含部分音标/例句 · 暂无本地发音' : ' · 暂无本地发音与例句'}</p>
              </div>
              <span>${textbookLearned}/${textbookWords.length}</span>
            </div>
            ${textbook.books.map((book) => {
              const bookLearned = book.wordIds.filter((id) => (state.wordProgress[id]?.mastery ?? 0) > 0).length;
              return `
                <section class="dex-section" data-dex-book="${escapeHtml(book.bookLabel)}">
                  <div class="dex-book-subhead">
                    <h3>${escapeHtml(book.bookLabel)}</h3>
                    <span>${bookLearned}/${book.wordIds.length}</span>
                  </div>
                  ${book.groups.map((group) => {
                    const words = group.wordIds.map((id) => getWordById(id)).filter((word): word is WordEntry => Boolean(word));
                    const groupLearned = words.filter((word) => (state.wordProgress[word.id]?.mastery ?? 0) > 0).length;
                    const unitLine = group.unitTitles[1]
                      ? `Unit 1：${group.unitTitles[0]} · Unit 2：${group.unitTitles[1]}`
                      : group.label;
                    return `
                      <section class="dex-section">
                        <div class="dex-section-head">
                          <div>
                            <h3>${escapeHtml(book.bookLabel)} · ${escapeHtml(group.label)}</h3>
                            <p class="dex-units">${escapeHtml(unitLine)}</p>
                          </div>
                          <span>${groupLearned}/${words.length}</span>
                        </div>
                        <div class="dex-grid">
                          ${words.map((word) => {
                            const progress = state.wordProgress[word.id];
                            const canSpeak = canSpeakWord(word);
                            return `
                              <button class="dex-card ${progress?.mastery ? 'learned' : ''} ${canSpeak ? '' : 'no-audio'}" data-word="${escapeHtml(word.id)}" data-has-audio="${canSpeak}" aria-label="${canSpeak ? `播放 ${escapeHtml(word.word)} 的发音` : `${escapeHtml(word.word)}，暂无发音`}" title="${canSpeak ? `播放 ${escapeHtml(word.word)} 的发音` : '当前环境暂不可播放发音'}">
                                ${canSpeak ? `<span class="dex-speak">${uiIcon('speaker')}</span>` : '<span class="dex-no-audio">词</span>'}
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
            }).join('')}
          </section>
        `;
      })
      .join('');
    const mainTextbook = getTextbookById(state.mainTextbookId);
    const totalBooks = getSelectedTextbookIds(state)
      .map((id) => getTextbookById(id)?.books.length ?? 0)
      .reduce((sum, count) => sum + count, 0);
    const hasNewTextbook = selectedIds.some((id) => id !== LEGACY_TEXTBOOK_ID);
    const summary = selectedIds.length === 1 && selectedIds[0] === LEGACY_TEXTBOOK_ID
      ? '按年级、学期和 Module 整理，共 8 册 80 个 Module。点击带喇叭的单词可以听发音，答错会被记入重点复习。'
      : `主教材：${escapeHtml(mainTextbook?.name ?? '未指定')} · 已选 ${selectedIds.length} 套教材、${totalBooks} 册。${hasNewTextbook ? '所选教材部分词条没有本地录音，将优先复用旧外研社同词形音频，其余使用系统英文语音；系统无可用英文语音时听音题会自动降级为看中文写英文。' : ''}`;
    this.openModal(`
      <div class="modal-kicker">单词图鉴 · ${learned}/${totalWords} 已点亮</div>
      <h2 class="modal-title">关都单词图鉴</h2>
      <p class="modal-subtitle">${summary}</p>
      <div class="dex-progress"><i style="width:${totalWords > 0 ? (learned / totalWords) * 100 : 0}%"></i></div>
      <div class="dex-body">${sections}</div>
    `, { wide: true });
    this.modalLayer.querySelectorAll<HTMLButtonElement>('.dex-card').forEach((button) => {
      button.addEventListener('click', () => {
        const wordId = button.dataset.word;
        const word = getWordById(wordId);
        if (word && canSpeakWord(word)) {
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
            ${typePills(species.types)}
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

  showMap(options: {
    destinations?: MapTravelDestination[];
    onTravel?: (mapId: MapId) => void;
    worlds?: WorldTravelDestination[];
    worldTeleportUnlocked?: boolean;
    onTravelWorld?: (worldId: string) => void;
  } = {}): void {
    const destinations = options.destinations ?? [];
    const worlds = options.worlds ?? [];
    const worldTeleportUnlocked = options.worldTeleportUnlocked === true;
    const currentMap = MAPS[state.currentMap] ?? MAPS.pallet;
    const visitedCount = destinations.filter((destination) => destination.unlocked).length;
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
      { id: 'gym', label: '尼比道馆', done: state.badges.includes('boulder') || state.badges.includes('灰色徽章') }
    ];
    const remainingChapters = CURRICULUM_STAGES.filter((chapter) => chapter.id !== 'chapter-1-pewter');
    const ownedBadgeIds = state.badges.map((owned) => LEGACY_BADGE_ALIASES[owned] ?? owned);
    const currentMainline = mainlineByMapId(state.currentMap);
    const currentChapter = currentMainline
      ? CURRICULUM_STAGES.find((chapter) => chapter.order === currentMainline.order)
      : undefined;
    const currentChapterTitle = currentChapter?.title ?? '第一章 · 尼比篇';
    const currentChapterBadge = currentMainline
      ? MAINLINE_BADGES.find((badge) => badge.chapterId === currentMainline.chapterId)
      : undefined;
    const currentChapterDone = Boolean(currentChapterBadge && ownedBadgeIds.includes(currentChapterBadge.id));
    const currentRegion = KANTO_REGION_BY_MAP[state.currentMap] ?? '';
    const completedStages = stages.filter((stage) => stage.done).length;
    const chapterProgress = currentMainline
      ? (currentChapterDone ? '已通关' : '探索中')
      : `${completedStages}<i>/${stages.length}</i>`;
    const routeStages = currentMainline
      ? [
          { id: currentMainline.cityMapId, label: currentMainline.cityName, done: true },
          { id: currentMainline.gymMapId, label: currentMainline.gymTitle, done: currentChapterDone },
          { id: currentMainline.dungeonMapId, label: currentMainline.dungeonName, done: Boolean(state.flags[currentMainline.bossFlag]) }
        ]
      : stages;
    const routeCurrentId = currentMainline
      ? (state.currentMap === currentMainline.gymMapId
          ? currentMainline.gymMapId
          : state.currentMap === currentMainline.dungeonMapId
            ? currentMainline.dungeonMapId
            : currentMainline.cityMapId)
      : currentRegion;
    const routeTitle = currentMainline
      ? `${currentChapterTitle} · 章节路线`
      : '当前可玩 · 第一章 · 尼比篇';
    const mapTip = currentMainline
      ? `当前章节：在${currentMainline.cityName}挑战${currentMainline.gymTitle}，先击败三位训练家再挑战馆主${currentMainline.leader.name}，取得${currentMainline.gymBadgeLabel}后进入${currentMainline.dungeonName}击败${currentMainline.dungeonBossName}。词库收录 ${ENGLISH58_TEXTBOOK_COUNT} 套官网教材（${ENGLISH58_BOOK_COUNT} 册、${ENGLISH58_UNIQUE_WORD_COUNT} 个去重词条）与旧外研社兼容课程，当前冒险使用已选的 ${getSelectedWordCount(state)} 个词；答错不会卡关，宝可梦倒下后会回到最近的中心。`
      : `第一章主线：击败小茂与沿路训练家，调查月见山石板，再战胜三名道馆学徒和小刚。词库收录 ${ENGLISH58_TEXTBOOK_COUNT} 套官网教材（${ENGLISH58_BOOK_COUNT} 册、${ENGLISH58_UNIQUE_WORD_COUNT} 个去重词条）与旧外研社兼容课程，当前冒险使用已选的 ${getSelectedWordCount(state)} 个词；答错不会卡关，宝可梦倒下后会回到最近的中心。`;
    this.openModal(`
      <div class="world-map-modal">
        <header class="map-masthead">
          <div class="map-masthead-copy">
            <span class="map-ribbon"><i aria-hidden="true">✦</i> 冒险航图 <b>·</b> ${escapeHtml(currentChapterTitle)}</span>
            <h2 class="modal-title">关都手绘地图</h2>
            <p class="map-masthead-sub">${currentMainline ? `沿着星辉与海潮，把${escapeHtml(currentMainline.cityName)}的每一步都写进冒险手记。` : '沿着暖风与海潮，把从真新镇出发的每一步都画进冒险手记。'}</p>
          </div>
          <div class="map-masthead-stats">
            <span class="map-stat"><small>当前坐标</small><b>${escapeHtml(currentMap.name)}</b></span>
            <span class="map-stat"><small>${currentMainline ? '章节状态' : '章节进度'}</small><b>${chapterProgress}</b></span>
            <span class="map-wax-seal" aria-hidden="true"><i>★</i></span>
          </div>
        </header>
        <section class="map-scene" aria-label="关都地图">
          <div class="map-current">
            <span class="map-current-pin" aria-hidden="true">◆</span>
            <div class="map-current-copy">
              <small>当前位置 · 正在探索</small>
              <b>${escapeHtml(currentMap.name)}</b>
              <span>${escapeHtml(currentMap.subtitle)}</span>
            </div>
            ${destinations.length > 0 ? `<em>足迹 ${visitedCount}/${destinations.length}</em>` : ''}
          </div>
          <div class="map-paper-frame">
            <span class="map-paper-tape tape-left" aria-hidden="true"></span>
            <span class="map-paper-tape tape-right" aria-hidden="true"></span>
            ${renderKantoMapSvg(stages, currentRegion, worldTeleportUnlocked)}
          </div>
          <div class="map-legend" aria-label="地图图例">
            <span><i class="legend-pin current"></i>当前位置</span>
            <span><i class="legend-pin done"></i>已完成</span>
            <span><i class="legend-pin next"></i>下一站</span>
            <span><i class="legend-trail"></i>冒险路线</span>
            <span><i class="legend-gate ${worldTeleportUnlocked ? 'unlocked' : ''}"></i>星界装置${worldTeleportUnlocked ? '已启动' : '未启动'}</span>
          </div>
        </section>
        <div class="map-ledger">
          <div class="map-ledger-main">
            <section class="map-panel map-panel-quick">
              <div class="map-panel-head">
                <span class="map-panel-index">01</span>
                <h3 class="map-section-title">快速传送</h3>
                <span class="map-panel-rule" aria-hidden="true"></span>
              </div>
              <p class="map-travel-note">只能传送到已经到访的城镇和宝可梦中心；未到访地点会在抵达后解锁，剧情与区域门禁仍然生效。</p>
      ${destinations.length > 0 ? `
        <div class="map-travel-grid">
          ${destinations.map((destination) => {
            const map = MAPS[destination.id];
            const locked = !destination.unlocked;
            const disabled = locked || destination.current;
            const status = destination.current
              ? '当前位置'
              : locked
                ? '尚未到访'
                : '可以传送';
            return `
              <article class="map-travel-card ${destination.current ? 'current' : ''} ${locked ? 'locked' : ''}" data-travel-card="${destination.id}">
                <div class="map-travel-top">
                  <span class="map-travel-icon ${destination.kind === 'center' ? 'center' : 'town'}" aria-hidden="true">${destination.kind === 'center' ? '✚' : '⌂'}</span>
                  <span class="map-travel-kind">${destination.kind === 'center' ? '宝可梦中心' : '城镇'}</span>
                  <span class="map-travel-check" aria-hidden="true">${destination.current ? '●' : locked ? '×' : '◆'}</span>
                </div>
                <div class="map-travel-card-head">
                  <strong>${escapeHtml(destination.label)}</strong>
                </div>
                <small>${locked ? '尚未到访/抵达后解锁' : escapeHtml(map?.subtitle ?? '')}</small>
                <button class="map-travel-button" type="button" data-travel-map="${destination.id}" ${disabled ? 'disabled' : ''}>
                  <span>${destination.current ? '当前位置' : locked ? '尚未到访' : '传送前往'}</span>
                  <i aria-hidden="true">${destination.current ? '●' : locked ? '×' : '➜'}</i>
                </button>
                <span class="map-travel-status">${status}</span>
              </article>
            `;
          }).join('')}
        </div>
      ` : '<div class="map-travel-empty">继续探索后，已到访的城镇和宝可梦中心会出现在这里。</div>'}
            </section>
            <section class="map-panel map-panel-route">
              <div class="map-panel-head">
                <span class="map-panel-index">02</span>
                <h3 class="map-section-title">${escapeHtml(routeTitle)}</h3>
                <span class="map-panel-rule" aria-hidden="true"></span>
              </div>
              <div class="route-map">
                ${routeStages.map((stage, index) => `
                  <div class="route-node ${stage.done ? 'done' : ''} ${stage.id === routeCurrentId ? 'current' : ''}">
                    <span class="route-dot">${stage.done ? '✓' : index + 1}</span>
                    <b>${escapeHtml(stage.label)}</b>
                  </div>
                  ${index < routeStages.length - 1 ? '<span class="route-line"></span>' : ''}
                `).join('')}
              </div>
              <div class="map-subheading">
                <span>后续章节 · 关都道馆之旅</span>
                <small>已全部开放 · 通过星界传送前往对应世界</small>
              </div>
              <div class="chapter-plan">
                ${remainingChapters.map((chapter) => {
                  const badge = MAINLINE_BADGES.find((entry) => entry.chapterId === chapter.id);
                  const done = badge ? ownedBadgeIds.includes(badge.id) : false;
                  const statusLabel = chapter.status === 'planned' ? '待制作' : done ? '已通关' : '已开放';
                  return `
                  <article class="chapter-card ${done ? 'done' : chapter.status === 'planned' ? 'planned' : 'playable'}">
                    <div class="chapter-card-head">
                      <div>
                        <b>${escapeHtml(chapter.title)}</b>
                        <span>${escapeHtml(chapter.bookLabel)}</span>
                      </div>
                      <em>${statusLabel}</em>
                    </div>
                    <p>${chapter.locations.map((location) => escapeHtml(location)).join(' · ')}</p>
                    <small>${escapeHtml(chapter.note)}</small>
                  </article>
                `;
                }).join('')}
              </div>
            </section>
          </div>
          <aside class="map-ledger-side">
            ${worlds.length > 0 ? `
              <section class="map-panel map-panel-world">
                <div class="map-panel-head">
                  <span class="map-panel-index">03</span>
                  <h3 class="map-section-title">星界传送 · 开放世界</h3>
                  <span class="map-panel-rule" aria-hidden="true"></span>
                </div>
                <p class="world-travel-note ${worldTeleportUnlocked ? 'unlocked' : 'locked'}">${worldTeleportUnlocked
                  ? '星界装置已启动。可以传送到各世界入口；上方快速传送仍只开放已到访的城镇和宝可梦中心。'
                  : '世界传送尚未解锁。请先到真新镇右侧调查星界装置并启动它。'}</p>
                <div class="world-travel-grid">
                  ${worlds.map((world, index) => {
                    const locked = !worldTeleportUnlocked;
                    const disabled = locked || world.current;
                    const plannedWorld = world.status === 'planned';
                    const status = locked
                      ? '传送装置尚未启动'
                      : world.current
                        ? '当前世界'
                        : plannedWorld
                          ? '入口可探索，完整主线剧情待制作'
                          : '可以传送';
                    return `
                      <article class="world-travel-card ${world.current ? 'current' : ''} ${locked ? 'locked' : ''} ${plannedWorld ? 'planned' : ''}" data-world-card="${escapeHtml(world.id)}">
                        <div class="world-card-sky" aria-hidden="true">
                          <span class="world-orb orb-${(index % 4) + 1}"><i></i></span>
                          <span class="world-orbit"></span>
                          <span class="world-spark s1"></span>
                          <span class="world-spark s2"></span>
                        </div>
                        <div class="world-travel-card-head">
                          <span class="world-travel-kind">${plannedWorld ? '规划世界' : '可玩世界'}</span>
                          <span class="world-card-state">${locked ? '未启动' : world.current ? '所在' : '开启'}</span>
                        </div>
                        <strong class="world-travel-name">${escapeHtml(world.name)}</strong>
                        <small>${escapeHtml(world.subtitle)}</small>
                        <span class="world-travel-book">${escapeHtml(world.bookLabel)}</span>
                        <button class="world-travel-button" type="button" data-world-travel="${escapeHtml(world.id)}" ${disabled ? 'disabled' : ''}>
                          <span>${locked ? '尚未解锁' : world.current ? '当前世界' : '传送前往'}</span>
                          <i aria-hidden="true">${locked ? '×' : world.current ? '●' : '✦'}</i>
                        </button>
                        <span class="world-travel-status">${status}</span>
                      </article>
                    `;
                  }).join('')}
                </div>
              </section>
            ` : ''}
            <div class="map-tip">
              <span class="map-tip-mark" aria-hidden="true">!</span>
              <p>${escapeHtml(mapTip)}</p>
            </div>
          </aside>
        </div>
      </div>
    `, { wide: true, closeLabel: '关闭地图', className: 'map-modal' });
    this.modalLayer.querySelectorAll<HTMLButtonElement>('[data-travel-map]').forEach((button) => {
      button.addEventListener('click', (event) => {
        event.preventDefault();
        const mapId = button.dataset.travelMap as MapId | undefined;
        if (!mapId || button.disabled) return;
        const destination = destinations.find((entry) => entry.id === mapId);
        if (!destination || !destination.unlocked || destination.current) return;
        this.closeModal();
        options.onTravel?.(mapId);
      });
    });
    this.modalLayer.querySelectorAll<HTMLButtonElement>('[data-world-travel]').forEach((button) => {
      button.addEventListener('click', (event) => {
        event.preventDefault();
        const worldId = button.dataset.worldTravel;
        if (!worldId || button.disabled || !worldTeleportUnlocked) return;
        const world = worlds.find((entry) => entry.id === worldId);
        if (!world || world.current) return;
        this.closeModal();
        options.onTravelWorld?.(worldId);
      });
    });
  }

  showSettings(): void {
    const reduced = state.settings.reducedEffects === true;
    const musicEnabled = state.settings.musicEnabled !== false;
    const musicVolume = Math.round(state.settings.musicVolume * 100);
    const sfxEnabled = state.settings.sfxEnabled !== false;
    const sfxVolume = Math.round(state.settings.sfxVolume * 100);
    const musicTrackNames = Object.values(TRACKS).map((track) => track.title).join('、');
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
            <small>Kevin MacLeod 的现成授权欢快曲目，会随标题、地图和战斗自动切换。</small>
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
      <section class="music-credits" id="music-credits" aria-label="背景音乐署名与许可">
        <div class="music-credits-head">
          <b>背景音乐来源</b>
          <span>${MUSIC_LICENSE.artist} · ${MUSIC_LICENSE.sourceLabel} · ${MUSIC_LICENSE.licenseShort}</span>
        </div>
        <p>背景音乐使用 ${MUSIC_LICENSE.artist} 创作的现成曲目，按 <a href="${MUSIC_LICENSE.licenseUrl}" target="_blank" rel="noopener noreferrer">${MUSIC_LICENSE.licenseName}（${MUSIC_LICENSE.licenseShort}）</a>许可使用。曲库来源：<a href="${MUSIC_LICENSE.catalogUrl}" target="_blank" rel="noopener noreferrer">${MUSIC_LICENSE.sourceLabel}</a>。</p>
        <p class="music-credits-tracks">曲目：${musicTrackNames}</p>
      </section>
      <button class="comic-button primary" id="settings-close" type="button">返回冒险</button>
    `);
    const toggle = document.getElementById('setting-reduced-effects') as HTMLInputElement | null;
    toggle?.addEventListener('change', () => {
      state.settings.reducedEffects = toggle.checked;
      this.syncReducedEffects();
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

  showNurse(onHeal: () => void, onTrainingChanged?: () => void): void {
    let resultMessage = '';
    let resultTone: 'good' | 'bad' = 'good';

    const speciesName = (speciesId: string): string => SPECIES[speciesId]?.name ?? speciesId;

    const describeUpgrade = (result: CenterTrainingSuccess): string => {
      const pokemon = result.growth.pokemon;
      const levelCopy = result.growth.levelsGained > 1
        ? `连升 ${result.growth.levelsGained} 级，达到 Lv.${pokemon.level}`
        : result.growth.levelsGained === 1
          ? `升到了 Lv.${pokemon.level}`
          : `获得了 ${result.growth.xpGained} 经验`;
      const parts = [`${speciesName(result.speciesAfter)} ${levelCopy}！花费 ${result.cost} 金币。`];
      if (result.growth.learnedMoves.length > 0) {
        parts.push(`学会了新招式：${result.growth.learnedMoves.map((move) => move.name).join('、')}！`);
      }
      if (result.growth.evolution) {
        parts.push(`${speciesName(result.growth.evolution.from)} 进化成了 ${speciesName(result.growth.evolution.to)}！`);
      }
      return parts.join(' ');
    };

    const renderTrainingCards = (): string => {
      if (state.party.length === 0) {
        return '<p class="training-empty">队伍里还没有宝可梦。先去选择或收服伙伴，再来进行经验特训吧。</p>';
      }
      return state.party.map((pokemon, index) => {
        const species = speciesOf(pokemon);
        const name = species?.name ?? pokemon.speciesId;
        const maxed = pokemon.level >= 100;
        const xpToNext = maxed ? 0 : xpToNextLevel(pokemon.level);
        const xpNeeded = xpNeededForNextLevel(pokemon);
        const cost = trainingCostForPokemon(pokemon);
        const coinsNeeded = Math.max(0, cost - state.coins);
        const insufficient = !maxed && coinsNeeded > 0;
        const statusClass = maxed ? 'maxed' : insufficient ? 'locked' : 'good';
        const statusText = maxed
          ? '已达最高等级 Lv.100'
          : insufficient
            ? `金币不足，还差 ${coinsNeeded} 金币`
            : `可升级至 Lv.${pokemon.level + 1}`;
        const buttonLabel = maxed
          ? '已满级'
          : insufficient
            ? `金币不足 · 还差 ${coinsNeeded} 金币`
            : `升级到 Lv.${pokemon.level + 1}（${cost} 金币）`;
        const buttonAria = maxed
          ? `${name} 已达最高等级 Lv.100`
          : insufficient
            ? `金币不足，升级 ${name} 还需要 ${coinsNeeded} 金币`
            : `花费 ${cost} 金币将 ${name} 从 Lv.${pokemon.level} 升级到 Lv.${pokemon.level + 1}`;
        return `
          <article class="training-card ${maxed ? 'is-maxed' : insufficient ? 'is-locked' : ''}"
            data-training-pokemon="${index}"
            data-level="${pokemon.level}"
            data-xp="${pokemon.xp ?? 0}"
            data-xp-to-next="${xpToNext}"
            data-hp="${pokemon.hp}"
            data-max-hp="${pokemon.maxHp}"
            data-cost="${cost}"
            aria-label="${escapeHtml(name)} Lv.${pokemon.level} 经验特训">
            <div class="training-card-head">
              ${pokemonImage(pokemon.speciesId, 'training-art')}
              <div class="training-identity">
                <b data-training-name>${escapeHtml(name)}</b>
                <span class="training-level" data-training-level>Lv.${pokemon.level}</span>
              </div>
            </div>
            ${typePills(species.types)}
            <div class="training-stats">
              <span data-training-hp>HP ${pokemon.hp}/${pokemon.maxHp}</span>
              <span data-training-xp>EXP ${pokemon.xp ?? 0}/${maxed ? 'MAX' : xpToNext}</span>
              <span data-training-xp-needed>距离下一级还需 ${xpNeeded} 经验</span>
            </div>
            <div class="mini-hp"><i style="width:${hpPercent(pokemon)}%"></i></div>
            <div class="mini-xp"><i style="width:${xpPercent(pokemon)}%"></i></div>
            <div class="training-cost-row">
              <span>1 金币 = ${TRAINING_XP_PER_COIN} 经验</span>
              <b data-training-cost>${cost} 金币</b>
            </div>
            <div class="training-status ${statusClass}" data-training-status>${statusText}</div>
            <button class="comic-button training-upgrade" type="button"
              data-training-upgrade="${index}"
              aria-label="${escapeHtml(buttonAria)}"
              ${maxed || insufficient ? 'disabled' : ''}>${buttonLabel}</button>
          </article>
        `;
      }).join('');
    };

    const renderTrainingPanel = (): string => `
      <div class="training-head">
        <div>
          <h3 id="training-title">经验特训 · 金币升级</h3>
          <p>
            <span class="training-conversion" data-training-conversion>1 金币 = ${TRAINING_XP_PER_COIN} 经验</span>
            每次特训消耗升至下一级所需金币，直接升 1 级；溢出经验按正常规则结算。
          </p>
        </div>
        <span class="training-coins">当前金币：<b data-training-coins>${state.coins}</b></span>
      </div>
      <div class="training-result" data-training-result data-tone="${resultTone}" role="status" aria-live="polite" tabindex="-1"${resultMessage ? '' : ' hidden'}>${escapeHtml(resultMessage)}</div>
      <div class="training-grid">${renderTrainingCards()}</div>
    `;

    const bindTrainingButtons = (): void => {
      this.modalLayer.querySelectorAll<HTMLButtonElement>('[data-training-upgrade]').forEach((button) => {
        button.addEventListener('click', () => {
          const index = Number(button.dataset.trainingUpgrade);
          if (!Number.isInteger(index)) return;
          const result = upgradePokemonAtCenter(index);
          if (result.ok) {
            audio.playSfx('purchase');
            if (result.growth.levelsGained > 0) audio.playSfx('levelUp');
            resultMessage = describeUpgrade(result);
            resultTone = 'good';
          } else {
            resultMessage = result.reason === 'max-level'
              ? '已达最高等级 Lv.100，无法继续特训。'
              : result.reason === 'insufficient-coins'
                ? `金币不足，还差 ${result.coinsNeeded} 金币。`
                : '未找到该队伍成员。';
            resultTone = 'bad';
          }
          const panelBody = this.modalLayer.querySelector<HTMLElement>('[data-training-body]');
          if (panelBody) {
            panelBody.innerHTML = renderTrainingPanel();
            bindTrainingButtons();
          }
          if (result.ok) {
            onTrainingChanged?.();
            const nextButton = this.modalLayer.querySelector<HTMLButtonElement>(`[data-training-upgrade="${index}"]`);
            if (nextButton && !nextButton.disabled) {
              nextButton.focus({ preventScroll: true });
            } else {
              this.modalLayer.querySelector<HTMLElement>('[data-training-result]')?.focus({ preventScroll: true });
            }
          }
        });
      });
    };

    this.openModal(`
      <div class="modal-kicker">宝可梦中心</div>
      <h2 class="modal-title">乔伊小姐的照料</h2>
      <p class="modal-subtitle">免费恢复全部宝可梦的 HP，也可以用金币为队伍成员安排经验特训。</p>
      <div class="nurse-panel">
        <div class="nurse-heart">♥</div>
        <div><b>全部队伍成员</b><p>HP 将恢复至最大值</p></div>
      </div>
      <button class="comic-button primary" id="heal-confirm">请治疗我的宝可梦</button>
      <section class="training-section" data-training-panel aria-labelledby="training-title">
        <div data-training-body>${renderTrainingPanel()}</div>
      </section>
    `, { wide: true, closeLabel: '关闭宝可梦中心' });
    this.modalLayer.querySelector('#heal-confirm')?.addEventListener('click', () => {
      healParty();
      audio.playSfx('heal');
      this.closeModal();
      onHeal();
    });
    bindTrainingButtons();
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
    const cleared = Boolean(state.flags.gameCleared);
    const ownedIds = state.badges.map((owned) => LEGACY_BADGE_ALIASES[owned] ?? owned);
    const latestBadge = [...ownedIds].reverse().map((id) => badgeById(id)).find((badge) => Boolean(badge));
    const chapter = latestBadge ? mainlineByChapterId(latestBadge.chapterId) : undefined;
    const stage = latestBadge ? CURRICULUM_STAGES.find((entry) => entry.id === latestBadge.chapterId) : undefined;
    const nextChapter = chapter
      ? CHAPTER_MAINLINES.find((entry) => entry.order === chapter.order + 1)
      : undefined;
    const kicker = cleared
      ? '关都冠军 · 通关纪念'
      : latestBadge && latestBadge.id !== 'boulder' && chapter
        ? `第${chapter.order}章完成 · ${chapter.cityName}`
        : '第一章完成';
    const title = cleared
      ? '关都冠军诞生！'
      : latestBadge
        ? `${latestBadge.name} GET!`
        : '灰色徽章 GET!';
    const glyph = cleared ? '★' : latestBadge?.glyph ?? '⬟';
    const copy = cleared
      ? '你通过了全部八座道馆的试炼，在冠军殿堂击败了冠军青绿，又深入星辉秘境解开了最终的守护。关都的单词与宝可梦，都已成为你真正的伙伴。'
      : latestBadge && latestBadge.id === 'boulder'
        ? '你闯过森林训练家的考验，读懂了月见山石板，并在三位学徒之后击败小刚。单词和宝可梦都成为了真正的力量。'
        : latestBadge && chapter
          ? `你在${chapter.cityName}道馆击败了馆主${chapter.leader.name}，赢得了${latestBadge.name}。${stage?.note ?? '单词和宝可梦都成为了真正的力量。'}`
          : '单词和宝可梦都成为了真正的力量。';
    const smallCopy = cleared
      ? '从真新镇到冠军殿堂，关都的冒险已经圆满落幕。你可以继续探索、收服宝可梦，也可以开启新的档案重温旅程。'
      : latestBadge && latestBadge.id === 'boulder'
        ? '火箭队的阴谋还没有结束。华蓝市的水镜洞窟深处，似乎还有新的单词石板……'
        : nextChapter
          ? `下一站：${nextChapter.cityName}。新的道馆与洞窟正在等待着你。`
          : '冠军之路的尽头，还有最后的考验在等待着你。';
    this.openModal(`
      <div class="ending-burst"></div>
      <div class="modal-kicker">${escapeHtml(kicker)}</div>
      <h2 class="ending-title">${escapeHtml(title)}</h2>
      <div class="badge-art">${escapeHtml(glyph)}</div>
      <p class="ending-copy">${escapeHtml(copy)}</p>
      <p class="ending-copy small">${escapeHtml(smallCopy)}</p>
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
    this.syncReducedEffects();
    const rule = view.mode === 'wild'
      ? '野外交战 · 野生宝可梦不能对战，只能投出精灵球收服'
      : view.mode === 'boss'
        ? '副本 Boss 战 · 使用你的队伍，击败守关者'
      : view.mode === 'gym'
        ? '道馆战 · 使用你的队伍，击败馆主全部宝可梦'
        : view.mode === 'rocket'
          ? '火箭队战 · 使用你的队伍，击退对手'
          : '训练家对战 · 使用你的队伍，击败对方全部宝可梦';
    const units = (view.unitTitles ?? [])
      .map(([first, second]) => second ? `${first} / ${second}` : first)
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
          ${typePills(enemySpecies.types)}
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
          ${typePills(playerSpecies.types)}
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
        const canSpeak = canSpeakWord(question.word, speakText);
        const speakingButton = canSpeak
          ? `<button class="speaker-button" id="question-speaker" type="button" aria-label="播放发音" title="播放 ${escapeHtml(question.word.word)} 的发音">${uiIcon('speaker')}</button>`
          : '';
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
          if (canSpeak) ui.speakEnglish(speakText, question.word.id);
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
            ${canSpeak ? `<button class="feedback-speaker icon-only" type="button" aria-label="再次播放发音" title="再次播放 ${escapeHtml(question.word.word)} 的发音">${uiIcon('speaker')}</button>` : ''}
            <button class="comic-button primary icon-only" id="question-continue" type="button" aria-label="${correct ? copy.next : copy.retry}" title="${correct ? copy.next : copy.retry}">${uiIcon('next')}</button>
          `;
          layer.querySelector('.feedback-speaker')?.addEventListener('click', () => ui.speakEnglish(speakText, question.word.id));
          layer.querySelector('#question-continue')?.addEventListener('click', () => {
            finish(correct);
          });
          if (canSpeak) {
            window.setTimeout(() => {
              if (!settled) ui.speakEnglish(speakText, question.word.id);
            }, 120);
          }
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
        const canSpeak = canSpeakWord(word, speakText);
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
            : `<span class="study-phonetic">${canSpeak ? '音标暂未收录，可点喇叭听发音' : '音标暂未收录'}</span>`;
          const example = word.example
            ? `<div class="study-example"><p>${escapeHtml(word.example)}</p>${word.exampleZh ? `<span>${escapeHtml(word.exampleZh)}</span>` : ''}</div>`
            : `<div class="study-example empty"><p>例句暂未收录，${englishClue ? '先记住上面的英文解释。' : '先记住中文意思和词形。'}</p></div>`;
          content = `
            <div class="study-word-card">
              ${canSpeak ? `<button class="speaker-button study-speaker" id="study-speaker" type="button" aria-label="播放发音" title="播放 ${escapeHtml(word.word)} 的发音">${uiIcon('speaker')}</button>` : ''}
              <div class="study-word-main">
                <div class="study-word">${escapeHtml(word.word)}</div>
                <div class="study-word-meta">${phonetic}<span class="study-meaning">${escapeHtml(word.meaning)}</span></div>
              </div>
            </div>
            ${englishClue ? `<div class="study-definition-box"><b>English clue</b><p>${escapeHtml(englishClue)}</p></div>` : ''}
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
      if (
        (question.kind === 'listen' || mode === 'battle' || mode === 'catch') &&
        canSpeakWord(question.word, speakText)
      ) {
        window.setTimeout(() => {
          if (!settled && !answered && layer.querySelector('.question-panel:not(.study-panel)')) {
            ui.speakEnglish(speakText, question.word.id);
          }
        }, 180);
      }
    });
  }

  showAreaBanner(mapId: MapId, name: string, subtitle: string): void {
    if (this.areaBannerMap === mapId) return;
    this.areaBannerMap = mapId;
    const mainline = mainlineByMapId(mapId);
    const stage = mainline ? CURRICULUM_STAGES.find((entry) => entry.order === mainline.order) : undefined;
    const kicker = this.areaBanner.querySelector<HTMLElement>('.area-banner-kicker');
    const title = this.areaBanner.querySelector<HTMLElement>('.area-banner-title');
    const sub = this.areaBanner.querySelector<HTMLElement>('.area-banner-sub');
    if (kicker) kicker.textContent = stage ? `关都 · ${stage.title.split(' · ')[0]}` : '关都 · 第一章';
    if (title) title.textContent = name;
    if (sub) sub.textContent = subtitle;
    if (this.areaBannerTimer !== null) window.clearTimeout(this.areaBannerTimer);
    this.areaBanner.classList.remove('show');
    void this.areaBanner.offsetWidth;
    this.areaBanner.classList.add('show');
    this.areaBannerTimer = window.setTimeout(() => {
      this.areaBanner.classList.remove('show');
      this.areaBannerTimer = null;
    }, 2700);
  }

  showToast(text: string, tone: 'normal' | 'good' | 'warn' = 'normal'): void {
    const duplicate = [...this.toastLayer.querySelectorAll<HTMLElement>('.game-toast')]
      .some((existing) => existing.textContent === text);
    if (duplicate) return;
    const toast = document.createElement('div');
    toast.className = `game-toast ${tone}`;
    toast.textContent = text;
    this.toastLayer.appendChild(toast);
    const schedule = (callback: () => void, delay: number): void => {
      const timer = window.setTimeout(() => {
        this.toastTimers.delete(timer);
        callback();
      }, delay);
      this.toastTimers.add(timer);
    };
    schedule(() => toast.classList.add('show'), 10);
    schedule(() => {
      toast.classList.remove('show');
      schedule(() => toast.remove(), 300);
    }, 2600);
  }

  clearToasts(): void {
    for (const timer of this.toastTimers) window.clearTimeout(timer);
    this.toastTimers.clear();
    this.toastLayer.replaceChildren();
  }

  speakEnglish(text: string, wordId?: string): void {
    const spokenText = speechTextFor(text);
    if (!spokenText) return;
    const token = ++this.speechToken;
    this.stopSpeechAudio();
    this.stopSystemSpeech();
    audio.setSpeechDucking(false);

    const pronunciationFile = pronunciationFileFor(wordId, spokenText);
    if (pronunciationFile) {
      this.playLocalPronunciation(pronunciationFile, spokenText, wordId, token);
      return;
    }
    this.speakWithSystemVoice(spokenText, token);
  }

  private playLocalPronunciation(
    pronunciationFile: string,
    spokenText: string,
    wordId: string | undefined,
    token: number
  ): void {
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

  private speakWithSystemVoice(spokenText: string, token: number): void {
    if (!hasSystemSpeech()) return;
    const synth = window.speechSynthesis;
    if (synth.paused) synth.resume();
    let started = false;
    let finished = false;
    let voiceWaitTimer: number | null = null;
    let startTimer: number | null = null;
    let speakTimer: number | null = null;
    let voicesChanged: (() => void) | null = null;

    const clearTimer = (timer: number | null): null => {
      if (timer === null) return null;
      window.clearTimeout(timer);
      this.speechTimers.delete(timer);
      return null;
    };

    const cleanup = (): void => {
      if (finished) return;
      finished = true;
      voiceWaitTimer = clearTimer(voiceWaitTimer);
      startTimer = clearTimer(startTimer);
      speakTimer = clearTimer(speakTimer);
      if (voicesChanged) {
        synth.removeEventListener('voiceschanged', voicesChanged);
        voicesChanged = null;
      }
      if (this.speechSystemCleanup === cleanup) this.speechSystemCleanup = null;
    };
    this.speechSystemCleanup = cleanup;

    const releaseDucking = (): void => {
      cleanup();
      if (token !== this.speechToken) return;
      audio.setSpeechDucking(false);
    };

    const speakNow = (): void => {
      if (token !== this.speechToken) {
        cleanup();
        return;
      }
      voiceWaitTimer = clearTimer(voiceWaitTimer);
      if (voicesChanged) {
        synth.removeEventListener('voiceschanged', voicesChanged);
        voicesChanged = null;
      }
      try {
        const voice = englishVoiceFor(synth.getVoices());
        const utterance = new SpeechSynthesisUtterance(spokenText);
        if (voice) utterance.voice = voice;
        utterance.lang = voice?.lang ?? 'en-US';
        utterance.rate = 0.82;
        utterance.pitch = 1.04;
        utterance.volume = 1;
        utterance.onstart = () => {
          if (token !== this.speechToken) return;
          started = true;
          startTimer = clearTimer(startTimer);
          this.speechFailureNotified = false;
          audio.setSpeechDucking(true);
        };
        utterance.onend = releaseDucking;
        utterance.onerror = (event) => {
          releaseDucking();
          if (token !== this.speechToken) return;
          if (event.error !== 'interrupted' && event.error !== 'canceled') {
            this.notifySpeechFailure('单词朗读失败，请检查系统英文语音');
          }
        };
        synth.cancel();
        speakTimer = this.scheduleSpeechTimer(() => {
          speakTimer = null;
          if (token !== this.speechToken) return;
          audio.setSpeechDucking(true);
          try {
            synth.speak(utterance);
          } catch {
            releaseDucking();
            this.notifySpeechFailure('单词朗读失败，请检查系统英文语音');
          }
        }, 40);
      } catch {
        releaseDucking();
        this.notifySpeechFailure('单词朗读失败，请检查系统英文语音');
      }
    };

    startTimer = this.scheduleSpeechTimer(() => {
      startTimer = null;
      if (token !== this.speechToken || started) return;
      releaseDucking();
      this.notifySpeechFailure('没有听到朗读声，请检查浏览器或系统的英文语音');
    }, 3200);

    if (synth.getVoices().length > 0) {
      speakNow();
      return;
    }
    voicesChanged = speakNow;
    synth.addEventListener('voiceschanged', voicesChanged);
    voiceWaitTimer = this.scheduleSpeechTimer(() => {
      voiceWaitTimer = null;
      speakNow();
    }, 450);
  }

  private cancelSpeech(): void {
    this.speechToken += 1;
    this.stopSpeechAudio();
    this.stopSystemSpeech();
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

  private scheduleSpeechTimer(callback: () => void, delay: number): number {
    const timer = window.setTimeout(() => {
      this.speechTimers.delete(timer);
      callback();
    }, delay);
    this.speechTimers.add(timer);
    return timer;
  }

  private stopSystemSpeech(): void {
    this.speechSystemCleanup?.();
    this.speechSystemCleanup = null;
    for (const timer of this.speechTimers) window.clearTimeout(timer);
    this.speechTimers.clear();
    if (typeof window === 'undefined') return;
    const synth = window.speechSynthesis;
    if (!synth || typeof synth.cancel !== 'function') return;
    try {
      synth.cancel();
    } catch {
      // Ignore cancellation failures in environments without speech synthesis.
    }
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
    return getWordById(id);
  }
}

export const ui = new UIManager();
