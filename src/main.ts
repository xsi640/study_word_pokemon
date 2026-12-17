import Phaser from 'phaser';
import './styles.css';
import { PreloadScene } from './game/scenes/PreloadScene';
import { TitleScene } from './game/scenes/TitleScene';
import { WorldScene } from './game/scenes/WorldScene';
import { BattleScene } from './game/scenes/BattleScene';
import { ui } from './game/ui/ui-manager';
import { audio } from './game/core/audio-manager';
import { createPlayer, listPlayers, loadPlayer, saveNow, state } from './game/core/game-state';
import type { TextbookSelection } from './game/data/textbooks';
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

const beginNewGame = (name: string, character: PlayerCharacter, selection: TextbookSelection): string | null => {
  const result = createPlayer(name, character, selection);
  if (!result.ok) return result.error;
  audio.syncFromSettings();
  ui.syncSettings();
  startWorld();
  return null;
};

const continueGame = (playerId: string): string | null => {
  const result = loadPlayer(playerId);
  if (!result.ok) return result.error;
  audio.syncFromSettings();
  ui.syncSettings();
  if (state.activeBattle) startBattle();
  else startWorld();
  return null;
};

const bootDelay = window.setInterval(() => {
  if (game.scene.isActive('TitleScene')) {
    window.clearInterval(bootDelay);
    ui.showTitle({
      players: listPlayers(),
      onNew: beginNewGame,
      onContinue: continueGame
    });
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
