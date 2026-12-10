import Phaser from 'phaser';
import { MAPS } from '../data/maps';
import { SPECIES } from '../data/species';
import { ALL_WORDS } from '../data/vocabulary';
import { makeQuestion } from '../core/quiz-engine';
import {
  chooseEnemyMove,
  experienceForEnemyTeam,
  resolveCatchOutcome,
  resolveEnemyDamage,
  resolvePlayerDamage
} from '../core/battle-engine';
import { grantPartyExperience } from '../core/progression';
import { flashCamera, shakeCamera } from '../core/effects';
import { audio } from '../core/audio-manager';
import {
  allFainted,
  getFirstHealthyIndex,
  goToCenter,
  makePokemon,
  markSeen,
  recordAnswer,
  requestSave,
  saveNow,
  setFlag,
  state
} from '../core/game-state';
import { ui } from '../ui/ui-manager';
import type { BattleSnapshot, CatchProgress, MoveDefinition, PokemonInstance } from '../types';

const delay = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));
const CATCH_QUIZ_KINDS = ['meaning', 'listen', 'spelling'] as const;

export class BattleScene extends Phaser.Scene {
  private snapshot!: BattleSnapshot;
  private player!: PokemonInstance;
  private enemy!: PokemonInstance;
  private playerSprite!: Phaser.GameObjects.Sprite;
  private enemySprite!: Phaser.GameObjects.Sprite;
  private playerShadow!: Phaser.GameObjects.Ellipse;
  private enemyShadow!: Phaser.GameObjects.Ellipse;
  private busy = false;
  private ended = false;

  constructor() {
    super('BattleScene');
  }

  create(): void {
    this.busy = true;
    this.ended = false;
    if (!state.activeBattle) {
      this.scene.start('WorldScene');
      return;
    }
    this.snapshot = state.activeBattle;
    this.player = state.party[this.snapshot.playerIndex] ?? state.party[getFirstHealthyIndex()];
    if (!this.player || state.party.length === 0) {
      state.activeBattle = null;
      goToCenter();
      saveNow();
      this.scene.start('WorldScene');
      return;
    }
    if (this.player.hp <= 0) {
      const next = this.getFirstHealthyIndexFrom(0);
      if (next < 0) {
        this.finishLose('队伍已经没有力气了');
        return;
      }
      this.snapshot.playerIndex = next;
      this.player = state.party[next];
    }
    this.enemy = this.snapshot.enemyTeam[this.snapshot.enemyIndex];
    audio.syncFromSettings();
    audio.play('battle');

    this.drawArena();
    this.createSprites();
    ui.showBattle({
      title: this.snapshot.title,
      player: this.player,
      enemy: this.enemy,
      mode: this.snapshot.mode,
      enemyIndex: this.snapshot.enemyIndex,
      enemyTotal: this.snapshot.enemyTeam.length,
      playerIndex: this.snapshot.playerIndex,
      playerTotal: state.party.length
    });
    this.animateEntrance();
    this.cameras.main.fadeIn(240, 17, 21, 43);
    this.resumeBattle();
  }

  private resumeBattle(): void {
    if (this.ended) return;
    if (this.snapshot.catch) {
      if (this.isCatchRecoverable(this.snapshot.catch)) {
        void this.runCatchFlow();
        return;
      }
      this.resetCatchProgress();
    }
    if (this.enemy.hp <= 0) {
      void this.handleEnemyFaint();
      return;
    }
    if (this.player.hp <= 0) {
      void this.handlePlayerFaint();
      return;
    }
    this.beginPlayerTurn();
  }

  private getFirstHealthyIndexFrom(start: number): number {
    for (let i = start; i < state.party.length; i += 1) {
      if (state.party[i].hp > 0) return i;
    }
    return -1;
  }

