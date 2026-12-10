import Phaser from 'phaser';
import './styles.css';
import { PreloadScene } from './game/scenes/PreloadScene';
import { TitleScene } from './game/scenes/TitleScene';
import { WorldScene } from './game/scenes/WorldScene';
import { BattleScene } from './game/scenes/BattleScene';
import { ui } from './game/ui/ui-manager';
import { audio } from './game/core/audio-manager';
import { hasSave, resetGame, saveNow, setPlayerCharacter, state } from './game/core/game-state';
import type { PlayerCharacter } from './game/types';

audio.installUnlockHandlers();

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  width: 1280,
  height: 720,
  backgroundColor: '#171a2b',
  render: {
    antialias: true,
    roundPixels: false
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  scene: [PreloadScene, TitleScene, WorldScene, BattleScene]
};

const game = new Phaser.Game(config);
ui.setGame(game);
audio.syncFromSettings();

const startWorld = (): void => {
  game.scene.stop('TitleScene');
  game.scene.stop('BattleScene');
  game.scene.start('WorldScene');
};

const startBattle = (): void => {
  game.scene.stop('TitleScene');
  game.scene.stop('WorldScene');
  game.scene.start('BattleScene');
};

const beginNewGame = (character: PlayerCharacter): void => {
  resetGame();
  setPlayerCharacter(character);
  startWorld();
};

const continueGame = (): void => {
  if (state.activeBattle) startBattle();
  else startWorld();
};

const bootDelay = window.setInterval(() => {
  if (game.scene.isActive('TitleScene')) {
    window.clearInterval(bootDelay);
    ui.showTitle(hasSave(), beginNewGame, continueGame);
  }
}, 120);

window.setInterval(() => {
  if (state.started) saveNow();
}, 15000);

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    if (state.started) saveNow();
    void audio.suspend();
    return;
  }
  void audio.resume();
});

window.addEventListener('beforeunload', () => {
  if (state.started) saveNow();
});

declare global {
  interface Window {
    __wordPokemon?: {
      game: Phaser.Game;
      ui: typeof ui;
      state: typeof state;
      audio: typeof audio;
      save: () => void;
    };
  }
}

window.__wordPokemon = {
  game,
  ui,
  state,
  audio,
  save: saveNow
};
