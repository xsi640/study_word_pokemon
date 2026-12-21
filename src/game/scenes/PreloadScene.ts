import Phaser from 'phaser';
import { CHARACTER_TEXTURE_KEYS, createCharacterTexture } from '../art/character-art';
import { ensureTrainerBackPortraits, ensureTrainerPortraitFallbacks, ensureTrainerPortraits } from '../art/trainer-art';
import { SPECIES } from '../data/species';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super('PreloadScene');
  }

  preload(): void {
    Object.keys(SPECIES).forEach((speciesId) => {
      this.load.image(speciesId, `${import.meta.env.BASE_URL}sprites/${speciesId}.png`);
    });
    ensureTrainerPortraits(this);
    ensureTrainerBackPortraits(this);
  }

  create(): void {
    CHARACTER_TEXTURE_KEYS.forEach((key) => createCharacterTexture(this, key));
    ensureTrainerPortraitFallbacks(this);
    this.createHeroAnimations('hero_red', [0, 1, 2, 3, 4, 5, 6, 7, 8]);
    this.createHeroAnimations('hero_may', [0, 1, 2, 3, 4, 5, 6, 7, 8]);
    this.createHeroAnimations('hero_brendan', [0, 1, 2, 3, 4, 5, 6, 7, 8]);
    this.createHeroAnimations('npc_misty', [0, 1, 2, 3, 4, 5, 6, 7, 8]);
    this.scene.start('TitleScene');
  }

  private createHeroAnimations(key: string, frames: number[]): void {
    if (frames.length < 9) return;
    this.anims.create({ key: `${key}_down`, frames: this.anims.generateFrameNumbers(key, { frames: [frames[3], frames[4]] }), frameRate: 12, repeat: -1 });
    this.anims.create({ key: `${key}_up`, frames: this.anims.generateFrameNumbers(key, { frames: [frames[5], frames[6]] }), frameRate: 12, repeat: -1 });
    this.anims.create({ key: `${key}_left`, frames: this.anims.generateFrameNumbers(key, { frames: [frames[7], frames[8]] }), frameRate: 12, repeat: -1 });
  }
}