  private drawArena(): void {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#171a2b');
    const g = this.add.graphics();
    const source = this.snapshot.sourceMap;
    const palette =
      source === 'cave'
        ? { sky: 0x2b2838, ground: 0x5d5350, accent: 0x8c7b61 }
        : source === 'gym'
          ? { sky: 0x7d818c, ground: 0x9a8b70, accent: 0x4b4e5a }
          : source === 'forest'
            ? { sky: 0x71b8a0, ground: 0x82b55a, accent: 0x3d7d49 }
            : { sky: 0x8fd0e8, ground: 0xe1c786, accent: 0x9b7d53 };

    g.fillStyle(palette.sky, 1);
    g.fillRect(0, 0, width, height);
    g.fillStyle(palette.accent, 0.22);
    for (let i = 0; i < 28; i += 1) {
      const x = i * 55 - 200;
      g.beginPath();
      g.moveTo(x, height);
      g.lineTo(x + 240, 0);
      g.lineTo(x + 300, 0);
      g.lineTo(x + 60, height);
      g.closePath();
      g.fillPath();
    }

    g.fillStyle(0xffffff, 0.12);
    for (let y = 20; y < height; y += 24) {
      for (let x = 20 + ((y / 24) % 2) * 12; x < width; x += 24) {
        g.fillCircle(x, y, 2.6);
      }
    }

    g.fillStyle(palette.ground, 1);
    g.beginPath();
    g.moveTo(0, height * 0.57);
    g.lineTo(width, height * 0.5);
    g.lineTo(width, height);
    g.lineTo(0, height);
    g.closePath();
    g.fillPath();

    g.fillStyle(0x171522, 0.16);
    g.beginPath();
    g.moveTo(0, height * 0.58);
    g.lineTo(width, height * 0.51);
    g.lineTo(width, height * 0.54);
    g.lineTo(0, height * 0.61);
    g.closePath();
    g.fillPath();

    const enemyPlatform = this.add.ellipse(944, 330, 310, 86, 0x000000, 0.18).setStrokeStyle(5, 0x171522, 0.42);
    const playerPlatform = this.add.ellipse(330, 548, 350, 92, 0x000000, 0.18).setStrokeStyle(5, 0x171522, 0.42);
    enemyPlatform.setDepth(1);
    playerPlatform.setDepth(1);

    this.add.text(40, 30, 'WORD BATTLE', {
      fontFamily: 'Arial Black, Impact, sans-serif',
      fontSize: '34px',
      color: '#fff5d8',
      stroke: '#171522',
      strokeThickness: 8
    }).setAngle(-3).setAlpha(0.92);

    this.add.text(width - 62, 32, 'VS', {
      fontFamily: 'Arial Black, Impact, sans-serif',
      fontSize: '84px',
      color: '#f4c84a',
      stroke: '#171522',
      strokeThickness: 10
    }).setOrigin(1, 0).setAngle(5).setAlpha(0.9);
  }

  private createSprites(): void {
    this.enemyShadow = this.add.ellipse(944, 370, 210, 44, 0x171522, 0.2).setDepth(4);
    this.playerShadow = this.add.ellipse(330, 560, 210, 44, 0x171522, 0.2).setDepth(4);
    this.enemySprite = this.add.sprite(944, 220, this.enemy.speciesId).setScale(0.65).setDepth(10);
    this.playerSprite = this.add.sprite(330, 410, this.player.speciesId).setScale(0.65).setDepth(11).setFlipX(true);
    if (this.snapshot.trainerSprite && this.textures.exists(this.snapshot.trainerSprite)) {
      this.add.image(1160, 218, this.snapshot.trainerSprite).setScale(1.32).setDepth(9).setAlpha(0.96);
    }
    this.tweens.add({
      targets: [this.enemySprite, this.enemyShadow],
      y: '-=8',
      duration: 1300,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut'
    });
    this.tweens.add({
      targets: [this.playerSprite, this.playerShadow],
      y: '-=6',
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut'
    });
  }

  private animateEntrance(): void {
    const enemyX = this.enemySprite.x;
    const playerX = this.playerSprite.x;
    this.enemySprite.x = enemyX + 340;
    this.playerSprite.x = playerX - 380;
    this.enemySprite.alpha = 0;
    this.playerSprite.alpha = 0;
    this.tweens.add({ targets: this.enemySprite, x: enemyX, alpha: 1, duration: 420, ease: 'Back.out' });
    this.tweens.add({ targets: this.playerSprite, x: playerX, alpha: 1, duration: 420, delay: 130, ease: 'Back.out' });
    flashCamera(this, 160, 255, 255, 255);
  }

