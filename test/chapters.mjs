import { chromium } from 'playwright';

const BASE_URL = process.env.BASE_URL ?? 'http://127.0.0.1:5173';
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`console: ${message.text()}`);
});
page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));

const wait = (ms) => page.waitForTimeout(ms);

const closeDialogues = async () => {
  for (let i = 0; i < 40; i += 1) {
    if (!(await page.locator('.dialogue-box').count())) return;
    await page.locator('.dialogue-box').click();
    await wait(120);
  }
  throw new Error('dialogue did not close');
};

const waitWorldMap = async (mapId) => {
  await page.waitForFunction(
    (target) => {
      const app = window.__wordPokemon;
      const scene = app?.game.scene.getScene('WorldScene');
      return app?.game.scene.isActive('WorldScene') &&
        app.state.currentMap === target &&
        scene?.map?.id === target &&
        Boolean(scene.player?.setPosition) &&
        Boolean(document.querySelector('.hud-map'));
    },
    mapId,
    { timeout: 12000 }
  );
  await wait(200);
};

const waitBattle = async () => {
  await page.waitForFunction(
    () => window.__wordPokemon.game.scene.isActive('BattleScene') && Boolean(window.__wordPokemon.state.activeBattle),
    null,
    { timeout: 8000 }
  );
};

const interactUntilBattle = async () => {
  await page.keyboard.press('e');
  await page.waitForSelector('.dialogue-box', { timeout: 6000 });
  for (let i = 0; i < 20; i += 1) {
    if (await page.evaluate(() => window.__wordPokemon.game.scene.isActive('BattleScene'))) break;
    if (await page.locator('.dialogue-box').count()) {
      await page.locator('.dialogue-box').click();
      await wait(160);
    } else {
      await wait(160);
    }
  }
  await waitBattle();
};

const answerQuestion = async () => {
  await page.waitForSelector('#question-input', { timeout: 10000 });
  const answer = await page.evaluate(() => window.__wordPokemon.ui.lastQuestion?.answer);
  if (typeof answer !== 'string' || answer.length === 0) throw new Error('question answer missing');
  await page.locator('#question-input').fill(answer);
  await page.locator('#question-input').press('Enter');
  await page.waitForSelector('.question-feedback.show', { timeout: 8000 });
  await page.locator('#question-continue').click();
  await wait(320);
};

const winBattle = async () => {
  await page.waitForFunction(
    () => {
      const app = window.__wordPokemon;
      const command = document.querySelector('#battle-command');
      return app?.game.scene.isActive('BattleScene') &&
        Boolean(app.state.activeBattle) &&
        command && !command.classList.contains('hidden') &&
        document.querySelectorAll('.move-button').length > 0;
    },
    null,
    { timeout: 15000 }
  );
  await page.evaluate(() => {
    const battleScene = window.__wordPokemon.game.scene.getScene('BattleScene');
    const team = battleScene.snapshot.enemyTeam;
    battleScene.snapshot.enemyIndex = team.length - 1;
    battleScene.enemy = team[team.length - 1];
    battleScene.enemy.hp = 1;
    window.__wordPokemon.save();
  });
  await page.locator('.move-button').first().click();
  await answerQuestion();
  await page.waitForSelector('.battle-result-panel', { timeout: 15000 });
};

await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
await wait(1600);
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: 'domcontentloaded' });
await wait(1600);
await page.click('#title-new');
await page.waitForSelector('#player-name-input', { timeout: 6000 });
await page.locator('#player-name-input').fill('章节测试');
await page.click('#confirm-player-name');
await page.waitForSelector('[data-character="red"]', { timeout: 6000 });
await page.click('[data-character="red"]');
await page.waitForSelector('#confirm-textbooks', { timeout: 6000 });
await page.click('#confirm-textbooks');
await page.waitForFunction(
  () => window.__wordPokemon?.state.started && window.__wordPokemon.game.scene.isActive('WorldScene'),
  null,
  { timeout: 12000 }
);
await wait(600);

const chapters = await page.evaluate(async () => {
  const { CHAPTER_MAINLINES, badgeById } = await import('/src/game/data/chapter-mainline.ts');
  const { MAPS } = await import('/src/game/data/maps.ts');
  return CHAPTER_MAINLINES.map((mainline) => ({
    chapterId: mainline.chapterId,
    order: mainline.order,
    cityName: mainline.cityName,
    gymMapId: mainline.gymMapId,
    dungeonMapId: mainline.dungeonMapId,
    leaderFlag: mainline.leaderFlag,
    bossFlag: mainline.bossFlag,
    altarFlag: mainline.altarFlag,
    trainerFlags: mainline.trainerFlags,
    leaderRequireFlags: mainline.leaderRequireFlags ?? [],
    requiredBadges: mainline.requiredBadges,
    leaderName: mainline.leader.name,
    leaderBadgeId: mainline.leader.badgeId,
    leaderBadgeName: badgeById(mainline.leader.badgeId)?.name ?? mainline.leader.badgeId,
    blockedDialogue: mainline.leader.blockedDialogue ?? []
  }));
});

