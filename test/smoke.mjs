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
const press = async (key, count) => {
  for (let i = 0; i < count; i += 1) {
    await page.keyboard.press(key);
    await wait(190);
  }
};
const answerCurrent = async () => {
  const question = await page.evaluate(() => window.__wordPokemon?.ui.lastQuestion);
  if (!question) throw new Error('No active question');
  await page.locator(`.answer-button[data-option="${question.answer.replace(/"/g, '&quot;')}"]`).click();
  await wait(250);
  await page.click('#question-continue');
  await wait(300);
};

await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
await wait(1800);
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: 'domcontentloaded' });
await wait(1800);
await page.click('#title-new');
await wait(1100);
if ((await page.locator('.hero-card').count()) !== 4) throw new Error('Character chooser missing');
await page.click('[data-character="red"]');
await wait(1100);
if ((await page.locator('#hud .hud-map').textContent()) !== '真新镇') {
  throw new Error('World screen did not start in 真新镇');
}

const stepsBefore = await page.evaluate(() => window.__wordPokemon.state.totalSteps);
await page.locator('.dpad-button.down').click();
await wait(500);
const stepsAfter = await page.evaluate(() => window.__wordPokemon.state.totalSteps);
if (stepsAfter <= stepsBefore) throw new Error('D-pad movement did not update steps');
await page.evaluate(() => {
  const state = window.__wordPokemon.state;
  state.playerX = 8;
  state.playerY = 7;
  state.facing = 'left';
  window.__wordPokemon.save();
  window.__wordPokemon.game.scene.stop('WorldScene');
  window.__wordPokemon.game.scene.start('WorldScene');
});
await wait(900);
await page.keyboard.press('e');
await wait(700);
for (let i = 0; i < 10; i += 1) {
  if (!(await page.locator('#dialogue-layer:not(.hidden)').count())) break;
  await page.locator('.dialogue-box').click();
  await wait(180);
}
await wait(300);
await page.waitForSelector('.starter-card', { timeout: 5000 }).catch(() => {});
if ((await page.locator('.starter-card').count()) !== 3) throw new Error('Starter chooser missing');
await page.click('[data-species="bulbasaur"]');
await wait(600);
for (let i = 0; i < 10; i += 1) {
  if (!(await page.locator('#dialogue-layer:not(.hidden)').count())) break;
  await page.locator('.dialogue-box').click();
  await wait(180);
}
const starterState = await page.evaluate(() => window.__wordPokemon?.state);
if (starterState?.starterId !== 'bulbasaur' || starterState?.party.length !== 1) {
  throw new Error('Starter was not added to party');
}

await page.evaluate(() => {
  const state = window.__wordPokemon.state;
  state.flags.hasStarter = true;
  state.currentMap = 'route1';
  state.playerX = 12;
  state.playerY = 13;
  window.__wordPokemon.save();
  window.__wordPokemon.game.scene.stop('WorldScene');
  window.__wordPokemon.game.scene.start('WorldScene');
});
await wait(1000);
if ((await page.locator('#hud .hud-map').textContent()) !== '1 号道路') {
  throw new Error('Route 1 map did not load');
}

await page.evaluate(() => {
  const state = window.__wordPokemon.state;
  state.activeBattle = {
    id: 'smoke-battle',
    mode: 'wild',
    title: '野生的波波出现了！',
    enemyTeam: [{
      uid: 'enemy',
      speciesId: 'pidgey',
      level: 4,
      hp: 1,
      maxHp: 40,
      moves: [{ id: 'gust', name: '起风', type: 'flying', quiz: 'listen', power: 8, description: '' }]
    }],
    enemyIndex: 0,
    playerIndex: 0,
    turn: 0,
    sourceMap: 'route1',
    flagsOnWin: [],
    rewardCoins: 10,
    catchableSpeciesId: 'pidgey',
    log: []
  };
  window.__wordPokemon.save();
  window.__wordPokemon.game.scene.stop('WorldScene');
  window.__wordPokemon.game.scene.start('BattleScene');
});
await wait(1800);
if ((await page.locator('.move-button').count()) !== 4) throw new Error('Battle moves did not render');
await page.locator('.move-button').first().click();
await wait(800);
await answerCurrent();
await wait(1800);
if (!(await page.locator('.battle-result-panel').count())) throw new Error('Battle result did not render');

await page.reload({ waitUntil: 'domcontentloaded' });
await wait(1800);
if (!(await page.locator('#title-continue').count())) throw new Error('Continue button missing after reload');
await page.click('#title-continue');
await wait(1300);
const restored = await page.evaluate(() => window.__wordPokemon?.state);
if (restored?.party.length !== 1 || restored?.currentMap !== 'route1') {
  throw new Error('Save/continue did not restore progress');
}

for (const character of ['misty', 'may', 'brendan']) {
  await page.reload({ waitUntil: 'domcontentloaded' });
  await wait(1500);
  await page.click('#title-new');
  await wait(450);
  await page.click('#confirm-new-game');
  await wait(450);
  await page.click(`[data-character="${character}"]`);
  await wait(900);
  const chosen = await page.evaluate(() => window.__wordPokemon?.state);
  if (chosen?.playerCharacter !== character) throw new Error(`Character ${character} was not saved`);
  if ((await page.locator('#hud .hud-map').textContent()) !== '真新镇') {
    throw new Error(`World screen failed for ${character}`);
  }
}

if (errors.length > 0) throw new Error(errors.join('\n'));
console.log('OK: title, all characters, starter, world, battle, question, save/continue');
await browser.close();