  private beginPlayerTurn(): void {
    if (this.ended) return;
    if (!this.player || this.player.hp <= 0) {
      void this.handlePlayerFaint();
      return;
    }
    this.busy = false;
    ui.showBattleCommand();
    ui.updateBattleCards(
      this.player,
      this.enemy,
      this.snapshot.enemyIndex,
      this.snapshot.enemyTeam.length,
      this.snapshot.playerIndex,
      state.party.length
    );
    ui.updateBattleHP(this.player, this.enemy);
    const wildBattle = this.snapshot.mode === 'wild';
    ui.showBattleMessage(wildBattle
      ? '野外交战：先削弱对手，再投出精灵球；普通攻击无法收服。'
      : '训练家对战：你的队伍已经出战，击败对方全部宝可梦才能获胜。');
    ui.showMoves(this.player, {
      onMove: (move) => void this.useMove(move),
      onCatch: () => void this.tryCatch(),
      onBag: () => void this.usePotion(),
      onRun: () => void this.tryRun()
    }, { catchable: wildBattle, pokeballs: state.inventory.pokeballs });
  }

  private wordPool(): string[] {
    const pool = MAPS[this.snapshot.sourceMap]?.wordPool ?? [];
    return pool.length > 0 ? pool : ALL_WORDS.map((word) => word.id);
  }

  private async useMove(move: MoveDefinition): Promise<void> {
    if (this.busy || this.ended) return;
    this.busy = true;
    ui.hideBattleCommand();
    const question = makeQuestion(this.wordPool(), move.quiz);
    const correct = await ui.askQuestion(question, {
      label: `${move.name} · 答题出招`,
      progress: `回合 ${this.snapshot.turn + 1}`,
      mode: 'battle'
    });
    if (this.ended) return;
    this.snapshot.turn += 1;
    recordAnswer(question.word.id, correct);
    this.snapshot.log.push(`${correct ? '✓' : '×'} ${question.word.word}`);
    requestSave();

    if (correct) {
      this.playerSprite.setTint(0xfff2a6);
      this.time.delayedCall(160, () => this.playerSprite.clearTint());
      await this.playPlayerAttack(move);
    } else {
      ui.showBattleMessage('招式落空！对手趁机反击。');
      this.floatText(722, 300, 'MISS', '#f0d66d');
      this.tweens.add({ targets: this.enemySprite, x: this.enemySprite.x + 22, duration: 90, yoyo: true, repeat: 1 });
      await delay(650);
    }

    if (this.enemy.hp <= 0) {
      const battleContinues = await this.handleEnemyFaint();
      if (battleContinues) this.beginPlayerTurn();
      return;
    }

    const playerAlive = await this.enemyTurn();
    if (playerAlive && !this.ended) this.beginPlayerTurn();
  }

  private async playPlayerAttack(move: MoveDefinition): Promise<void> {
    ui.showBattleMessage(`${SPECIES[this.player.speciesId].name} 使用了 ${move.name}！`);
    audio.playSfx('attack');
    const startX = this.playerSprite.x;
    this.tweens.add({
      targets: this.playerSprite,
      x: startX + 150,
      y: this.playerSprite.y - 40,
      duration: 160,
      yoyo: true,
      ease: 'Quad.out'
    });
    await delay(170);
    this.drawImpact(this.enemySprite.x, this.enemySprite.y, move.type);
    audio.playSfx('hit');
    shakeCamera(this, 150, 0.008);
    this.tweens.add({
      targets: this.enemySprite,
      x: this.enemySprite.x + 22,
      angle: 7,
      duration: 60,
      yoyo: true,
      repeat: 2,
      onComplete: () => this.enemySprite.setAngle(0)
    });
    this.enemySprite.setTint(0xffffff);
    this.time.delayedCall(90, () => this.enemySprite.clearTint());

    const outcome = resolvePlayerDamage(this.player, this.enemy, move);
    this.enemy.hp = Math.max(0, this.enemy.hp - outcome.damage);
    this.floatText(this.enemySprite.x + 60, this.enemySprite.y - 90, `-${outcome.damage}`, '#f05d45', outcome.crit);
    if (outcome.multiplier > 1.2) {
      this.floatText(this.enemySprite.x + 40, this.enemySprite.y - 145, '效果拔群!', '#f4c84a');
      audio.playSfx('superEffective');
    } else if (outcome.multiplier < 0.9) {
      this.floatText(this.enemySprite.x + 40, this.enemySprite.y - 145, '效果一般…', '#c9d6e2');
    }
    ui.updateBattleHP(this.player, this.enemy);
    requestSave();
    await delay(760);
  }

