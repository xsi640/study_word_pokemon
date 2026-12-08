import Phaser from 'phaser';
import { toDataUri, trainerSvg } from '../art/svg';
import { SPECIES } from '../data/species';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super('PreloadScene');
  }

  preload(): void {
    Object.keys(SPECIES).forEach((speciesId) => {
      this.load.image(speciesId, `${import.meta.env.BASE_URL}sprites/${speciesId}.png`);
    });
    ['hero', 'oak', 'mom', 'blue', 'youngster', 'bugcatcher', 'rocket', 'brock', 'nurse', 'shopkeeper', 'girl', 'sign'].forEach((sprite) => {
      this.load.svg(sprite, toDataUri(trainerSvg(sprite)), { width: 64, height: 80 });
    });
  }

  create(): void {
    this.scene.start('TitleScene');
  }
}
