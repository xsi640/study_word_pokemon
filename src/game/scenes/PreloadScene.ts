import Phaser from 'phaser';
import { toDataUri, trainerSvg } from '../art/svg';
import { SPECIES } from '../data/species';

const OVERWORLD_SPRITES = {
  hero_red: 'overworld/red_normal.png',
  hero_may: 'overworld/rs_may.png',
  hero_brendan: 'overworld/rs_brendan.png',
  npc_misty: 'overworld/misty.png',
  npc_brock: 'overworld/brock.png',
  npc_mom: 'overworld/mom.png',
  npc_oak: 'overworld/prof_oak.png',
  npc_blue: 'overworld/blue.png',
  npc_youngster: 'overworld/youngster.png',
  npc_bugcatcher: 'overworld/bug_catcher.png',
  npc_rocket: 'overworld/rocket_m.png',
  npc_nurse: 'overworld/nurse.png',
  npc_clerk: 'overworld/clerk.png',
  npc_girl: 'overworld/woman_1.png',
  npc_man: 'overworld/man.png'
} as const;

const TRAINER_SPRITES = [
  'red', 'misty', 'may', 'brendan', 'brock', 'blue', 'oak', 'rocketgrunt',
  'youngster', 'bugcatcher', 'nurse', 'mom-johto'
] as const;

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super('PreloadScene');
  }

  preload(): void {
    Object.keys(SPECIES).forEach((speciesId) => {
      this.load.image(speciesId, `${import.meta.env.BASE_URL}sprites/${speciesId}.png`);
    });

    Object.entries(OVERWORLD_SPRITES).forEach(([key, path]) => {
      this.load.spritesheet(key, `${import.meta.env.BASE_URL}${path}`, {
        frameWidth: 16,
        frameHeight: 32
      });
    });

    this.load.spritesheet('npc_little_girl', `${import.meta.env.BASE_URL}overworld/little_girl.png`, {
      frameWidth: 16,
      frameHeight: 16
    });

    TRAINER_SPRITES.forEach((sprite) => {
      this.load.image(`trainer_${sprite}`, `${import.meta.env.BASE_URL}trainers/${sprite}.png`);
    });

    [
      'grass', 'grass_b', 'grass_c', 'grass_d',
      'path', 'path_b',
      'tree', 'tree_b', 'tree_c',
      'water', 'water_b', 'water_c', 'water_d',
      'flower',
      'tallgrass', 'tallgrass_b', 'tallgrass_c', 'tallgrass_d',
      'cave_floor', 'cave_wall', 'gym_floor', 'gym_wall'
    ].forEach((tile) => {
      this.load.image(`world_${tile}`, `${import.meta.env.BASE_URL}world/${tile}.png`);
    });

    ['house_red', 'lab', 'center', 'mart', 'gym_pewter', 'museum'].forEach((building) => {
      this.load.image(`building_${building}`, `${import.meta.env.BASE_URL}world/${building}.png`);
    });

    this.load.svg('sign', toDataUri(trainerSvg('sign')), { width: 64, height: 80 });
  }

  create(): void {
    this.createHeroAnimations('hero_red', [0, 1, 2, 3, 4, 5, 6, 7, 8]);
    this.createHeroAnimations('hero_may', [0, 1, 2, 3, 4, 5, 6, 7, 8]);
    this.createHeroAnimations('hero_brendan', [0, 1, 2, 3, 4, 5, 6, 7, 8]);
    this.scene.start('TitleScene');
  }

  private createHeroAnimations(key: string, frames: number[]): void {
    if (frames.length < 9) return;
    this.anims.create({ key: `${key}_down`, frames: this.anims.generateFrameNumbers(key, { frames: [frames[3], frames[0], frames[4], frames[0]] }), frameRate: 8, repeat: -1 });
    this.anims.create({ key: `${key}_up`, frames: this.anims.generateFrameNumbers(key, { frames: [frames[5], frames[1], frames[6], frames[1]] }), frameRate: 8, repeat: -1 });
    this.anims.create({ key: `${key}_left`, frames: this.anims.generateFrameNumbers(key, { frames: [frames[7], frames[2], frames[8], frames[2]] }), frameRate: 8, repeat: -1 });
  }
}