console.log('chapters:', chapters.map((c) => `${c.order}:${c.cityName}`).join(', '));

const results = [];
for (const chapter of chapters.filter((entry) => entry.order >= 2)) {
  const { gymMapId, dungeonMapId } = chapter;
  const isFinal = chapter.order === 8;

  await page.evaluate(async (data) => {
    const { state, save } = window.__wordPokemon;
    const { makePokemon } = await import('/src/game/core/game-state.ts');
    const mon = makePokemon('charizard', 100);
    mon.hp = mon.maxHp;
    state.party = [mon];
    state.starterId = 'charizard';
    state.flags.hasStarter = true;
    for (const flag of [
      data.leaderFlag,
      data.bossFlag,
      data.altarFlag,
      ...data.trainerFlags,
      ...data.leaderRequireFlags
    ]) delete state.flags[flag];
    delete state.flags.endingPending;
    delete state.flags.gameCleared;
    state.badges = [];
    state.currentMap = data.gymMapId;
    state.visitedMaps = Array.from(new Set([...state.visitedMaps, data.gymMapId, data.dungeonMapId]));
    state.playerX = 13;
    state.playerY = 5;
    state.facing = 'up';
    state.activeBattle = null;
    save();
    window.__wordPokemon.game.scene.getScene('WorldScene').scene.restart();
  }, chapter);
  await waitWorldMap(gymMapId);

  // 1. Leader refuses challenge before badges/trainer flags are complete.
  const expectedBlocked = chapter.blockedDialogue[0] ?? '';
  const expectedBlockedBody = expectedBlocked.includes('：')
    ? expectedBlocked.slice(expectedBlocked.indexOf('：') + 1).trim()
    : expectedBlocked;
  await page.keyboard.press('e');
  await page.waitForSelector('.dialogue-box', { timeout: 6000 });
  await page.waitForFunction(
    (expected) => (document.querySelector('.dialogue-text')?.textContent ?? '').trim() === expected,
    expectedBlockedBody,
    { timeout: 6000 }
  );
  const blocked = await page.evaluate(() => ({
    text: document.querySelector('.dialogue-text')?.textContent ?? '',
    battle: window.__wordPokemon.game.scene.isActive('BattleScene'),
    activeBattle: window.__wordPokemon.state.activeBattle
  }));
  await closeDialogues();
  if (!blocked.text.includes(expectedBlockedBody.slice(0, 8)) || blocked.battle || blocked.activeBattle) {
    throw new Error(`[${chapter.chapterId}] leader must be blocked before prerequisites: ${JSON.stringify({ blocked, expectedBlocked })}`);
  }

  // 2. Leader battle starts, awards badge and opens the badge ending once won.
  await page.evaluate((data) => {
    const { state, save } = window.__wordPokemon;
    data.trainerFlags.forEach((flag) => { state.flags[flag] = true; });
    data.leaderRequireFlags.forEach((flag) => { state.flags[flag] = true; });
    state.badges = [...data.requiredBadges];
    delete state.flags[data.leaderFlag];
    delete state.flags.endingPending;
    save();
  }, chapter);

  await interactUntilBattle();
  const leaderBattle = await page.evaluate(() => {
    const battle = window.__wordPokemon.state.activeBattle;
    return {
      mode: battle?.mode ?? null,
      title: battle?.title ?? '',
      badge: battle?.badge ?? null,
      flagsOnWin: battle?.flagsOnWin ?? [],
      teamLength: battle?.enemyTeam?.length ?? 0,
      rewardCoins: battle?.rewardCoins ?? 0,
      finalBattle: battle?.finalBattle ?? false
    };
  });
  if (
    leaderBattle.mode !== 'gym' ||
    leaderBattle.badge !== chapter.leaderBadgeId ||
    !leaderBattle.flagsOnWin.includes(chapter.leaderFlag) ||
    !leaderBattle.title.includes(chapter.leaderName) ||
    leaderBattle.finalBattle
  ) {
    throw new Error(`[${chapter.chapterId}] leader battle snapshot incorrect: ${JSON.stringify(leaderBattle)}`);
  }
  await winBattle();
  const leaderResult = await page.evaluate((data) => {
    const { state } = window.__wordPokemon;
    return {
      resultTitle: document.querySelector('.battle-result-panel h2')?.textContent?.trim() ?? '',
      resultText: document.querySelector('.battle-result-panel p')?.textContent?.trim() ?? '',
      badges: [...state.badges],
      leaderFlag: state.flags[data.leaderFlag] === true,
      endingPending: state.flags.endingPending === true,
      gameCleared: state.flags.gameCleared === true,
      activeBattle: state.activeBattle
    };
  }, chapter);
  if (
    !leaderResult.resultTitle.includes('道馆挑战胜利') ||
    !leaderResult.badges.includes(chapter.leaderBadgeId) ||
    !leaderResult.leaderFlag ||
    !leaderResult.endingPending ||
    leaderResult.gameCleared ||
    leaderResult.activeBattle !== null
  ) {
    throw new Error(`[${chapter.chapterId}] leader result incorrect: ${JSON.stringify(leaderResult)}`);
  }
  await page.locator('#battle-result-continue').click();
  await page.waitForSelector('.ending-title', { timeout: 8000 });
  const ending = await page.evaluate(() => ({
    title: document.querySelector('.ending-title')?.textContent?.trim() ?? '',
    kicker: document.querySelector('.modal-kicker')?.textContent?.trim() ?? ''
  }));
  if (ending.title !== `${chapter.leaderBadgeName} GET!`) {
    throw new Error(`[${chapter.chapterId}] gym ending title incorrect: ${JSON.stringify({ ending, expected: `${chapter.leaderBadgeName} GET!` })}`);
  }
  await page.locator('#ending-continue').click();
  await waitWorldMap(gymMapId);
  const afterEnding = await page.evaluate(() => ({
    endingPending: window.__wordPokemon.state.flags.endingPending ?? null,
    currentMap: window.__wordPokemon.state.currentMap
  }));
  if (afterEnding.endingPending) {
    throw new Error(`[${chapter.chapterId}] endingPending was not cleared: ${JSON.stringify(afterEnding)}`);
  }

  let finalResult = null;
  if (isFinal) {
    await page.evaluate((data) => {
      const { state, save } = window.__wordPokemon;
      delete state.flags[data.bossFlag];
      delete state.flags.gameCleared;
      delete state.flags.endingPending;
      state.currentMap = data.dungeonMapId;
      state.playerX = 13;
      state.playerY = 7;
      state.facing = 'up';
      save();
      window.__wordPokemon.game.scene.getScene('WorldScene').scene.restart();
    }, chapter);
    await waitWorldMap(dungeonMapId);
    await interactUntilBattle();
    const bossBattle = await page.evaluate(() => {
      const battle = window.__wordPokemon.state.activeBattle;
      return {
        mode: battle?.mode,
        title: battle?.title,
        finalBattle: battle?.finalBattle,
        flagsOnWin: battle?.flagsOnWin,
        teamLength: battle?.enemyTeam?.length
      };
    });
    if (
      bossBattle.mode !== 'boss' ||
      bossBattle.finalBattle !== true ||
      !bossBattle.flagsOnWin?.includes(chapter.bossFlag) ||
      !bossBattle.title?.includes('守关 Boss') ||
      bossBattle.teamLength !== 4
    ) {
      throw new Error(`[${chapter.chapterId}] final boss snapshot incorrect: ${JSON.stringify(bossBattle)}`);
    }
    await winBattle();
    const bossResult = await page.evaluate((data) => {
      const { state } = window.__wordPokemon;
      return {
        title: document.querySelector('.battle-result-panel h2')?.textContent?.trim() ?? '',
        text: document.querySelector('.battle-result-panel p')?.textContent?.trim() ?? '',
        bossFlag: state.flags[data.bossFlag] === true,
        gameCleared: state.flags.gameCleared === true,
        endingPending: state.flags.endingPending === true
      };
    }, chapter);
    if (
      bossResult.title !== '关都冠军诞生！' ||
      !bossResult.bossFlag ||
      !bossResult.gameCleared ||
      !bossResult.endingPending
    ) {
      throw new Error(`[${chapter.chapterId}] final boss result incorrect: ${JSON.stringify(bossResult)}`);
    }
    await page.locator('#battle-result-continue').click();
    await page.waitForSelector('.ending-title', { timeout: 8000 });
    const finalEnding = await page.evaluate(() => ({
      title: document.querySelector('.ending-title')?.textContent?.trim() ?? '',
      kicker: document.querySelector('.modal-kicker')?.textContent?.trim() ?? '',
      copy: document.querySelector('.ending-copy')?.textContent?.trim() ?? ''
    }));
    if (
      finalEnding.title !== '关都冠军诞生！' ||
      !finalEnding.kicker.includes('通关纪念') ||
      !finalEnding.copy.includes('冠军青绿')
    ) {
      throw new Error(`[${chapter.chapterId}] final ending content incorrect: ${JSON.stringify(finalEnding)}`);
    }
    await page.locator('#ending-continue').click();
    await waitWorldMap(dungeonMapId);
    finalResult = await page.evaluate((data) => ({
      gameCleared: window.__wordPokemon.state.flags.gameCleared === true,
      bossFlag: window.__wordPokemon.state.flags[data.bossFlag] === true
    }), chapter);
  }

  results.push({
    chapter: chapter.chapterId,
    blocked: true,
    badge: leaderResult.badges.includes(chapter.leaderBadgeId),
    ending: ending.title,
    final: finalResult
  });
  console.log(`PASS ${chapter.chapterId}: leader blocked+battle+ending${isFinal ? ' + final boss' : ''}`);
}

if (errors.length > 0) throw new Error(errors.join('\n'));
console.log('ALL CHAPTER RUNTIME CHECKS PASSED', JSON.stringify(results));
await browser.close();