  private async enemyTurn(): Promise<boolean> {
    if (this.enemy.hp <= 0 || this.ended) return true;
    const move = chooseEnemyMove(
      this.enemy,
      this.player,
      this.snapshot.mode,
      this.snapshot.enemyLastMoveId
    );
    this.snapshot.enemyLastMoveId = move.id;
    ui.showBattleMessage(`${SPECIES[this.enemy.speciesId].name} 使用了 ${move.name}！`);
    await delay(350);
    audio.playSfx('attack');
    const startX = this.enemySprite.x;
    this.tweens.add({
      targets: this.enemySprite,
      x: startX - 120,
      y: this.enemySprite.y + 34,
      duration: 160,
      yoyo: true,
      ease: 'Quad.out'
    });
    await delay(170);
    this.drawImpact(this.playerSprite.x, this.playerSprite.y, move.type);
    audio.playSfx('hit');
    shakeCamera(this, 140, 0.008);
    this.tweens.add({ targets: this.playerSprite, x: this.playerSprite.x + 18, angle: -5, duration: 55, yoyo: true, repeat: 2, onComplete: () => this.playerSprite.setAngle(0) });
    this.playerSprite.setTint(0xffb2b2);
    this.time.delayedCall(90, () => this.playerSprite.clearTint());

    const outcome = resolveEnemyDamage(this.enemy, this.player, move);
    this.player.hp = Math.max(0, this.player.hp - outcome.damage);
    this.floatText(this.playerSprite.x + 30, this.playerSprite.y - 120, `-${outcome.damage}`, '#ef4b4b');
    if (outcome.multiplier > 1.2) {
      this.floatText(this.playerSprite.x + 20, this.playerSprite.y - 170, '效果拔群!', '#f4c84a');
      audio.playSfx('superEffective');
    }
    ui.updateBattleHP(this.player, this.enemy);
    requestSave();
    await delay(760);
    if (this.player.hp <= 0) return this.handlePlayerFaint();
    return true;
  }

  private async handleEnemyFaint(): Promise<boolean> {
    ui.showBattleMessage(`${SPECIES[this.enemy.speciesId].name} 倒下了！`);
    audio.playSfx('faint');
    this.tweens.add({
      targets: [this.enemySprite, this.enemyShadow],
      alpha: 0,
      y: this.enemySprite.y - 80,
      duration: 480,
      ease: 'Quad.in'
    });
    await delay(600);
    if (this.snapshot.enemyIndex < this.snapshot.enemyTeam.length - 1) {
      this.snapshot.enemyIndex += 1;
      this.enemy = this.snapshot.enemyTeam[this.snapshot.enemyIndex];
      this.enemySprite.destroy();
      this.enemyShadow.destroy();
      this.enemyShadow = this.add.ellipse(944, 370, 210, 44, 0x171522, 0.2).setDepth(4);
      this.enemySprite = this.add.sprite(944, 310, this.enemy.speciesId).setScale(0.65).setDepth(10).setAlpha(0);
      this.tweens.add({ targets: this.enemySprite, y: 220, alpha: 1, duration: 380, ease: 'Back.out' });
      this.tweens.add({ targets: this.enemySprite, y: '+=8', duration: 1200, delay: 380, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      ui.showBattleBanner('对手派出宝可梦', SPECIES[this.enemy.speciesId].name);
      ui.updateBattleCards(
        this.player,
        this.enemy,
        this.snapshot.enemyIndex,
        this.snapshot.enemyTeam.length,
        this.snapshot.playerIndex,
        state.party.length
      );
      saveNow();
      await delay(900);
      return true;
    }
    if (this.snapshot.mode === 'wild') {
      this.finishWin(
        '无法收服',
        `${SPECIES[this.enemy.speciesId].name} 逃走了。普通攻击无法收服它；请先购买精灵球，并在战斗中选择“球 收服”。`,
        false
      );
      return false;
    }

    this.finishWin();
    return false;
  }

  private async handlePlayerFaint(): Promise<boolean> {
    ui.showBattleMessage(`${SPECIES[this.player.speciesId].name} 倒下了！`);
    audio.playSfx('faint');
    this.tweens.add({ targets: [this.playerSprite, this.playerShadow], alpha: 0, y: this.playerSprite.y + 70, duration: 480, ease: 'Quad.in' });
    await delay(560);
    const next = this.getFirstHealthyIndexFrom(0);
    if (next < 0) {
      this.finishLose('所有宝可梦都倒下了');
      return false;
    }
    this.snapshot.playerIndex = next;
    this.player = state.party[next];
    this.playerSprite.destroy();
    this.playerShadow.destroy();
    this.playerShadow = this.add.ellipse(330, 560, 210, 44, 0x171522, 0.2).setDepth(4);
    this.playerSprite = this.add.sprite(330, 480, this.player.speciesId).setScale(0.65).setDepth(11).setFlipX(true).setAlpha(0);
    this.tweens.add({ targets: this.playerSprite, y: 410, alpha: 1, duration: 380, ease: 'Back.out' });
    this.tweens.add({ targets: this.playerSprite, y: '+=6', duration: 1100, delay: 380, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    ui.showBattleBanner('派出下一位伙伴', SPECIES[this.player.speciesId].name);
    ui.updateBattleCards(
      this.player,
      this.enemy,
      this.snapshot.enemyIndex,
      this.snapshot.enemyTeam.length,
      this.snapshot.playerIndex,
      state.party.length
    );
    saveNow();
    await delay(900);
    return true;
  }

  private async tryCatch(): Promise<void> {
    if (this.busy || this.ended) return;
    if (this.snapshot.mode !== 'wild') {
      ui.showBattleMessage('只有野生宝可梦可以收服；训练家对战中必须使用自己的队伍。');
      return;
    }
    if (this.snapshot.catch) return;
    if (state.inventory.pokeballs <= 0) {
      ui.showToast('没有精灵球了，去友好商店买一些吧', 'warn');
      return;
    }
    this.busy = true;
    ui.hideBattleCommand();
    state.inventory.pokeballs -= 1;
    audio.playSfx('catchThrow');
    this.snapshot.catch = {
      active: true,
      totalQuestions: CATCH_QUIZ_KINDS.length,
      nextQuestionIndex: 0,
      correctCount: 0
    };
    saveNow();
    ui.showBattleMessage(`投出精灵球！收服检定：连续回答 3 道单词题。`);
    await this.runCatchFlow();
  }

  private isCatchRecoverable(progress: CatchProgress): boolean {
    const total = CATCH_QUIZ_KINDS.length;
    return this.snapshot.mode === 'wild'
      && Boolean(this.snapshot.catchableSpeciesId)
      && this.enemy.hp > 0
      && this.player.hp > 0
      && progress.active === true
      && Number.isInteger(progress.totalQuestions)
      && progress.totalQuestions === total
      && Number.isInteger(progress.nextQuestionIndex)
      && progress.nextQuestionIndex >= 0
      && progress.nextQuestionIndex <= total
      && Number.isInteger(progress.correctCount)
      && progress.correctCount >= 0
      && progress.correctCount <= progress.nextQuestionIndex
      && (progress.chance === undefined || (Number.isFinite(progress.chance) && progress.chance >= 0 && progress.chance <= 1))
      && (progress.outcome === undefined || (progress.nextQuestionIndex === total && (progress.outcome === 'caught' || progress.outcome === 'escaped')));
  }

  private resetCatchProgress(): void {
    if (!this.snapshot.catch) return;
    state.inventory.pokeballs += 1;
    state.pendingToast = '收服进度无法恢复，精灵球已退回';
    ui.showToast('收服进度无法恢复，精灵球已退回', 'warn');
    delete this.snapshot.catch;
    saveNow();
  }

  private async runCatchFlow(): Promise<void> {
    const progress = this.snapshot.catch;
    if (!progress || this.ended) return;
    if (!this.isCatchRecoverable(progress)) {
      this.resetCatchProgress();
      this.beginPlayerTurn();
      return;
    }

    this.busy = true;
    ui.hideBattleCommand();
    while (progress.nextQuestionIndex < progress.totalQuestions) {
      const index = progress.nextQuestionIndex;
      const question = makeQuestion(this.wordPool(), CATCH_QUIZ_KINDS[index]);
      const correct = await ui.askQuestion(question, {
        label: `收服检定 ${index + 1}/${progress.totalQuestions}`,
        progress: `${SPECIES[this.enemy.speciesId].name} 的单词`,
        mode: 'catch'
      });
      if (this.ended) return;
      if (correct) progress.correctCount += 1;
      progress.nextQuestionIndex = index + 1;
      recordAnswer(question.word.id, correct);
      requestSave();
    }

    if (progress.outcome === undefined) {
      const outcome = resolveCatchOutcome(
        progress.correctCount,
        progress.totalQuestions,
        this.enemy.hp / this.enemy.maxHp
      );
      progress.chance = outcome.chance;
      progress.outcome = outcome.caught ? 'caught' : 'escaped';
      saveNow();
    }

    if (progress.outcome === 'caught') {
      ui.showBattleMessage(`收服检定完成：${progress.correctCount}/${progress.totalQuestions}。精灵球开始晃动……`);
      await this.playCatchAnimation(true);
      if (this.ended) return;
      this.finishCatchSuccess();
      return;
    }

    ui.showBattleMessage(`收服检定完成：${progress.correctCount}/${progress.totalQuestions}。精灵球打开了！`);
    await this.playCatchAnimation(false);
    if (this.ended) return;
    delete this.snapshot.catch;
    saveNow();
    ui.showBattleMessage('精灵球打开了！宝可梦逃了出来。');
    this.tweens.add({ targets: this.enemySprite, alpha: 1, scale: 0.65, duration: 260 });
    await delay(600);
    const alive = await this.enemyTurn();
    if (alive && !this.ended) this.beginPlayerTurn();
  }

  private finishCatchSuccess(): void {
    if (this.ended) return;
    const speciesId = this.enemy.speciesId;
    if (!state.seenSpecies.includes(speciesId)) state.seenSpecies.push(speciesId);
    if (!state.caughtSpecies.includes(speciesId)) state.caughtSpecies.push(speciesId);
    const alreadyOwned = [...state.party, ...state.pc].some((pokemon) => pokemon.uid === this.enemy.uid);
    let result: 'party' | 'pc' = state.party.length < 6 ? 'party' : 'pc';
    if (!alreadyOwned) {
      if (result === 'party') state.party.push(this.enemy);
      else state.pc.push(this.enemy);
    }
    this.snapshot.rewardCoins = 30;
    const text = result === 'party'
      ? `${SPECIES[speciesId].name} 加入了队伍！获得 30 金币。`
      : `${SPECIES[speciesId].name} 被传送到了电脑。获得 30 金币。`;
    this.finishWin('收服成功！', text, true);
  }

  private async playCatchAnimation(caught: boolean): Promise<void> {
    const ball = this.add.container(this.playerSprite.x + 40, this.playerSprite.y - 60).setDepth(20);
    const top = this.add.circle(0, 0, 13, 0xe44b4b).setStrokeStyle(4, 0x171522);
    const bottom = this.add.circle(0, 7, 11, 0xf7f0dd).setStrokeStyle(4, 0x171522);
    const band = this.add.rectangle(0, 2, 27, 4, 0x171522);
    ball.add([top, bottom, band]);
    this.tweens.add({
      targets: ball,
      x: this.enemySprite.x,
      y: this.enemySprite.y,
      angle: 360,
      duration: 440,
      ease: 'Quad.out',
      onComplete: () => {
        this.enemySprite.setAlpha(0);
        this.tweens.add({ targets: ball, y: ball.y + 28, angle: 720, duration: 180, ease: 'Bounce.out' });
      }
    });
    await delay(700);
    for (let i = 0; i < 3; i += 1) {
      audio.playSfx('catchShake');
      this.tweens.add({ targets: ball, angle: ball.angle + 18, duration: 90, yoyo: true, ease: 'Sine.inOut' });
      await delay(190);
    }
    if (caught) {
      audio.playSfx('catchSuccess');
      for (let i = 0; i < 4; i += 1) {
        const star = this.add.text(ball.x + Phaser.Math.Between(-70, 70), ball.y + Phaser.Math.Between(-76, -20), '★', {
          fontFamily: 'Arial Black, sans-serif',
          fontSize: `${20 + i * 4}px`,
          color: '#f7d74a',
          stroke: '#171522',
          strokeThickness: 4
        }).setDepth(22);
        this.tweens.add({ targets: star, y: star.y - 44, alpha: 0, duration: 700, delay: i * 80, onComplete: () => star.destroy() });
      }
      flashCamera(this, 180, 255, 241, 150);
      await delay(600);
      return;
    }
    audio.playSfx('catchFail');
    ball.destroy();
  }

  private async usePotion(): Promise<void> {
    if (this.busy || this.ended) return;
    if (state.inventory.potions <= 0) {
      ui.showToast('没有伤药了', 'warn');
      return;
    }
    if (this.player.hp >= this.player.maxHp) {
      ui.showToast('HP 已经是满的', 'warn');
      return;
    }
    this.busy = true;
    ui.hideBattleCommand();
    state.inventory.potions -= 1;
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + 25);
    audio.playSfx('heal');
    saveNow();
    ui.showBattleMessage(`使用伤药，恢复了 25 点 HP！`);
    this.floatText(this.playerSprite.x, this.playerSprite.y - 120, '+25', '#66c96b');
    ui.updateBattleHP(this.player, this.enemy);
    await delay(700);
    const alive = await this.enemyTurn();
    if (alive && !this.ended) this.beginPlayerTurn();
  }

  private async tryRun(): Promise<void> {
    if (this.busy || this.ended) return;
    if (this.snapshot.mode !== 'wild') {
      ui.showBattleMessage('训练家对战中不能逃跑，必须用你的队伍战斗到底。');
      return;
    }
    this.busy = true;
    ui.hideBattleCommand();
    ui.showBattleMessage('正在逃跑……');
    await delay(500);
    if (Math.random() < 0.68) {
      this.finishRun();
      return;
    }
    ui.showBattleMessage('没跑掉！对手挡住了退路。');
    await delay(500);
    const alive = await this.enemyTurn();
    if (alive && !this.ended) this.beginPlayerTurn();
  }

  private floatText(x: number, y: number, text: string, color: string, big = false): void {
    const label = this.add.text(x, y, text, {
      fontFamily: 'Arial Black, Impact, sans-serif',
      fontSize: big ? '46px' : '34px',
      color,
      stroke: '#171522',
      strokeThickness: 8
    }).setOrigin(0.5).setDepth(30).setAngle(Phaser.Math.Between(-7, 7));
    this.tweens.add({ targets: label, y: y - 58, alpha: 0, scale: 1.2, duration: 750, ease: 'Quad.out', onComplete: () => label.destroy() });
  }

  private drawImpact(x: number, y: number, type: MoveDefinition['type']): void {
    const colors: Record<string, number> = {
      normal: 0xf2e8c9,
      grass: 0x6fd36e,
      fire: 0xf0753e,
      water: 0x68b8ef,
      electric: 0xf7d84a,
      bug: 0x9ed34d,
      flying: 0xcfe4ff,
      poison: 0xb975d1,
      rock: 0xcbb17e,
      ground: 0xd7ae68
    };
    const color = colors[type] ?? colors.normal;
    const burst = this.add.graphics().setDepth(28);
    burst.lineStyle(6, color, 1);
    for (let i = 0; i < 12; i += 1) {
      const angle = (Math.PI * 2 * i) / 12;
      const length = 32 + Math.random() * 36;
      burst.lineBetween(x, y, x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    }
    burst.fillStyle(color, 0.9);
    burst.fillCircle(x, y, 24);
    burst.lineStyle(5, 0x171522, 1);
    burst.strokeCircle(x, y, 25);
    this.tweens.add({ targets: burst, alpha: 0, scale: 1.5, duration: 360, onComplete: () => burst.destroy() });
  }

  private finishWin(title = '战斗胜利！', detail = '', caught = false): void {
    if (this.ended) return;
    this.ended = true;
    this.busy = true;
    audio.playSfx('victory');
    const badge = this.snapshot.badge ?? null;
    const firstBadge = Boolean(badge && !state.badges.includes(badge));
    const defeatedCount = caught ? 1 : this.snapshot.enemyIndex + 1;
    const xpTotal = experienceForEnemyTeam(this.snapshot.enemyTeam, defeatedCount, this.snapshot.mode);
    const growth = grantPartyExperience(state.party, this.snapshot.playerIndex, xpTotal);
    const activeGrowth = growth[this.snapshot.playerIndex];
    state.coins += this.snapshot.rewardCoins;
    this.snapshot.flagsOnWin.forEach((flag) => setFlag(flag));
    if (firstBadge && badge) {
      state.badges.push(badge);
      setFlag('endingPending');
    }
    if (activeGrowth?.levelsGained) audio.playSfx('levelUp');
    const levelText = activeGrowth?.levelsGained
      ? ` ${SPECIES[this.player.speciesId].name} 升到了 Lv.${this.player.level}！`
      : '';
    const moveText = activeGrowth?.learnedMoves.length
      ? ` 学会了 ${activeGrowth.learnedMoves.map((move) => move.name).join('、')}！`
      : '';
    const xpText = `获得 ${xpTotal} 经验。${levelText}${moveText}`;
    const rewardText = `${detail || `${SPECIES[this.enemy.speciesId].name} 倒下了！获得 ${this.snapshot.rewardCoins} 金币。`} ${xpText}`;
    const titleText = title === '战斗胜利！'
      ? this.snapshot.mode === 'gym'
        ? '道馆挑战胜利！'
        : this.snapshot.mode === 'rocket'
          ? '击退火箭队！'
          : '战斗胜利！'
      : title;
    state.pendingToast = badge
      ? `获得 ${badge}！新的冒险区域已记录。`
      : this.snapshot.mode === 'rocket'
        ? '火箭队逃走了，道路畅通了！'
        : `获得 ${this.snapshot.rewardCoins} 金币与 ${xpTotal} 经验`;
    state.activeBattle = null;
    saveNow();
    ui.updateBattleHP(this.player, this.enemy);
    ui.showBattleResult(true, titleText, rewardText, () => {
      if (firstBadge) {
        ui.showEnding(() => {
          ui.hideBattle();
          this.scene.start('WorldScene');
        });
      } else {
        ui.hideBattle();
        this.scene.start('WorldScene');
      }
    });
  }

  private finishRun(): void {
    if (this.ended) return;
    this.ended = true;
    this.busy = true;
    state.activeBattle = null;
    audio.playSfx('run');
    state.pendingToast = '成功逃走，单词经验保留';
    saveNow();
    ui.showBattleResult(false, '成功逃跑', '你带着已经学到的单词离开了战斗。', () => {
      ui.hideBattle();
      this.scene.start('WorldScene');
    });
  }

  private finishLose(reason: string): void {
    if (this.ended) return;
    this.ended = true;
    this.busy = true;
    state.activeBattle = null;
    goToCenter();
    state.pendingToast = '宝可梦恢复了精神，从宝可梦中心重新出发';
    saveNow();
    audio.playSfx('defeat');
    ui.showBattleResult(false, '暂时撤退', `${reason}。乔伊小姐帮你治疗了队伍，单词练习不会丢失。`, () => {
      ui.hideBattle();
      this.scene.start('WorldScene');
    });
  }
}
