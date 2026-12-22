import { chromium } from 'playwright';
import { statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const BASE_URL = process.env.BASE_URL ?? 'http://127.0.0.1:5173';
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`console: ${message.text()}`);
});
page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
const trainerPortraitRequests = new Set();
const trainerBackPortraitRequests = new Set();
page.on('request', (request) => {
  const portraitMatch = request.url().match(/\/q-portraits\/(trainer_[^/?]+)\.png/);
  if (portraitMatch) trainerPortraitRequests.add(portraitMatch[1]);
  const backPortraitMatch = request.url().match(/\/q-portraits-back\/(trainer_[^/?]+)\.png/);
  if (backPortraitMatch) trainerBackPortraitRequests.add(backPortraitMatch[1]);
});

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
  await page.waitForSelector('#question-input', { timeout: 5000 });
  const fillHint = (await page.locator('.question-fill-hint').textContent()) ?? '';
  if (!fillHint.includes('填空')) throw new Error('Fill-in-the-blank hint is missing');
  const hint = (await page.locator('.question-hint').textContent()) ?? '';
  const hintEnCount = await page.locator('.question-hint-en').count();
  const hintEn = hintEnCount > 0 ? (await page.locator('.question-hint-en').textContent()) ?? '' : '';
  if (!hint.includes('提示') || (hintEnCount > 0 && !hintEn.includes('English clue:'))) {
    throw new Error('Question hints must include Chinese guidance and a valid English clue when available');
  }
  if ((await page.locator('.answer-button, .question-options').count()) !== 0) {
    throw new Error('Choice buttons should not exist in question UI');
  }
  const typed = `  ${question.answer.toUpperCase().replace(/\s+/g, '  ')}  `;
  await page.locator('#question-input').fill(typed);
  await page.locator('#question-input').press('Enter');
  await page.waitForSelector('.question-feedback.show', { timeout: 5000 });
  await page.locator('#question-continue').click();
  await wait(320);
};
const answerWrongCurrent = async () => {
  await page.waitForSelector('#question-input', { timeout: 5000 });
  await page.locator('#question-input').fill('zzzz-not-the-answer');
  await page.locator('#question-input').press('Enter');
  await page.waitForSelector('.question-feedback.show', { timeout: 5000 });
  await page.locator('#question-continue').click();
  await wait(320);
};
const startNewPlayer = async (targetPage, name, character, configureTextbooks) => {
  await targetPage.click('#title-new');
  await targetPage.waitForSelector('#player-name-input', { timeout: 6000 });
  await targetPage.locator('#player-name-input').fill(name);
  await targetPage.click('#confirm-player-name');
  await targetPage.waitForSelector(`[data-character="${character}"]`, { timeout: 6000 });
  await targetPage.click(`[data-character="${character}"]`);
  await targetPage.waitForSelector('#confirm-textbooks', { timeout: 6000 });
  if (configureTextbooks) await configureTextbooks(targetPage);
  await targetPage.click('#confirm-textbooks');
};
const continuePlayer = async (targetPage, name) => {
  await targetPage.waitForSelector('#title-continue', { timeout: 12000 });
  await targetPage.click('#title-continue');
  await targetPage.waitForSelector('.player-profile-card', { timeout: 6000 });
  const card = name
    ? targetPage.locator(`.player-profile-card[data-player-name="${name}"]`)
    : targetPage.locator('.player-profile-card').first();
  await card.click();
};

await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
await wait(1800);
await page.evaluate(() => localStorage.clear());
trainerPortraitRequests.clear();
trainerBackPortraitRequests.clear();
await page.reload({ waitUntil: 'domcontentloaded' });
await wait(1800);

const trainerPortraitAssets = await page.evaluate(async () => {
  const { TRAINER_PORTRAIT_KEYS } = await import('/src/game/art/trainer-art.ts');
  const textures = window.__wordPokemon?.game?.textures;
  return TRAINER_PORTRAIT_KEYS.map((key) => {
    if (!textures?.exists(key)) return { key, exists: false };
    const source = textures.get(key).getSourceImage();
    return {
      key,
      exists: true,
      tagName: source?.tagName ?? '',
      width: source?.naturalWidth ?? source?.width ?? 0,
      height: source?.naturalHeight ?? source?.height ?? 0
    };
  });
});
if (
  trainerPortraitAssets.length !== 14 ||
  trainerPortraitAssets.some((portrait) =>
    !portrait.exists ||
    portrait.tagName !== 'IMG' ||
    portrait.width !== 640 ||
    portrait.height !== 800 ||
    !trainerPortraitRequests.has(portrait.key)
  )
) {
  throw new Error(`Static Q-style trainer portraits must preload as 640x800 images from public/q-portraits: ${JSON.stringify({ assets: trainerPortraitAssets, requests: [...trainerPortraitRequests] })}`);
}

const trainerBackPortraitAssets = await page.evaluate(async () => {
  const { TRAINER_BACK_PORTRAIT_KEYS, trainerBackPortraitTextureKey } = await import('/src/game/art/trainer-art.ts');
  const textures = window.__wordPokemon?.game?.textures;
  return TRAINER_BACK_PORTRAIT_KEYS.map((key) => {
    const textureKey = trainerBackPortraitTextureKey(key);
    if (!textures?.exists(textureKey)) return { key, textureKey, exists: false };
    const source = textures.get(textureKey).getSourceImage();
    return {
      key,
      textureKey,
      exists: true,
      tagName: source?.tagName ?? '',
      width: source?.naturalWidth ?? source?.width ?? 0,
      height: source?.naturalHeight ?? source?.height ?? 0
    };
  });
});
if (
  trainerBackPortraitAssets.length !== 4 ||
  trainerBackPortraitRequests.size !== 4 ||
  trainerBackPortraitAssets.some((portrait) =>
    !portrait.exists ||
    portrait.tagName !== 'IMG' ||
    portrait.width !== 640 ||
    portrait.height !== 800 ||
    !trainerBackPortraitRequests.has(portrait.key)
  )
) {
  throw new Error(`Static Q-style back portraits must preload only the four protagonist images from public/q-portraits-back: ${JSON.stringify({ assets: trainerBackPortraitAssets, requests: [...trainerBackPortraitRequests] })}`);
}

const explorationAtlases = await page.evaluate(async () => {
  const {
    CHARACTER_TEXTURE_KEYS,
    CHARACTER_PORTRAIT_BY_KEY,
    CHARACTER_FRAME_WIDTH,
    CHARACTER_FRAME_HEIGHT,
    CHARACTER_BASELINE_Y
  } = await import('/src/game/art/character-art.ts');
  const chibi = await import('/src/game/art/chibi-art.ts');
  const { TRAINER_BACK_PORTRAIT_KEYS, trainerBackPortraitTextureKey } = await import('/src/game/art/trainer-art.ts');
  const textures = window.__wordPokemon.game.textures;
  const backReferenceCanvas = document.createElement('canvas');
  backReferenceCanvas.width = CHARACTER_FRAME_WIDTH;
  backReferenceCanvas.height = CHARACTER_FRAME_HEIGHT;
  const backReferenceContext = backReferenceCanvas.getContext('2d');
  const drawBackReference = (key, pose) => {
    backReferenceContext.clearRect(0, 0, CHARACTER_FRAME_WIDTH, CHARACTER_FRAME_HEIGHT);
    backReferenceContext.save();
    backReferenceContext.translate(CHARACTER_FRAME_WIDTH / 2, CHARACTER_BASELINE_Y);
    chibi.drawChibiSprite(backReferenceContext, chibi.resolveChibiLook(key), 'back', pose);
    backReferenceContext.restore();
    return backReferenceContext.getImageData(0, 0, CHARACTER_FRAME_WIDTH, CHARACTER_FRAME_HEIGHT).data;
  };
  const compareVisiblePixels = (first, second) => {
    let changed = 0;
    let visible = 0;
    for (let index = 0; index < first.length; index += 4) {
      const firstVisible = first[index + 3] >= 64;
      const secondVisible = second[index + 3] >= 64;
      if (firstVisible || secondVisible) visible += 1;
      if (firstVisible !== secondVisible) {
        changed += 1;
        continue;
      }
      if (
        firstVisible &&
        Math.max(
          Math.abs(first[index] - second[index]),
          Math.abs(first[index + 1] - second[index + 1]),
          Math.abs(first[index + 2] - second[index + 2])
        ) > 32
      ) {
        changed += 1;
      }
    }
    return { visible: Math.round((changed / Math.max(1, visible)) * 10000) / 100, changed };
  };
  const bestShiftMismatch = (first, second, fromY, toY) => {
    let best = 100;
    for (let shiftY = -6; shiftY <= 6; shiftY += 1) {
      for (let shiftX = -6; shiftX <= 6; shiftX += 1) {
        let changed = 0;
        let total = 0;
        for (let y = fromY; y < toY; y += 1) {
          const movedY = y + shiftY;
          if (movedY < fromY || movedY >= toY) continue;
          for (let x = 0; x < CHARACTER_FRAME_WIDTH; x += 1) {
            const movedX = x + shiftX;
            if (movedX < 0 || movedX >= CHARACTER_FRAME_WIDTH) continue;
            const firstIndex = (y * CHARACTER_FRAME_WIDTH + x) * 4;
            const secondIndex = (movedY * CHARACTER_FRAME_WIDTH + movedX) * 4;
            const firstVisible = first[firstIndex + 3] >= 64;
            const secondVisible = second[secondIndex + 3] >= 64;
            let delta = 255;
            if (firstVisible === secondVisible) {
              delta = firstVisible
                ? Math.max(
                    Math.abs(first[firstIndex] - second[secondIndex]),
                    Math.abs(first[firstIndex + 1] - second[secondIndex + 1]),
                    Math.abs(first[firstIndex + 2] - second[secondIndex + 2])
                  )
                : 0;
            }
            if (delta > 32) changed += 1;
            total += 1;
          }
        }
        best = Math.min(best, (changed / Math.max(1, total)) * 100);
      }
    }
    return Math.round(best * 100) / 100;
  };
  return CHARACTER_TEXTURE_KEYS.map((key) => {
    if (!textures.exists(key)) return { key, exists: false };
    const texture = textures.get(key);
    const source = texture.getSourceImage();
    const numericFrames = texture.getFrameNames().filter((name) => /^\d+$/.test(name));
    const frames = [];
    const framePixels = [];
    if (source && typeof source.getContext === 'function') {
      const context = source.getContext('2d');
      for (let index = 0; index < 9; index += 1) {
        const pixels = context.getImageData(
          index * CHARACTER_FRAME_WIDTH,
          0,
          CHARACTER_FRAME_WIDTH,
          CHARACTER_FRAME_HEIGHT
        ).data;
        framePixels.push(pixels);
        let minX = CHARACTER_FRAME_WIDTH;
        let minY = CHARACTER_FRAME_HEIGHT;
        let maxX = -1;
        let maxY = -1;
        let opaqueCount = 0;
        for (let y = 0; y < CHARACTER_FRAME_HEIGHT; y += 1) {
          for (let x = 0; x < CHARACTER_FRAME_WIDTH; x += 1) {
            if (pixels[(y * CHARACTER_FRAME_WIDTH + x) * 4 + 3] < 64) continue;
            opaqueCount += 1;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
        frames.push({ index, minX, minY, maxX, maxY, opaqueCount });
      }
    }
    const gaitLimbChanges = framePixels.length === 9
      ? [[3, 4], [5, 6], [7, 8]].map(([first, second]) => bestShiftMismatch(framePixels[first], framePixels[second], 108, 176))
      : [];
    const backReferences = framePixels.length === 9
      ? [[1, 'idle'], [5, 'stepA'], [6, 'stepB']].map(([frame, pose]) =>
          compareVisiblePixels(framePixels[frame], drawBackReference(key, pose))
        )
      : [];
    const frontVsBack = framePixels.length === 9
      ? compareVisiblePixels(framePixels[0], framePixels[1])
      : { visible: 0, changed: 0 };
    const expectedPortrait = CHARACTER_PORTRAIT_BY_KEY[key];
    const expectedBackPortrait = TRAINER_BACK_PORTRAIT_KEYS.includes(expectedPortrait)
      ? trainerBackPortraitTextureKey(expectedPortrait)
      : null;
    return {
      key,
      exists: true,
      width: source?.width ?? 0,
      height: source?.height ?? 0,
      numericFrames: numericFrames.length,
      sourcePortrait: texture.customData?.sourcePortrait ?? null,
      usesQPortrait: texture.customData?.usesQPortrait === true,
      backSourcePortrait: texture.customData?.backSourcePortrait ?? null,
      usesQBackPortrait: texture.customData?.usesQBackPortrait === true,
      expectedPortrait,
      expectedBackPortrait,
      frames,
      gaitLimbChanges,
      backReferences,
      frontVsBack
    };
  });
});
const qBackAtlases = explorationAtlases.filter((atlas) => atlas.usesQBackPortrait);
const proceduralBackAtlases = explorationAtlases.filter((atlas) => !atlas.usesQBackPortrait);
if (
  explorationAtlases.length !== 15 ||
  qBackAtlases.length !== 5 ||
  proceduralBackAtlases.length !== 10 ||
  explorationAtlases.some((atlas) =>
    !atlas.exists ||
    atlas.width !== 1152 ||
    atlas.height !== 192 ||
    atlas.numericFrames !== 9 ||
    !atlas.usesQPortrait ||
    atlas.sourcePortrait !== atlas.expectedPortrait ||
    atlas.usesQBackPortrait !== (atlas.expectedBackPortrait !== null) ||
    atlas.backSourcePortrait !== atlas.expectedBackPortrait ||
    atlas.frames.length !== 9 ||
    atlas.frames.some((frame) =>
      frame.opaqueCount < 1000 ||
      frame.minX < 0 ||
      frame.maxX >= 128 ||
      frame.minY < 0 ||
      frame.maxY >= 192
    ) ||
    atlas.gaitLimbChanges.length !== 3 ||
    atlas.gaitLimbChanges.some((change) => change < 9) ||
    atlas.backReferences.length !== 3 ||
    (atlas.usesQBackPortrait
      ? atlas.backReferences.some((match) => match.visible < 50)
      : atlas.backReferences.some((match) => match.visible > 0.2)) ||
    atlas.frontVsBack.visible < 60
  )
) {
  throw new Error(`Exploration character atlases must keep Q-style front portraits unclipped, animate limbs, apply the four Q-style back portraits to the four heroes and Misty NPC, and fall back to procedural back views for other NPCs: ${JSON.stringify(explorationAtlases)}`);
}

const titleMusic = await page.evaluate(() => window.__wordPokemon?.audio.getDebugState());
if (
  !titleMusic?.supported ||
  titleMusic.track !== 'title' ||
  !titleMusic.enabled ||
  titleMusic.sfxEnabled !== true ||
  Math.abs(titleMusic.volume - 0.35) > 0.001 ||
  Math.abs(titleMusic.sfxVolume - 0.55) > 0.001
) {
  throw new Error(`Title music did not initialize from settings: ${JSON.stringify(titleMusic)}`);
}

const runStudyFlow = async () => {
const studyFixture = await page.evaluate(async () => {
  const { ui, state } = window.__wordPokemon;
  const vocab = await import('/src/game/data/vocabulary.ts');
  const definitions = await import('/src/game/data/definitions.ts');
  const word = vocab.WORDS.find((entry) => entry.word === 'a knife and fork');
  if (!word) throw new Error('Study fixture word is missing');
  window.__studyWordId = word.id;
  window.__studyBefore = JSON.stringify(state.wordProgress[word.id] ?? null);
  window.__studyResult = null;
  window.__studyPromise = ui.askQuestion(
    {
      kind: 'meaning',
      word,
      prompt: word.meaning,
      promptZh: '看中文，写出英文单词/短语',
      hint: '学习流程测试',
      hintEn: definitions.englishDefinitionFor(word.id),
      answer: word.word,
      speakText: word.word
    },
    { mode: 'battle', label: '学习测试' }
  );
  window.__studyPromise.then((value) => {
    window.__studyResult = value;
  });
  return {
    word: word.word,
    meaning: word.meaning,
    definition: definitions.englishDefinitionFor(word.id)
  };
});
await page.waitForSelector('#question-learn', { timeout: 5000 });
await page.click('#question-learn');
await page.waitForSelector('.study-panel[data-study-step="recognize"]', { timeout: 5000 });
const recognized = await page.evaluate(() => ({
  word: document.querySelector('.study-word')?.textContent?.trim() ?? '',
  meaning: document.querySelector('.study-meaning')?.textContent?.trim() ?? '',
  definition: document.querySelector('.study-definition-box p')?.textContent?.trim() ?? '',
  hasSpeaker: Boolean(document.querySelector('#study-speaker'))
}));
if (
  recognized.word !== studyFixture.word ||
  recognized.meaning !== studyFixture.meaning ||
  recognized.definition !== studyFixture.definition ||
  !recognized.hasSpeaker
) {
  throw new Error(`Study recognition card is incomplete: ${JSON.stringify(recognized)}`);
}
await page.click('#study-next');
await page.waitForSelector('.study-panel[data-study-step="chunk"]', { timeout: 5000 });
const chunkText = (await page.locator('.study-chunks').textContent()) ?? '';
if (!['a', 'knife', 'and', 'fork'].every((chunk) => chunkText.includes(chunk))) {
  throw new Error(`Study chunks must preserve real phrase parts: ${chunkText}`);
}
await page.click('#study-next');
await page.waitForSelector('.study-panel[data-study-step="spell"]', { timeout: 5000 });
await page.locator('#study-input').fill(studyFixture.word.toUpperCase());
await page.locator('#study-input').press('Enter');
await page.waitForSelector('.study-feedback.good', { timeout: 5000 });
await page.click('#study-next');
await page.waitForSelector('.study-panel[data-study-step="recall"]', { timeout: 5000 });
const recallMask = await page.locator('.study-mask').getAttribute('data-mask');
const recallLetters = [...studyFixture.word].filter((letter) => /[a-z]/i.test(letter)).length;
const hiddenLetters = [...(recallMask ?? '')].filter((letter) => letter === '_').length;
if (hiddenLetters < Math.ceil(recallLetters * 0.5)) {
  throw new Error(`Study recall must hide at least half the letters: ${JSON.stringify({ recallMask, recallLetters })}`);
}
await page.locator('#study-input').fill(studyFixture.word);
await page.locator('#study-input').press('Enter');
await page.waitForSelector('.study-feedback.good', { timeout: 5000 });
const progressAfterStudy = await page.evaluate(() => JSON.stringify(
  window.__wordPokemon.state.wordProgress[window.__studyWordId] ?? null
));
if (progressAfterStudy !== await page.evaluate(() => window.__studyBefore)) {
  throw new Error('Studying a word must not write answer progress');
}
await page.click('#study-return');
await page.waitForSelector('#question-input', { timeout: 5000 });
const returnedToQuestion = await page.evaluate(() => ({
  value: document.querySelector('#question-input')?.value ?? null,
  learnDisabled: Boolean(document.querySelector('#question-learn')?.disabled),
  learnText: document.querySelector('#question-learn')?.textContent?.trim() ?? '',
  studyPanels: document.querySelectorAll('.study-panel').length
}));
if (
  returnedToQuestion.value !== '' ||
  !returnedToQuestion.learnDisabled ||
  !returnedToQuestion.learnText.includes('已学习') ||
  returnedToQuestion.studyPanels !== 0
) {
  throw new Error(`Study must return to a fresh original question exactly once: ${JSON.stringify(returnedToQuestion)}`);
}
await page.evaluate(() => document.querySelector('#question-learn')?.click());
await wait(120);
if ((await page.locator('.study-panel').count()) !== 0) {
  throw new Error('A question must not be studied more than once');
}
await page.locator('#question-input').fill(studyFixture.word.toUpperCase());
await page.locator('#question-input').press('Enter');
await page.waitForSelector('.question-feedback.show', { timeout: 5000 });
await page.locator('#question-continue').click();
await page.waitForFunction(() => window.__studyResult !== null, null, { timeout: 5000 });
const studyResult = await page.evaluate(() => ({
  result: window.__studyResult,
  progress: JSON.stringify(window.__wordPokemon.state.wordProgress[window.__studyWordId] ?? null),
  before: window.__studyBefore
}));
if (studyResult.result !== true || studyResult.progress !== studyResult.before) {
  throw new Error(`Study flow must resolve the original answer without changing progress: ${JSON.stringify(studyResult)}`);
}
};

const mapMusicTracks = await page.evaluate(async () => {
  const { musicTrackForMap } = await import('/src/game/core/audio-manager.ts');
  const { MAPS } = await import('/src/game/data/maps.ts');
  return Object.fromEntries(Object.keys(MAPS).map((mapId) => [mapId, musicTrackForMap(mapId)]));
});
const expectedMapMusic = {
  pallet: 'town',
  viridian: 'town',
  pewter: 'town',
  route1: 'route',
  'route1-meadow': 'route',
  'route1-grove': 'route',
  'route1-hill': 'route',
  'route1-north': 'route',
  route2: 'route',
  'route2-grove': 'route',
  forest: 'forest',
  'forest-deep': 'forest',
  'forest-north': 'forest',
  cave: 'cave',
  'cave-depths-1': 'cave',
  'cave-depths-2': 'cave',
  'cave-core': 'cave',
  lab: 'indoor',
  centerPallet: 'indoor',
  martPallet: 'indoor',
  centerViridian: 'indoor',
  martViridian: 'indoor',
  centerPewter: 'indoor',
  martPewter: 'indoor',
  gym: 'gym',
  'world-cerulean': 'route',
  'world-cerulean-gym': 'gym',
  'world-vermilion': 'route',
  'world-vermilion-gym': 'gym',
  'world-celadon': 'route',
  'world-celadon-gym': 'gym',
  'world-fuchsia': 'route',
  'world-fuchsia-gym': 'gym',
  'world-cinnabar': 'route',
  'world-cinnabar-gym': 'gym',
  'world-indigo': 'route',
  'world-indigo-gym': 'gym',
  'world-champion': 'route',
  'world-champion-gym': 'gym',
  'pallet-cavern': 'cave',
  'viridian-cavern': 'cave',
  'pewter-mine': 'cave',
  'world-cerulean-dungeon': 'cave',
  'world-vermilion-dungeon': 'cave',
  'world-celadon-dungeon': 'cave',
  'world-fuchsia-dungeon': 'cave',
  'world-cinnabar-dungeon': 'cave',
  'world-indigo-dungeon': 'cave',
  'world-champion-dungeon': 'cave'
};
const mapMusicMismatch = Object.entries(expectedMapMusic).filter(([mapId, track]) => mapMusicTracks[mapId] !== track);
const expectedMusicForNewMap = (mapId) => {
  if (mapId.endsWith('-center') || mapId.endsWith('-mart')) return 'indoor';
  if (mapId.endsWith('-gym')) return 'gym';
  if (mapId.includes('-dungeon') || mapId.endsWith('-cavern') || mapId === 'pewter-mine') return 'cave';
  if (mapId.includes('-route') || mapId.startsWith('world-')) return 'route';
  return null;
};
const newMapMusicMismatch = Object.entries(mapMusicTracks)
  .filter(([mapId, track]) => !(mapId in expectedMapMusic) && expectedMusicForNewMap(mapId) !== track);
if (
  mapMusicMismatch.length > 0 ||
  newMapMusicMismatch.length > 0 ||
  Object.keys(mapMusicTracks).length !== (await page.evaluate(async () => Object.keys((await import('/src/game/data/maps.ts')).MAPS).length))
) {
  throw new Error('Map-scene music mapping is wrong: ' + JSON.stringify({ mapMusicMismatch, newMapMusicMismatch, mapMusicTracks }));
}

const battleMusicTracks = await page.evaluate(async () => {
  const { musicTrackForBattle } = await import('/src/game/core/audio-manager.ts');
  return Object.fromEntries(['wild', 'trainer', 'rocket', 'gym', 'boss'].map((mode) => [mode, musicTrackForBattle(mode)]));
});
const expectedBattleMusic = {
  wild: 'battle',
  trainer: 'battle-trainer',
  rocket: 'battle-rocket',
  gym: 'battle-gym',
  boss: 'battle-boss'
};
const battleMusicMismatch = Object.entries(expectedBattleMusic).filter(([mode, track]) => battleMusicTracks[mode] !== track);
if (battleMusicMismatch.length > 0 || Object.keys(battleMusicTracks).length !== Object.keys(expectedBattleMusic).length) {
  throw new Error('Battle-mode music mapping is wrong: ' + JSON.stringify(battleMusicTracks));
}

const musicCatalog = await page.evaluate(async () => {
  const { TRACKS, MUSIC_LICENSE } = await import('/src/game/core/audio-tracks.ts');
  return {
    tracks: Object.entries(TRACKS).map(([id, definition]) => ({ id, ...definition })),
    license: MUSIC_LICENSE
  };
});
const expectedLicense = {
  artist: 'Kevin MacLeod',
  sourceLabel: 'incompetech.com',
  catalogUrl: 'https://incompetech.com/music/royalty-free/music.html',
  licenseName: 'Creative Commons Attribution 4.0 International',
  licenseShort: 'CC BY 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/'
};
const licenseMismatch = Object.entries(expectedLicense).filter(([key, value]) => musicCatalog.license[key] !== value);
const hasText = (value) => typeof value === 'string' && value.trim().length > 0;
if (
  musicCatalog.tracks.length !== 13 ||
  musicCatalog.tracks.some((track) =>
    !hasText(track.title) ||
    !hasText(track.mood) ||
    !hasText(track.description) ||
    !/^audio\/music\/[a-z0-9-]+\.mp3$/.test(track.file) ||
    !Number.isFinite(track.bpm) || track.bpm < 60 || track.bpm > 220 ||
    !Number.isFinite(track.gain) || track.gain <= 0 || track.gain > 1 ||
    !/^\d{2}:\d{2}$/.test(track.duration)
  ) ||
  new Set(musicCatalog.tracks.map((track) => track.title)).size !== 13 ||
  new Set(musicCatalog.tracks.map((track) => track.file)).size !== 13 ||
  licenseMismatch.length > 0
) {
  throw new Error(`Licensed music catalog is incomplete: ${JSON.stringify(musicCatalog)}`);
}
const missingMusicFiles = musicCatalog.tracks.filter((track) => {
  try {
    return statSync(fileURLToPath(new URL(`../public/${track.file}`, import.meta.url))).size <= 0;
  } catch {
    return true;
  }
}).map((track) => track.file);
if (missingMusicFiles.length > 0) {
  throw new Error(`Music files are missing or empty: ${missingMusicFiles.join(', ')}`);
}

const curriculum = await page.evaluate(async () => {
  const vocab = await import('/src/game/data/vocabulary.ts');
  const chapters = await import('/src/game/data/chapters.ts');
  const textbooks = await import('/src/game/data/textbooks.ts');
  const engine = await import('/src/game/core/quiz-engine.ts');
  const pronunciation = await import('/src/game/core/pronunciation.ts');
  const systemSpeechAvailable = pronunciation.hasSystemSpeech();
  const definitions = await import('/src/game/data/definitions.ts');
  const species = await import('/src/game/data/species.ts');
  const progression = await import('/src/game/core/progression.ts');
  const battleEngine = await import('/src/game/core/battle-engine.ts');
  const battleEffects = await import('/src/game/scenes/battle-effects/core.ts');
  const { MAPS, MAP_ORDER, DUNGEON_MAP_IDS } = await import('/src/game/data/maps.ts');
  const books = new Set(vocab.CURRICULUM_MODULES.map((module) => `${module.grade}${module.term}`));
  const modulesPerBook = [...books].map((book) => vocab.CURRICULUM_MODULES.filter((module) => `${module.grade}${module.term}` === book).length);
  const missingWordIds = vocab.CURRICULUM_MODULES.flatMap((module) => module.wordIds.filter((id) => !vocab.WORD_MAP[id]));
  const ids = vocab.WORDS.map((word) => word.id);
  const duplicateIds = ids.filter((id, index) => ids.indexOf(id) !== index);
  const invalidModules = vocab.CURRICULUM_MODULES.filter((module) =>
    module.unitTitles.length !== 2 || !module.unitTitles[0] || !module.unitTitles[1] || module.wordIds.length === 0
  ).map((module) => module.id);
  const firstChapterMaps = vocab.CURRICULUM_MODULES
    .filter((module) => module.grade === 3 && module.term === '上')
    .map((module) => module.storyMap);
  const noExampleQuestion = engine.makeQuestion(['g3a-m3-naughty'], 'context');
  const audioQuestions = ['listen', 'meaning', 'spelling', 'context'].map((kind) => {
    const question = engine.makeQuestion(['g3a-m3-naughty'], kind);
    return {
      kind,
      answer: question.answer,
      word: question.word.word,
      speakText: question.speakText
    };
  });
  const legacyTextbook = textbooks.TEXTBOOKS.find((textbook) => textbook.id === textbooks.LEGACY_TEXTBOOK_ID);
  const pepTextbook = textbooks.TEXTBOOKS.find((textbook) => textbook.id === 'pep-wuxin');
  const bankTextbooks = textbooks.TEXTBOOKS.filter((textbook) => textbook.source === 'bank');
  const english58Textbooks = textbooks.TEXTBOOKS.filter((textbook) => textbook.source === 'english58');
  const bankWordCount = bankTextbooks
    .reduce((sum, textbook) => sum + textbook.wordCount, 0);
  const english58BookCount = english58Textbooks
    .reduce((sum, textbook) => sum + textbook.books.length, 0);
  const english58UnitCount = english58Textbooks
    .reduce((sum, textbook) => sum + textbook.books.reduce((bookSum, book) => bookSum + book.groups.length, 0), 0);
  const english58WordIds = [...new Set(english58Textbooks.flatMap((textbook) =>
    textbook.books.flatMap((book) => book.wordIds)
  ))];
  const english58ResolvedCount = english58WordIds.filter((id) => Boolean(textbooks.getWordById(id))).length;
  const english58HasAudio = english58WordIds.some((id) => textbooks.hasPronunciation(id));
  const textbooksConsistent = textbooks.TEXTBOOKS.every((textbook) =>
    textbook.wordCount === textbook.books.reduce((sum, book) => sum + book.wordIds.length, 0) &&
    textbook.books.every((book) => book.wordIds.length > 0 && book.groups.length > 0)
  );
  const pepWordIds = new Set((pepTextbook?.books ?? []).flatMap((book) => book.wordIds));
  const newOnlySelection = { selectedTextbookIds: ['pep-wuxin'], mainTextbookId: 'pep-wuxin' };
  const newOnlySource = chapters.wordSourceForMap('route1', newOnlySelection);
  const mixedSelection = {
    selectedTextbookIds: ['legacy-waiyanshe', 'pep-wuxin'],
    mainTextbookId: 'pep-wuxin'
  };
  const mixedSelectedWords = textbooks.getSelectedWordIds(mixedSelection);
  const newOnlyListenQuestion = engine.makeQuestion(
    newOnlySource.wordIds.filter((id) => !textbooks.hasPronunciation(id)),
    'listen'
  );
  const newOnlyMeaningQuestion = engine.makeQuestion(newOnlySource.wordIds, 'meaning');
  const english58Selection = { selectedTextbookIds: ['e58-rjxx2024'], mainTextbookId: 'e58-rjxx2024' };
  const e58Textbook = english58Textbooks.find((textbook) => textbook.id === 'e58-rjxx2024');
  const e58WordIds = new Set((e58Textbook?.books ?? []).flatMap((book) => book.wordIds));
  const e58RouteSource = chapters.wordSourceForMap('route1', english58Selection);
  const e58ListenQuestion = engine.makeQuestion(e58RouteSource.wordIds, 'listen');
  const e58MeaningQuestion = engine.makeQuestion(e58RouteSource.wordIds, 'meaning');
  const e58MissingBookFallbacks = [
    { textbookId: 'e58-rjcz2024', mapId: 'world-indigo' },
    { textbookId: 'e58-rj2019', mapId: 'world-champion' }
  ].map(({ textbookId, mapId }) => {
    const selection = { selectedTextbookIds: [textbookId], mainTextbookId: textbookId };
    const source = chapters.wordSourceForMap(mapId, selection);
    const textbook = english58Textbooks.find((entry) => entry.id === textbookId);
    const allowedIds = new Set((textbook?.books ?? []).flatMap((book) => book.wordIds));
    return {
      textbookId,
      mapId,
      wordCount: source.wordIds.length,
      allFromTextbook: source.wordIds.length > 0 && source.wordIds.every((id) => allowedIds.has(id))
    };
  });
  const newTextbookSelectionChecks = {
    systemSpeechAvailable,
    count: textbooks.TEXTBOOKS.length,
    legacyWordCount: legacyTextbook?.wordCount ?? 0,
    bankCount: bankTextbooks.length,
    bankWordCount,
    english58Count: english58Textbooks.length,
    english58BookCount,
    english58UnitCount,
    english58UniqueCount: textbooks.ENGLISH58_UNIQUE_WORD_COUNT,
    english58ManifestRows: textbooks.ENGLISH58_MANIFEST_ROW_COUNT,
    english58WordIdCount: english58WordIds.length,
    english58ResolvedCount,
    english58HasAudio,
    english58ChooserCount: textbooks.TEXTBOOK_CHOOSER_LIST.length,
    chooserLegacyCount: textbooks.TEXTBOOK_CHOOSER_LIST.filter((textbook) => textbook.id === textbooks.LEGACY_TEXTBOOK_ID).length,
    chooserBankCount: textbooks.TEXTBOOK_CHOOSER_LIST.filter((textbook) => textbook.source === 'bank').length,
    defaultSelection: textbooks.DEFAULT_TEXTBOOK_SELECTION,
    defaultChooserSelection: textbooks.DEFAULT_CHOOSER_SELECTION,
    consistent: textbooksConsistent,
    legacySampleWord: textbooks.getWordById('use')?.word ?? '',
    newSampleWord: textbooks.getWordById(newOnlySource.wordIds[0])?.word ?? '',
    order: textbooks.getSelectedTextbookIds(mixedSelection),
    mixedCount: mixedSelectedWords.length,
    mixedFirstWord: mixedSelectedWords[0] ?? '',
    expectedMixedFirstWord: pepTextbook?.books[0]?.wordIds[0] ?? '',
    mixedStartsWithPep: (mixedSelectedWords[0] ?? '').startsWith('tb-pep-wuxin-'),
    newOnly: {
      wordCount: newOnlySource.wordIds.length,
      allFromPep: newOnlySource.wordIds.length > 0 && newOnlySource.wordIds.every((id) => pepWordIds.has(id)),
      bookLabel: newOnlySource.bookLabel,
      moduleLabel: newOnlySource.moduleLabel,
      unitTitles: newOnlySource.unitTitles
    },
    listenFallbackKind: newOnlyListenQuestion.kind,
    meaningHintEn: newOnlyMeaningQuestion.hintEn ?? null,
    e58Route: {
      wordCount: e58RouteSource.wordIds.length,
      allFromTextbook: e58RouteSource.wordIds.length > 0 && e58RouteSource.wordIds.every((id) => e58WordIds.has(id)),
      listenFallbackKind: e58ListenQuestion.kind,
      meaningHintEn: e58MeaningQuestion.hintEn ?? null
    },
    e58MissingBookFallbacks,
    validation: [
      textbooks.validateTextbookSelection({ selectedTextbookIds: [], mainTextbookId: '' }),
      textbooks.validateTextbookSelection({ selectedTextbookIds: ['unknown-textbook'], mainTextbookId: 'unknown-textbook' }),
      textbooks.validateTextbookSelection({ selectedTextbookIds: ['pep-wuxin'], mainTextbookId: 'legacy-waiyanshe' })
    ]
  };
  const expectedPools = {
    'pallet-cavern': vocab.idsForModules(3, '上', [1]),
    route1: vocab.idsForModules(3, '上', [1]),
    'route1-meadow': vocab.idsForModules(3, '上', [1]),
    'route1-grove': vocab.idsForModules(3, '上', [1]),
    'route1-hill': vocab.idsForModules(3, '上', [1]),
    'route1-north': vocab.idsForModules(3, '上', [1]),
    viridian: vocab.idsForModules(3, '上', [2]),
    'viridian-cavern': vocab.idsForModules(3, '上', [2, 3]),
    route2: vocab.idsForModules(3, '上', [3]),
    'route2-grove': vocab.idsForModules(3, '上', [3]),
    cave: vocab.idsForModules(3, '上', [4]),
    'cave-depths-1': vocab.idsForModules(3, '上', [4]),
    'cave-depths-2': vocab.idsForModules(3, '上', [4]),
    'cave-core': vocab.idsForModules(3, '上', [1, 2, 3, 4]),
    forest: vocab.idsForModules(3, '上', [5]),
    'forest-deep': vocab.idsForModules(3, '上', [5]),
    'forest-north': vocab.idsForModules(3, '上', [5]),
    pewter: vocab.idsForModules(3, '上', [6, 7, 8]),
    'pewter-mine': vocab.idsForModules(3, '上', [6, 7, 8]),
    centerPewter: vocab.idsForModules(3, '上', [9, 10]),
    gym: vocab.idsForModules(3, '上', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
  };
  const mapPoolMatches = Object.entries(expectedPools).every(([mapId, expected]) =>
    JSON.stringify(MAPS[mapId].wordPool) === JSON.stringify(expected)
  );
  const route2GuardPortals = MAPS.route2.portals.filter((portal) => portal.targetMap === 'route2-grove');
  const forestExit = MAPS['forest-north'].portals.find((portal) => portal.targetMap === 'pewter');
  const caveTablet = MAPS.cave.props.find((prop) => prop.setFlag === 'caveTabletRead');
  const gymEntrance = MAPS.pewter.portals.find((portal) => portal.targetMap === 'gym');
  const caveDepthsGate = MAPS.cave.portals.find((portal) => portal.targetMap === 'cave-depths-1');
  const caveDepthsOne = MAPS['cave-depths-1'];
  const caveDepthsTwo = MAPS['cave-depths-2'];
  const caveCore = MAPS['cave-core'];
  const caveDungeonBoss = caveCore.npcs.find((npc) => npc.action === 'boss');
  const caveDungeonAltar = caveCore.props.find((prop) => prop.kind === 'altar');
  const caveDungeonRareEncounters =
    ['dragonair', 'lapras', 'snorlax', 'chansey', 'gengar']
      .every((speciesId) => caveCore.encounters.some((entry) => entry.speciesId === speciesId)) &&
    ['dratini', 'lapras', 'snorlax', 'clefable']
      .every((speciesId) => caveDepthsOne.encounters.some((entry) => entry.speciesId === speciesId)) &&
    ['dragonair', 'lapras', 'snorlax', 'gengar']
      .every((speciesId) => caveDepthsTwo.encounters.some((entry) => entry.speciesId === speciesId));
  const gymTrainerFlags = MAPS.gym.npcs
    .filter((npc) => npc.setFlag?.startsWith('gymTrainer'))
    .map((npc) => npc.setFlag);
  const canStand = (map, x, y) => {
    const tile = map.terrain[y]?.[x];
    if (!tile || ['T', 'w', 'B', 'W', 'R', '#', 'S', 'D'].includes(tile)) return false;
    if (map.npcs.some((npc) => npc.x === x && npc.y === y)) return false;
    if (map.props.some((prop) => prop.x === x && prop.y === y && ['sign', 'rock', 'cave', 'waygate', 'altar'].includes(prop.kind))) return false;
    if (map.portals.some((portal) => portal.x === x && portal.y === y)) return false;
    return true;
  };
  const expectedDungeons = [
    { id: 'pallet-cavern', entryMap: 'pallet', bossFlag: 'palletCavernBossDefeated', altarSpeciesId: 'dratini', altarLevel: 12, altarFlag: 'palletCavernDratiniCaught' },
    { id: 'viridian-cavern', entryMap: 'viridian', bossFlag: 'viridianCavernBossDefeated', altarSpeciesId: 'scyther', altarLevel: 16, altarFlag: 'viridianCavernScytherCaught' },
    { id: 'pewter-mine', entryMap: 'pewter', bossFlag: 'pewterMineBossDefeated', altarSpeciesId: 'aerodactyl', altarLevel: 20, altarFlag: 'pewterMineAerodactylCaught' },
    { id: 'world-cerulean-dungeon', entryMap: 'world-cerulean', bossFlag: 'ceruleanDungeonBossDefeated', altarSpeciesId: 'gyarados', altarLevel: 25, altarFlag: 'ceruleanDungeonGyaradosCaught' },
    { id: 'world-vermilion-dungeon', entryMap: 'world-vermilion', bossFlag: 'vermilionDungeonBossDefeated', altarSpeciesId: 'electabuzz', altarLevel: 30, altarFlag: 'vermilionDungeonElectabuzzCaught' },
    { id: 'world-celadon-dungeon', entryMap: 'world-celadon', bossFlag: 'celadonDungeonBossDefeated', altarSpeciesId: 'exeggutor', altarLevel: 34, altarFlag: 'celadonDungeonExeggutorCaught' },
    { id: 'world-fuchsia-dungeon', entryMap: 'world-fuchsia', bossFlag: 'fuchsiaDungeonBossDefeated', altarSpeciesId: 'kangaskhan', altarLevel: 38, altarFlag: 'fuchsiaDungeonKangaskhanCaught' },
    { id: 'world-cinnabar-dungeon', entryMap: 'world-cinnabar', bossFlag: 'cinnabarDungeonBossDefeated', altarSpeciesId: 'moltres', altarLevel: 50, altarFlag: 'cinnabarDungeonMoltresCaught' },
    { id: 'world-indigo-dungeon', entryMap: 'world-indigo', bossFlag: 'indigoDungeonBossDefeated', altarSpeciesId: 'articuno', altarLevel: 55, altarFlag: 'indigoDungeonArticunoCaught' },
    { id: 'world-champion-dungeon', entryMap: 'world-champion', bossFlag: 'championDungeonBossDefeated', altarSpeciesId: 'mew', altarLevel: 70, altarFlag: 'championDungeonMewCaught' }
  ];
  const dungeonChecks = expectedDungeons.map((expected) => {
    const dungeon = MAPS[expected.id];
    const entry = MAPS[expected.entryMap];
    const boss = dungeon.npcs.find((npc) => npc.action === 'boss');
    const altar = dungeon.props.find((prop) => prop.kind === 'altar');
    const entryPortal = entry.portals.find((portal) => portal.targetMap === expected.id);
    const returnPortal = dungeon.portals.find((portal) => portal.targetMap === expected.entryMap);
    const caveProp = entry.props.find((prop) =>
      prop.kind === 'cave' && prop.x === entryPortal?.x && prop.y === entryPortal?.y - 1
    );
    const pathWalkable = (map, x, y) => {
      const tile = map.terrain[y]?.[x];
      if (!tile || ['T', 'w', 'B', 'W', 'R', '#', 'S', 'D'].includes(tile)) return false;
      if (map.npcs.some((npc) => npc.x === x && npc.y === y)) return false;
      if (map.props.some((prop) => prop.x === x && prop.y === y && ['sign', 'rock', 'cave', 'waygate', 'altar'].includes(prop.kind))) return false;
      return true;
    };
    const reachable = new Set();
    if (entryPortal && pathWalkable(dungeon, entryPortal.targetX, entryPortal.targetY)) {
      const queue = [[entryPortal.targetX, entryPortal.targetY]];
      while (queue.length > 0) {
        const [x, y] = queue.shift();
        const key = `${x},${y}`;
        if (reachable.has(key) || !pathWalkable(dungeon, x, y)) continue;
        reachable.add(key);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) queue.push([x + dx, y + dy]);
      }
    }
    const adjacentReachable = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]]
      .some(([dx, dy]) => reachable.has(`${x + dx},${y + dy}`));
    return {
      id: expected.id,
      linked: Boolean(caveProp && entryPortal && returnPortal),
      entrySafe: Boolean(entryPortal && canStand(dungeon, entryPortal.targetX, entryPortal.targetY)),
      returnSafe: Boolean(returnPortal && canStand(entry, returnPortal.targetX, returnPortal.targetY)),
      bossPath: Boolean(boss && adjacentReachable(boss.x, boss.y)),
      altarPath: Boolean(altar && adjacentReachable(altar.x, altar.y)),
      bossValid: Boolean(boss &&
        boss.x === 13 &&
        boss.y === 6 &&
        boss.setFlag === expected.bossFlag &&
        (boss.enemyTeam?.length ?? 0) >= 3 &&
        (boss.postDefeatDialogue?.length ?? 0) > 0 &&
        boss.rewardCoins === undefined),
      altarValid: Boolean(altar &&
        altar.x === 13 &&
        altar.y === 3 &&
        altar.requireFlag === expected.bossFlag &&
        altar.staticSpeciesId === expected.altarSpeciesId &&
        altar.staticLevel === expected.altarLevel &&
        altar.setFlag === expected.altarFlag),
      rareEncounter: dungeon.encounters.some((entry) => entry.weight <= 8 && Boolean(species.SPECIES[entry.speciesId])),
      modulesRegistered: chapters.modulesForMap(expected.id).length > 0 && dungeon.wordPool.length > 0,
      worldRegistered: chapters.worldForMap(expected.id)?.mapIds.includes(expected.id) === true
    };
  });
  const dungeonFlags = expectedDungeons.flatMap((expected) => [expected.bossFlag, expected.altarFlag]);
  const allSetFlags = Object.values(MAPS).flatMap((map) => [
    ...map.npcs.map((npc) => npc.setFlag).filter(Boolean),
    ...map.props.map((prop) => prop.setFlag).filter(Boolean)
  ]);
  const dungeonFlagsUnique = new Set(dungeonFlags).size === dungeonFlags.length &&
    dungeonFlags.every((flag) => allSetFlags.filter((candidate) => candidate === flag).length === 1);
  const allDungeonsValid = expectedDungeons.length === 10 &&
    expectedDungeons.every((expected) => DUNGEON_MAP_IDS.includes(expected.id)) &&
    dungeonChecks.every((check) =>
      Object.entries(check).filter(([key]) => key !== 'id').every(([, value]) => value === true)
    );
  const cityFacilitySpecs = [
    { town: 'pallet', center: 'centerPallet', mart: 'martPallet' },
    { town: 'viridian', center: 'centerViridian', mart: 'martViridian' },
    { town: 'pewter', center: 'centerPewter', mart: 'martPewter' }
  ];
  const cityFacilities = cityFacilitySpecs.map(({ town, center, mart }) => {
    const townMap = MAPS[town];
    const centerMap = MAPS[center];
    const martMap = MAPS[mart];
    const centerBuilding = townMap.buildings.find((building) => building.style === 'center');
    const martBuilding = townMap.buildings.find((building) => building.style === 'mart');
    const centerPortal = townMap.portals.find((portal) => portal.targetMap === center);
    const martPortal = townMap.portals.find((portal) => portal.targetMap === mart);
    return {
      town,
      centerBuilding: Boolean(centerBuilding),
      martBuilding: Boolean(martBuilding),
      centerDoor: Boolean(centerBuilding && centerPortal && centerPortal.x === centerBuilding.doorX && centerPortal.y === centerBuilding.doorY),
      martDoor: Boolean(martBuilding && martPortal && martPortal.x === martBuilding.doorX && martPortal.y === martBuilding.doorY),
      centerIndoor: centerMap?.isIndoor === true,
      martIndoor: martMap?.isIndoor === true,
      centerNurse: Boolean(centerMap?.npcs.some((npc) => npc.action === 'nurse')),
      martShop: Boolean(martMap?.npcs.some((npc) => npc.action === 'shop')),
      centerEntrySafe: Boolean(centerPortal && canStand(townMap, centerPortal.targetX, centerPortal.targetY)),
      martEntrySafe: Boolean(martPortal && canStand(townMap, martPortal.targetX, martPortal.targetY)),
      centerReturn: Boolean(centerMap?.portals.some((portal) => portal.targetMap === town && canStand(townMap, portal.targetX, portal.targetY))),
      martReturn: Boolean(martMap?.portals.some((portal) => portal.targetMap === town && canStand(townMap, portal.targetX, portal.targetY)))
    };
  });
  const viridianStreetShopNpcs = MAPS.viridian.npcs.filter((npc) => npc.action === 'shop').length;
  const cityFacilitiesOk = cityFacilities.every((facility) =>
    Object.entries(facility)
      .filter(([key]) => key !== 'town')
      .every(([, value]) => value === true)
  ) && viridianStreetShopNpcs === 0;
  const expectedMapOrder = [
    'pallet', 'centerPallet', 'martPallet', 'lab',
    'route1', 'route1-meadow', 'route1-grove', 'route1-hill', 'route1-north',
    'viridian', 'centerViridian', 'martViridian',
    'route2', 'route2-grove',
    'forest', 'forest-deep', 'forest-north',
    'cave',
    'cave-depths-1', 'cave-depths-2', 'cave-core',
    'pewter', 'centerPewter', 'martPewter', 'gym',
    'world-cerulean', 'world-cerulean-gym',
    'world-vermilion', 'world-vermilion-gym',
    'world-celadon', 'world-celadon-gym',
    'world-fuchsia', 'world-fuchsia-gym',
    'world-cinnabar', 'world-cinnabar-gym',
    'world-indigo', 'world-indigo-gym',
    'world-champion', 'world-champion-gym',
    'pallet-cavern', 'viridian-cavern', 'pewter-mine',
    'world-cerulean-dungeon', 'world-vermilion-dungeon', 'world-celadon-dungeon', 'world-fuchsia-dungeon',
    'world-cinnabar-dungeon', 'world-indigo-dungeon', 'world-champion-dungeon'
  ];
  const route1Chain = ['route1', 'route1-meadow', 'route1-grove', 'route1-hill', 'route1-north', 'viridian'];
  const route2Chain = ['route2', 'route2-grove', 'forest', 'forest-deep', 'forest-north', 'pewter'];
  const chainConnected = (chain) => chain.slice(0, -1).every((mapId, index) =>
    MAPS[mapId].portals.some((portal) => portal.targetMap === chain[index + 1])
  );
  const definitionsComplete = vocab.WORDS.every((word) => {
    const definition = definitions.englishDefinitionFor(word.id);
    return Boolean(definition?.trim()) && !/[\u3400-\u9fff]/.test(definition);
  });
  const definitionCount = Object.keys(definitions.WORD_DEFINITIONS).length;
  const speciesMoves = Object.values(species.SPECIES).flatMap((entry) => entry.moves);
  const movesHaveEffects = speciesMoves.every((move) => Boolean(move.effect));
  const moveEffectCount = new Set(speciesMoves.map((move) => move.effect)).size;
  const expectedSpeciesTypes = {
    bulbasaur: ['grass', 'poison'],
    ivysaur: ['grass', 'poison'],
    venusaur: ['grass', 'poison'],
    charmander: ['fire'],
    charmeleon: ['fire'],
    charizard: ['fire', 'flying'],
    squirtle: ['water'],
    wartortle: ['water'],
    blastoise: ['water'],
    caterpie: ['bug'],
    metapod: ['bug'],
    butterfree: ['bug', 'flying'],
    weedle: ['bug', 'poison'],
    kakuna: ['bug', 'poison'],
    beedrill: ['bug', 'poison'],
    pidgey: ['normal', 'flying'],
    pidgeotto: ['normal', 'flying'],
    pidgeot: ['normal', 'flying'],
    rattata: ['normal'],
    raticate: ['normal'],
    spearow: ['normal', 'flying'],
    fearow: ['normal', 'flying'],
    ekans: ['poison'],
    arbok: ['poison'],
    pikachu: ['electric'],
    raichu: ['electric'],
    sandshrew: ['ground'],
    sandslash: ['ground'],
    'nidoran-f': ['poison'],
    nidorina: ['poison'],
    nidoqueen: ['poison', 'ground'],
    'nidoran-m': ['poison'],
    nidorino: ['poison'],
    nidoking: ['poison', 'ground'],
    clefairy: ['fairy'],
    clefable: ['fairy'],
    vulpix: ['fire'],
    ninetales: ['fire'],
    jigglypuff: ['normal', 'fairy'],
    wigglytuff: ['normal', 'fairy'],
    zubat: ['poison', 'flying'],
    golbat: ['poison', 'flying'],
    oddish: ['grass', 'poison'],
    gloom: ['grass', 'poison'],
    vileplume: ['grass', 'poison'],
    paras: ['bug', 'grass'],
    parasect: ['bug', 'grass'],
    venonat: ['bug', 'poison'],
    venomoth: ['bug', 'poison'],
    diglett: ['ground'],
    dugtrio: ['ground'],
    meowth: ['normal'],
    persian: ['normal'],
    psyduck: ['water'],
    golduck: ['water'],
    mankey: ['fighting'],
    primeape: ['fighting'],
    growlithe: ['fire'],
    arcanine: ['fire'],
    poliwag: ['water'],
    poliwhirl: ['water'],
    poliwrath: ['water', 'fighting'],
    abra: ['psychic'],
    kadabra: ['psychic'],
    alakazam: ['psychic'],
    machop: ['fighting'],
    machoke: ['fighting'],
    machamp: ['fighting'],
    bellsprout: ['grass', 'poison'],
    weepinbell: ['grass', 'poison'],
    victreebel: ['grass', 'poison'],
    tentacool: ['water', 'poison'],
    tentacruel: ['water', 'poison'],
    geodude: ['rock', 'ground'],
    graveler: ['rock', 'ground'],
    golem: ['rock', 'ground'],
    ponyta: ['fire'],
    rapidash: ['fire'],
    slowpoke: ['water', 'psychic'],
    slowbro: ['water', 'psychic'],
    magnemite: ['electric', 'steel'],
    magneton: ['electric', 'steel'],
    farfetchd: ['normal', 'flying'],
    doduo: ['normal', 'flying'],
    dodrio: ['normal', 'flying'],
    seel: ['water'],
    dewgong: ['water', 'ice'],
    grimer: ['poison'],
    muk: ['poison'],
    shellder: ['water'],
    cloyster: ['water', 'ice'],
    gastly: ['ghost', 'poison'],
    haunter: ['ghost', 'poison'],
    gengar: ['ghost', 'poison'],
    onix: ['rock', 'ground'],
    drowzee: ['psychic'],
    hypno: ['psychic'],
    krabby: ['water'],
    kingler: ['water'],
    voltorb: ['electric'],
    electrode: ['electric'],
    exeggcute: ['grass', 'psychic'],
    exeggutor: ['grass', 'psychic'],
    cubone: ['ground'],
    marowak: ['ground'],
    hitmonlee: ['fighting'],
    hitmonchan: ['fighting'],
    lickitung: ['normal'],
    koffing: ['poison'],
    weezing: ['poison'],
    rhyhorn: ['ground', 'rock'],
    rhydon: ['ground', 'rock'],
    chansey: ['normal'],
    tangela: ['grass'],
    kangaskhan: ['normal'],
    horsea: ['water'],
    seadra: ['water'],
    goldeen: ['water'],
    seaking: ['water'],
    staryu: ['water'],
    starmie: ['water', 'psychic'],
    'mr-mime': ['psychic', 'fairy'],
    scyther: ['bug', 'flying'],
    jynx: ['ice', 'psychic'],
    electabuzz: ['electric'],
    magmar: ['fire'],
    pinsir: ['bug'],
    tauros: ['normal'],
    magikarp: ['water'],
    gyarados: ['water', 'flying'],
    lapras: ['water', 'ice'],
    ditto: ['normal'],
    eevee: ['normal'],
    vaporeon: ['water'],
    jolteon: ['electric'],
    flareon: ['fire'],
    porygon: ['normal'],
    omanyte: ['rock', 'water'],
    omastar: ['rock', 'water'],
    kabuto: ['rock', 'water'],
    kabutops: ['rock', 'water'],
    aerodactyl: ['rock', 'flying'],
    snorlax: ['normal'],
    articuno: ['ice', 'flying'],
    zapdos: ['electric', 'flying'],
    moltres: ['fire', 'flying'],
    dratini: ['dragon'],
    dragonair: ['dragon'],
    dragonite: ['dragon', 'flying'],
    mewtwo: ['psychic'],
    mew: ['psychic'],
    meltan: ['steel'],
    melmetal: ['steel']
  };
  const speciesTypesMatch =
    Object.keys(species.SPECIES).length === Object.keys(expectedSpeciesTypes).length &&
    Object.entries(expectedSpeciesTypes).every(([id, expected]) =>
      Boolean(species.SPECIES[id]) && JSON.stringify(species.SPECIES[id].types) === JSON.stringify(expected)
    );
  const catalogEntries = Object.values(species.SPECIES);
  const expectedNationalDex = [...Array.from({ length: 151 }, (_, index) => index + 1), 808, 809];
  const actualNationalDex = catalogEntries.map((entry) => entry.nationalDex).sort((a, b) => a - b);
  const pokemonCatalogComplete =
    catalogEntries.length === 153 &&
    new Set(catalogEntries.map((entry) => entry.id)).size === 153 &&
    JSON.stringify(actualNationalDex) === JSON.stringify(expectedNationalDex);
  const pokemonCoreDataValid = catalogEntries.every((entry) =>
    Boolean(entry.name?.trim()) &&
    Boolean(entry.enName?.trim()) &&
    Boolean(entry.description?.trim()) &&
    entry.types.length >= 1 &&
    entry.types.length <= 2 &&
    new Set(entry.types).size === entry.types.length &&
    entry.types.every((type) => species.ELEMENT_TYPES.includes(type))
  );
  const officialPokemonSamples = {
    charizard: species.SPECIES.charizard?.types,
    gengar: species.SPECIES.gengar?.types,
    jigglypuff: species.SPECIES.jigglypuff?.types,
    magnemite: species.SPECIES.magnemite?.types,
    mrMime: species.SPECIES['mr-mime']?.types,
    meltan: species.SPECIES.meltan?.types,
    melmetal: species.SPECIES.melmetal?.types
  };
  const officialPokemonSamplesOk =
    JSON.stringify(officialPokemonSamples.charizard) === JSON.stringify(['fire', 'flying']) &&
    JSON.stringify(officialPokemonSamples.gengar) === JSON.stringify(['ghost', 'poison']) &&
    JSON.stringify(officialPokemonSamples.jigglypuff) === JSON.stringify(['normal', 'fairy']) &&
    JSON.stringify(officialPokemonSamples.magnemite) === JSON.stringify(['electric', 'steel']) &&
    JSON.stringify(officialPokemonSamples.mrMime) === JSON.stringify(['psychic', 'fairy']) &&
    JSON.stringify(officialPokemonSamples.meltan) === JSON.stringify(['steel']) &&
    JSON.stringify(officialPokemonSamples.melmetal) === JSON.stringify(['steel']);
  const pokemonMovesResolve = catalogEntries.every((entry) => {
    const moveIds = entry.moves.map((move) => move.id);
    return entry.moves.length >= 4 &&
      new Set(moveIds).size === moveIds.length &&
      entry.moves.every((move) => Boolean(move.effect) && battleEffects.resolveMoveEffect(move) === move.effect);
  });
  const habitatMethods = ['overworld', 'water', 'special', 'static', 'gift', 'pokeflute', 'evolution', 'special-obtain'];
  const validHabitatLevel = (level) => level === undefined || (Number.isInteger(level) && level >= 1 && level <= 100);
  const habitatDataValid = catalogEntries.every((entry) =>
    entry.habitats.length > 0 &&
    entry.habitats.every((habitat) =>
      Boolean(habitat.location?.trim()) &&
      habitat.methods.length > 0 &&
      habitat.methods.every((method) => habitatMethods.includes(method)) &&
      validHabitatLevel(habitat.minLevel) &&
      validHabitatLevel(habitat.maxLevel) &&
      (habitat.minLevel === undefined || habitat.maxLevel === undefined || habitat.minLevel <= habitat.maxLevel)
    )
  );
  const hasHabitat = (speciesId, predicate) => species.SPECIES[speciesId]?.habitats.some(predicate) ?? false;
  const onlyHabitatMethod = (speciesId, method) => species.SPECIES[speciesId]?.habitats.every((habitat) => habitat.methods.includes(method)) ?? false;
  const wildHabitatMethods = ['overworld', 'water', 'static', 'gift', 'pokeflute'];
  const noWildHabitat = (speciesId) => !hasHabitat(speciesId, (habitat) => habitat.methods.some((method) => wildHabitatMethods.includes(method)));
  const habitatSamples = {
    pikachuGift: hasHabitat('pikachu', (habitat) => habitat.location === '真新镇' && habitat.methods.includes('gift') && habitat.minLevel === 5 && habitat.maxLevel === 5),
    pikachuForest: hasHabitat('pikachu', (habitat) => habitat.location === '常磐森林' && habitat.methods.includes('overworld')),
    zubatMtMoon: hasHabitat('zubat', (habitat) => habitat.location === '月见山' && habitat.methods.includes('overworld')),
    mewtwoCeruleanCave: hasHabitat('mewtwo', (habitat) => habitat.location === '华蓝洞窟' && habitat.area === 'B1F' && habitat.methods.includes('static') && habitat.minLevel === 70 && habitat.maxLevel === 70),
    legendaryBirds: ['articuno', 'zapdos', 'moltres'].every((id) => hasHabitat(id, (habitat) => habitat.methods.includes('static') && habitat.minLevel === 50 && habitat.maxLevel === 50)),
    snorlaxPokeflute: hasHabitat('snorlax', (habitat) => habitat.methods.includes('pokeflute') && habitat.minLevel === 34 && habitat.maxLevel === 34),
    mewSpecialObtain: onlyHabitatMethod('mew', 'special-obtain') && noWildHabitat('mew'),
    meltanSpecialObtain: onlyHabitatMethod('meltan', 'special-obtain') && noWildHabitat('meltan'),
    melmetalCandy: onlyHabitatMethod('melmetal', 'evolution') && noWildHabitat('melmetal') && species.SPECIES.melmetal.habitatNote?.includes('400') === true && species.SPECIES.melmetal.evolutionText?.includes('400') === true,
    versionExclusiveNotWild: onlyHabitatMethod('pinsir', 'special-obtain') && noWildHabitat('pinsir')
  };
  const habitatSamplesOk = Object.values(habitatSamples).every(Boolean);
  const evolutionSamples = {
    bulbasaur: progression.EVOLUTIONS.bulbasaur,
    caterpie: progression.EVOLUTIONS.caterpie,
    weedle: progression.EVOLUTIONS.weedle,
    magikarp: progression.EVOLUTIONS.magikarp,
    dratini: progression.EVOLUTIONS.dratini,
    onix: progression.EVOLUTIONS.onix
  };
  const evolutionSamplesOk =
    evolutionSamples.bulbasaur?.level === 16 && evolutionSamples.bulbasaur?.speciesId === 'ivysaur' &&
    evolutionSamples.caterpie?.level === 7 && evolutionSamples.caterpie?.speciesId === 'metapod' &&
    evolutionSamples.weedle?.level === 7 && evolutionSamples.weedle?.speciesId === 'kakuna' &&
    evolutionSamples.magikarp?.level === 20 && evolutionSamples.magikarp?.speciesId === 'gyarados' &&
    evolutionSamples.dratini?.level === 30 && evolutionSamples.dratini?.speciesId === 'dragonair' &&
    evolutionSamples.onix === undefined;
  const evolutionTableValid =
    Object.keys(progression.EVOLUTIONS).length === 52 &&
    Object.entries(progression.EVOLUTIONS).every(([fromId, evolution]) =>
      Boolean(species.SPECIES[fromId]) &&
      Boolean(species.SPECIES[evolution.speciesId]) &&
      Number.isInteger(evolution.level) &&
      evolution.level > 0 &&
      evolution.level <= 100
    ) &&
    ['golbat', 'chansey', 'mr-mime', 'snorlax', 'onix', 'scyther', 'pinsir', 'kangaskhan', 'mewtwo', 'mew', 'meltan']
      .every((id) => !progression.EVOLUTIONS[id]);
  const encounterMaps = Object.entries(MAPS).filter(([, map]) => Array.isArray(map.encounters) && map.encounters.length > 0);
  const encounterTableValid = encounterMaps.every(([, map]) =>
    map.encounters.reduce((sum, entry) => sum + entry.weight, 0) === 100 &&
    map.encounters.every((entry) =>
      Boolean(species.SPECIES[entry.speciesId]) &&
      entry.weight > 0 &&
      Number.isInteger(entry.minLevel) &&
      Number.isInteger(entry.maxLevel) &&
      entry.minLevel >= 1 &&
      entry.maxLevel <= 100 &&
      entry.minLevel <= entry.maxLevel
    )
  );
  const encounterSamplesOk =
    !MAPS.route1.encounters.some((entry) => entry.speciesId === 'pikachu') &&
    !MAPS['forest-deep'].encounters.some((entry) => entry.speciesId === 'zubat') &&
    ['forest', 'forest-deep', 'forest-north'].every((mapId) =>
      MAPS[mapId].encounters.find((entry) => entry.speciesId === 'pikachu')?.requireFlag === 'forestRocketDefeated'
    );
  const typeMetadataComplete =
    species.ELEMENT_TYPES.length === 18 &&
    new Set(species.ELEMENT_TYPES).size === 18 &&
    species.ELEMENT_TYPES.every((type) =>
      Boolean(species.TYPE_LABELS[type]) &&
      Boolean(species.TYPE_COLORS[type]) &&
      battleEffects.TYPE_COLORS[type] !== undefined
    );
  const expectedTypeChart = {
    normal: [[], ['rock', 'steel'], ['ghost']],
    fire: [['grass', 'ice', 'bug', 'steel'], ['fire', 'water', 'rock', 'dragon'], []],
    water: [['fire', 'ground', 'rock'], ['water', 'grass', 'dragon'], []],
    electric: [['water', 'flying'], ['electric', 'grass', 'dragon'], ['ground']],
    grass: [['water', 'ground', 'rock'], ['fire', 'grass', 'poison', 'flying', 'bug', 'dragon', 'steel'], []],
    ice: [['grass', 'ground', 'flying', 'dragon'], ['fire', 'water', 'ice', 'steel'], []],
    fighting: [['normal', 'ice', 'rock', 'dark', 'steel'], ['poison', 'flying', 'psychic', 'bug', 'fairy'], ['ghost']],
    poison: [['grass', 'fairy'], ['poison', 'ground', 'rock', 'ghost'], ['steel']],
    ground: [['fire', 'electric', 'poison', 'rock', 'steel'], ['grass', 'bug'], ['flying']],
    flying: [['grass', 'fighting', 'bug'], ['electric', 'rock', 'steel'], []],
    psychic: [['fighting', 'poison'], ['psychic', 'steel'], ['dark']],
    bug: [['grass', 'psychic', 'dark'], ['fire', 'fighting', 'poison', 'flying', 'ghost', 'steel', 'fairy'], []],
    rock: [['fire', 'ice', 'flying', 'bug'], ['fighting', 'ground', 'steel'], []],
    ghost: [['psychic', 'ghost'], ['dark'], ['normal']],
    dragon: [['dragon'], ['steel'], ['fairy']],
    dark: [['psychic', 'ghost'], ['fighting', 'dark', 'fairy'], []],
    steel: [['ice', 'rock', 'fairy'], ['fire', 'water', 'electric', 'steel'], []],
    fairy: [['fighting', 'dragon', 'dark'], ['fire', 'poison', 'steel'], []]
  };
  const officialTypeChartMatch =
    Object.keys(species.TYPE_CHART).length === 18 &&
    species.ELEMENT_TYPES.every((type) => {
      const actual = species.TYPE_CHART[type];
      const expected = expectedTypeChart[type];
      if (!actual || !expected) return false;
      return [actual.superEffective, actual.notVeryEffective, actual.noEffect].every((list, index) => {
        if (!Array.isArray(list) || new Set(list).size !== list.length) return false;
        return [...list].sort().join(',') === [...expected[index]].sort().join(',');
      });
    });
  const dualTypeMultipliers = {
    waterVsGeodude: species.typeMultiplier('water', species.SPECIES.geodude.types),
    grassVsZubat: species.typeMultiplier('grass', species.SPECIES.zubat.types),
    groundVsZubat: species.typeMultiplier('ground', species.SPECIES.zubat.types),
    fireVsBulbasaur: species.typeMultiplier('fire', species.SPECIES.bulbasaur.types),
    normalVsOnix: species.typeMultiplier('normal', species.SPECIES.onix.types)
  };
  const dualTypeMultipliersOk =
    dualTypeMultipliers.waterVsGeodude === 4 &&
    dualTypeMultipliers.grassVsZubat === 0.25 &&
    dualTypeMultipliers.groundVsZubat === 0 &&
    dualTypeMultipliers.fireVsBulbasaur === 2 &&
    dualTypeMultipliers.normalVsOnix === 0.5;
  const pokemonStub = (speciesId) => ({
    uid: `type-test-${speciesId}`,
    speciesId,
    level: 10,
    xp: 0,
    xpToNext: 1,
    hp: 10,
    maxHp: 10,
    moves: []
  });
  const playerImmuneOutcome = battleEngine.resolvePlayerDamage(
    pokemonStub('pikachu'),
    pokemonStub('geodude'),
    species.MOVES.thunderShock,
    () => 0,
    1
  );
  const enemyImmuneOutcome = battleEngine.resolveEnemyDamage(
    pokemonStub('geodude'),
    pokemonStub('pidgey'),
    { id: 'type-test-ground', name: '测试地面招式', type: 'ground', quiz: 'meaning', power: 40, description: '', effect: 'rock' },
    () => 0,
    1
  );
  const immuneDamageZero = [playerImmuneOutcome, enemyImmuneOutcome].every((outcome) =>
    outcome.damage === 0 && outcome.multiplier === 0 && outcome.crit === false
  );
  const quizHints = ['listen', 'meaning', 'spelling', 'context'].map((kind) => {
    const question = engine.makeQuestion(['g3a-m3-naughty'], kind);
    return {
      kind,
      hint: question.hint ?? '',
      hintEn: question.hintEn ?? '',
      definition: question.hintEn ?? ''
    };
  });
  const spellingMasks = vocab.WORDS.filter((word) => word.kind === 'word').map((word) => {
    const masked = engine.maskSpelling(word.word);
    const letters = [...word.word].filter((letter) => /[a-z]/i.test(letter)).length;
    const hidden = [...masked].filter((letter) => letter === '_').length;
    return { word: word.word, letters, hidden, masked };
  });
  const spellingCoverage = spellingMasks.every((entry) => entry.hidden >= Math.ceil(entry.letters * 0.5));
  const mainlineLatches = {
    route1Rival: MAPS['route1-north'].portals.some((portal) => portal.targetMap === 'viridian' && portal.requireFlag === 'rivalDefeated'),
    route2Guard: route2GuardPortals.length > 0 && route2GuardPortals.every((portal) => portal.requireFlag === 'route2GuardDefeated'),
    forestAllTrainers: forestExit?.requireFlags?.length === 4 &&
      ['forestBugDefeated', 'forestScoutDefeated', 'forestRangerDefeated', 'forestRocketDefeated']
        .every((flag) => forestExit.requireFlags.includes(flag)),
    caveTabletGate: caveTablet?.requireFlags?.length === 2 &&
      ['caveScoutDefeated', 'rocketCaveDefeated'].every((flag) => caveTablet.requireFlags.includes(flag)),
    caveDepthsGate: caveDepthsGate?.requireFlag === 'caveTabletRead' && caveDepthsGate?.x === 3 && caveDepthsGate?.y === 10,
    caveDepthsConnected: Boolean(
      caveDepthsOne.portals.some((portal) => portal.targetMap === 'cave' && portal.targetX === 4 && portal.targetY === 10) &&
      caveDepthsOne.portals.some((portal) => portal.targetMap === 'cave-depths-2' && portal.targetX === 13 && portal.targetY === 14) &&
      caveDepthsTwo.portals.some((portal) => portal.targetMap === 'cave-depths-1' && portal.targetX === 13 && portal.targetY === 1) &&
      caveDepthsTwo.portals.some((portal) => portal.targetMap === 'cave-core' && portal.targetX === 13 && portal.targetY === 14) &&
      caveCore.portals.some((portal) => portal.targetMap === 'cave-depths-2' && portal.targetX === 13 && portal.targetY === 1)
    ),
    caveDungeonBoss: caveDungeonBoss?.action === 'boss' &&
      caveDungeonBoss?.x === 13 &&
      caveDungeonBoss?.y === 6 &&
      caveDungeonBoss?.setFlag === 'caveDungeonBossDefeated' &&
      caveDungeonBoss?.enemyTeam?.length === 3 &&
      caveDungeonBoss?.rewardCoins === undefined,
    caveDungeonAltar: caveDungeonAltar?.x === 13 &&
      caveDungeonAltar?.y === 3 &&
      caveDungeonAltar?.requireFlag === 'caveDungeonBossDefeated' &&
      caveDungeonAltar?.staticSpeciesId === 'mewtwo' &&
      caveDungeonAltar?.staticLevel === 70 &&
      caveDungeonAltar?.setFlag === 'mewtwoCaught',
    gymTabletGate: gymEntrance?.requireFlag === 'caveTabletRead',
    gymThreeTrainers: gymTrainerFlags.length === 3 &&
      ['gymTrainer1Defeated', 'gymTrainer2Defeated', 'gymTrainer3Defeated'].every((flag) => gymTrainerFlags.includes(flag))
  };
  const chapterSummary = chapters.CHAPTERS.map((chapter) => ({
    id: chapter.id,
    status: chapter.status,
    modules: chapter.modules.length,
    mapCount: Object.keys(chapter.mapModules).length
  }));
  const chapterPoolsMatch = chapters.CHAPTERS.every((chapter) =>
    Object.keys(chapter.mapModules).every((mapId) =>
      JSON.stringify(chapters.wordPoolForMap(mapId)) === JSON.stringify(MAPS[mapId].wordPool)
    )
  );
  const route1WordSource = chapters.wordSourceForMap('route1');
  const rocketNpc = MAPS.viridian.npcs.find((npc) => npc.id === 'viridian-rocket');
  const signatureEffects = ['petal-dance', 'flame-wheel', 'aqua-jet', 'thunderbolt', 'hyper-fang'];
  const signatureMoves = signatureEffects.map((effect) =>
    Object.values(species.MOVES).find((move) => move.effect === effect)
  );
  const signatureEffectsUsed = signatureEffects.every((effect) =>
    Object.values(species.SPECIES).some((entry) => entry.moves.some((move) => move.effect === effect))
  );
  const signatureEffectsResolve = signatureMoves.every((move) => Boolean(move) && battleEffects.resolveMoveEffect(move) === move.effect);
  let emptyPoolError = '';
  try {
    engine.makeQuestion([], 'meaning');
  } catch (error) {
    emptyPoolError = String(error);
  }
  return {
    wordCount: vocab.WORDS.length,
    moduleCount: vocab.CURRICULUM_MODULES.length,
    bookCount: books.size,
    modulesPerBook,
    missingWordIds,
    duplicateIds,
    invalidModules,
    firstChapterMaps,
    noExampleQuestion,
    audioQuestions,
    mapPoolMatches,
    mainlineLatches,
    caveDungeonRareEncounters,
    allDungeonsValid,
    dungeonChecks,
    dungeonFlagsUnique,
    chapterSummary,
    chapterPoolsMatch,
    route1WordSource,
    rocketWordModules: rocketNpc?.wordModules ?? [],
    signatureEffectsUsed,
    signatureEffectsResolve,
    emptyPoolError,
    cityFacilities,
    viridianStreetShopNpcs,
    cityFacilitiesOk,
    mapOrderMatches:
      expectedMapOrder.every((mapId) => MAP_ORDER.includes(mapId)) &&
      MAP_ORDER.length === Object.keys(MAPS).length &&
      new Set(MAP_ORDER).size === MAP_ORDER.length,
    routeChains: {
      route1: route1Chain.length >= 5 && chainConnected(route1Chain),
      route2: route2Chain.length >= 5 && chainConnected(route2Chain)
    },
    definitionsComplete,
    definitionCount,
    movesHaveEffects,
    moveEffectCount,
    speciesTypesMatch,
    pokemonCatalogComplete,
    pokemonCoreDataValid,
    officialPokemonSamplesOk,
    pokemonMovesResolve,
    habitatDataValid,
    habitatSamples,
    habitatSamplesOk,
    evolutionSamplesOk,
    evolutionTableValid,
    encounterTableValid,
    encounterSamplesOk,
    typeMetadataComplete,
    officialTypeChartMatch,
    dualTypeMultipliers,
    dualTypeMultipliersOk,
    immuneDamageZero,
    quizHints,
    spellingCoverage,
    spellingMaskCount: spellingMasks.length,
    newTextbookSelectionChecks
  };
});
if (curriculum.wordCount !== 677) throw new Error(`Expected 677 words, got ${curriculum.wordCount}`);
if (curriculum.moduleCount !== 80) throw new Error(`Expected 80 modules, got ${curriculum.moduleCount}`);
if (curriculum.bookCount !== 8 || curriculum.modulesPerBook.some((count) => count !== 10)) {
  throw new Error(`Expected 8 books with 10 modules each: ${JSON.stringify(curriculum)}`);
}
if (curriculum.missingWordIds.length > 0) throw new Error(`Missing word IDs: ${curriculum.missingWordIds.join(', ')}`);
if (curriculum.duplicateIds.length > 0) throw new Error(`Duplicate word IDs: ${curriculum.duplicateIds.join(', ')}`);
if (curriculum.invalidModules.length > 0) throw new Error(`Invalid modules: ${curriculum.invalidModules.join(', ')}`);
if (curriculum.firstChapterMaps.some((mapId) => !mapId)) throw new Error('Every 三年级上册 module needs a story map');
if (!curriculum.mapPoolMatches) throw new Error('Map word pools do not match curriculum Modules');
if (Object.values(curriculum.mainlineLatches).some((passed) => !passed)) {
  throw new Error(`Extended mainline gate chain is incomplete: ${JSON.stringify(curriculum.mainlineLatches)}`);
}
if (!curriculum.caveDungeonRareEncounters) {
  throw new Error('Mt. Moon depths must include rare wild encounters');
}
if (!curriculum.mapOrderMatches) throw new Error('Map order must include every expanded scene');
if (!curriculum.cityFacilitiesOk) {
  throw new Error(`Every city needs enterable center and mart facilities: ${JSON.stringify({
    facilities: curriculum.cityFacilities,
    viridianStreetShopNpcs: curriculum.viridianStreetShopNpcs
  })}`);
}
if (Object.values(curriculum.routeChains).some((passed) => !passed)) {
  throw new Error(`Both town routes must contain at least 5 connected scenes: ${JSON.stringify(curriculum.routeChains)}`);
}
if (!curriculum.definitionsComplete || curriculum.definitionCount !== 677) {
  throw new Error(`Every word needs an English definition: ${curriculum.definitionCount}`);
}
if (!curriculum.movesHaveEffects || curriculum.moveEffectCount < 20) {
  throw new Error(`Pokemon moves need distinct effects: ${curriculum.moveEffectCount}`);
}
if (!curriculum.speciesTypesMatch) throw new Error('Species must use their official Pokemon type combinations');
if (!curriculum.pokemonCatalogComplete) throw new Error('The Pokedex must contain all 153 Let\'s Go species with unique national Dex numbers');
if (!curriculum.pokemonCoreDataValid) throw new Error('Every species needs Chinese/English names, a description, and 1-2 valid official types');
if (!curriculum.officialPokemonSamplesOk) throw new Error('Official species type samples do not match the Games Press / Pokemon Company data');
if (!curriculum.pokemonMovesResolve) throw new Error('Every species needs at least four unique resolvable word moves');
if (!curriculum.habitatDataValid) throw new Error('Every species needs valid Let\'s Go Pikachu habitat entries and methods');
if (!curriculum.habitatSamplesOk) throw new Error(`Let's Go Pikachu habitat samples failed: ${JSON.stringify(curriculum.habitatSamples)}`);
if (!curriculum.evolutionSamplesOk) throw new Error('Let\'s Go level-up evolution samples failed');
if (!curriculum.evolutionTableValid) throw new Error('The level-up evolution table must contain only valid Let\'s Go evolutions');
if (!curriculum.encounterTableValid) throw new Error('Map encounter tables must sum to 100 and reference valid species and levels');
if (!curriculum.encounterSamplesOk) throw new Error('Map encounter tables must remove impossible Pikachu/Zubat spawns and gate forest Pikachu');
if (!curriculum.typeMetadataComplete) throw new Error('All 18 official element types need labels, colors, and battle colors');
if (!curriculum.officialTypeChartMatch) throw new Error('The official complete 18-type effectiveness chart is incomplete or inaccurate');
if (!curriculum.dualTypeMultipliersOk) {
  throw new Error(`Dual-type multipliers must multiply exactly: ${JSON.stringify(curriculum.dualTypeMultipliers)}`);
}
if (!curriculum.immuneDamageZero) throw new Error('Immune moves must deal zero damage and never crit');
if (curriculum.quizHints.some((entry) => !entry.hint || !entry.hintEn || !entry.definition || /[\u3400-\u9fff]/.test(entry.hintEn))) {
  throw new Error(`Every quiz needs Chinese guidance and an English definition: ${JSON.stringify(curriculum.quizHints)}`);
}
if (!curriculum.spellingCoverage || curriculum.spellingMaskCount < 600) {
  throw new Error(`Spelling questions must hide at least 50% of every word (${curriculum.spellingMaskCount} checked)`);
}
if (
  curriculum.chapterSummary.length !== 8 ||
  curriculum.chapterSummary.some((chapter) => chapter.modules !== 10) ||
  curriculum.chapterSummary.some((chapter) => chapter.id !== 'chapter-1-pewter' && chapter.mapCount < 3) ||
  curriculum.chapterSummary.filter((chapter) => chapter.status === 'playable').length !== 8
) {
  throw new Error(`Chapter configuration is incomplete: ${JSON.stringify(curriculum.chapterSummary)}`);
}
const mainlineChapterChecks = await page.evaluate(async () => {
  const { CHAPTER_MAINLINES, MAINLINE_BADGES, LEGACY_BADGE_ALIASES, mainlineByMapId, badgeById } = await import('/src/game/data/chapter-mainline.ts');
  const { MAPS } = await import('/src/game/data/maps.ts');
  const { WORLDS, CHAPTERS, modulesForMap } = await import('/src/game/data/chapters.ts');
  const expectedIds = [
    'chapter-2-cerulean', 'chapter-3-vermilion', 'chapter-4-celadon', 'chapter-5-fuchsia',
    'chapter-6-cinnabar', 'chapter-7-indigo', 'chapter-8-champion'
  ];
  const expectedRequiredByOrder = {
    2: ['boulder'],
    3: ['cascade'],
    4: ['thunder'],
    5: ['rainbow'],
    6: ['soul'],
    7: ['volcano'],
    8: ['boulder', 'cascade', 'thunder', 'rainbow', 'soul', 'volcano', 'marsh']
  };
  const checks = expectedIds.map((chapterId, index) => {
    const order = index + 2;
    const mainline = CHAPTER_MAINLINES.find((entry) => entry.chapterId === chapterId);
    if (!mainline) return { chapterId, order, checks: { missing: false } };
    const city = MAPS[mainline.cityMapId];
    const gym = MAPS[mainline.gymMapId];
    const dungeon = MAPS[mainline.dungeonMapId];
    const world = WORLDS.find((entry) => entry.id === mainline.worldId);
    const chapter = CHAPTERS.find((entry) => entry.id === chapterId);
    const leader = gym?.npcs.find((npc) => npc.action === 'leader');
    const trainers = gym?.npcs.filter((npc) => npc.action === 'trainer') ?? [];
    const boss = dungeon?.npcs.find((npc) => npc.action === 'boss');
    const nurse = city?.npcs.find((npc) => npc.action === 'nurse');
    const shop = city?.npcs.find((npc) => npc.action === 'shop');
    const caveProp = city?.props.find((prop) => prop.kind === 'cave' && prop.requireFlag === mainline.leaderFlag);
    const cavePortal = city?.portals.find((portal) => portal.targetMap === mainline.dungeonMapId);
    const gymPortal = city?.portals.find((portal) => portal.targetMap === mainline.gymMapId);
    const altar = dungeon?.props.find((prop) => prop.kind === 'altar');
    const storyNpc = mainline.storyNpc ? city?.npcs.find((npc) => npc.id === mainline.storyNpc.id) : null;
    const expectedRequired = expectedRequiredByOrder[order];
    const poolMatches = [mainline.cityMapId, mainline.gymMapId, mainline.dungeonMapId]
      .every((mapId) => modulesForMap(mapId).join(',') === '1,2,3,4,5,6,7,8,9,10');
    return {
      chapterId,
      order,
      checks: {
        allMaps: Boolean(city && gym && dungeon),
        mainlineLookup: mainlineByMapId(mainline.cityMapId)?.chapterId === chapterId &&
          mainlineByMapId(mainline.gymMapId)?.chapterId === chapterId &&
          mainlineByMapId(mainline.dungeonMapId)?.chapterId === chapterId,
        worldPlayable: world?.status === 'playable' &&
          world.mapIds.includes(mainline.cityMapId) &&
          world.mapIds.includes(mainline.gymMapId) &&
          world.mapIds.includes(mainline.dungeonMapId),
        chapterPlayable: chapter?.status === 'playable',
        requiredBadges: JSON.stringify(mainline.requiredBadges) === JSON.stringify(expectedRequired),
        leaderConfigured: Boolean(leader && leader.badgeId === mainline.leader.badgeId && badgeById(leader.badgeId) &&
          JSON.stringify(leader.requiredBadges) === JSON.stringify(expectedRequired) &&
          JSON.stringify(leader.requireFlags) === JSON.stringify(mainline.trainerFlags)),
        trainersConfigured: trainers.length === mainline.trainers.length &&
          mainline.trainers.every((trainer) => Boolean(trainer.flag) && trainer.team.length > 0 &&
            trainers.some((npc) => npc.id === trainer.id && npc.setFlag === trainer.flag)),
        storyConfigured: mainline.storyNpc ? Boolean(storyNpc && storyNpc.setFlag === mainline.storyNpc.flag) : true,
        bossConfigured: Boolean(boss && boss.setFlag === mainline.bossFlag && boss.enemyTeam && boss.enemyTeam.length >= 3),
        altarConfigured: Boolean(altar && altar.requireFlag === mainline.bossFlag &&
          altar.setFlag === mainline.altarFlag && altar.staticSpeciesId),
        facilities: Boolean(nurse && shop),
        caveGate: Boolean(caveProp && cavePortal && cavePortal.requireFlag === mainline.leaderFlag),
        gymPortal: Boolean(gymPortal && gymPortal.x === 5 && gymPortal.y === 5),
        wordPool: poolMatches
      }
    };
  });
  const allFlags = CHAPTER_MAINLINES.flatMap((mainline) => [
    ...mainline.trainerFlags,
    mainline.leaderFlag,
    mainline.bossFlag,
    mainline.altarFlag,
    ...(mainline.storyNpc ? [mainline.storyNpc.flag] : [])
  ]);
  const finalBoss = MAPS['world-champion-dungeon']?.npcs.find((npc) => npc.action === 'boss');
  const championLeader = MAPS['world-champion-gym']?.npcs.find((npc) => npc.action === 'leader');
  return {
    count: CHAPTER_MAINLINES.length,
    ids: CHAPTER_MAINLINES.map((entry) => entry.chapterId),
    checks,
    flagsUnique: new Set(allFlags).size === allFlags.length,
    finalBossFinal: finalBoss?.finalBattle === true,
    championLeaderBadge: championLeader?.badgeId === 'champion',
    badgeCount: MAINLINE_BADGES.length,
    aliasCount: Object.keys(LEGACY_BADGE_ALIASES).length
  };
});
if (
  mainlineChapterChecks.count !== 7 ||
  JSON.stringify(mainlineChapterChecks.ids) !== JSON.stringify([
    'chapter-2-cerulean', 'chapter-3-vermilion', 'chapter-4-celadon', 'chapter-5-fuchsia',
    'chapter-6-cinnabar', 'chapter-7-indigo', 'chapter-8-champion'
  ]) ||
  !mainlineChapterChecks.flagsUnique ||
  !mainlineChapterChecks.finalBossFinal ||
  !mainlineChapterChecks.championLeaderBadge ||
  mainlineChapterChecks.badgeCount !== 8 ||
  mainlineChapterChecks.aliasCount !== 8 ||
  mainlineChapterChecks.checks.some((entry) => Object.values(entry.checks).some((value) => !value))
) {
  throw new Error(`Secondary chapters are incomplete: ${JSON.stringify(mainlineChapterChecks)}`);
}
if (!curriculum.chapterPoolsMatch) throw new Error('Chapter map modules do not match map word pools');
if (!curriculum.allDungeonsValid || !curriculum.dungeonFlagsUnique) {
  throw new Error(`Town and world dungeon configuration is incomplete: ${JSON.stringify({
    checks: curriculum.dungeonChecks,
    flagsUnique: curriculum.dungeonFlagsUnique
  })}`);
}
if (
  !curriculum.route1WordSource.wordIds.length ||
  !curriculum.route1WordSource.bookLabel.includes('三年级上册') ||
  !curriculum.route1WordSource.moduleLabel.includes('Module 1') ||
  !curriculum.route1WordSource.moduleLabel.includes('Unit 1') ||
  curriculum.route1WordSource.unitTitles.length !== 1
) {
  throw new Error(`Route 1 must use the first textbook Module: ${JSON.stringify(curriculum.route1WordSource)}`);
}
if (JSON.stringify(curriculum.rocketWordModules) !== JSON.stringify([1])) {
  throw new Error(`Viridian rocket battle must override its word pool to Module 1: ${JSON.stringify(curriculum.rocketWordModules)}`);
}
if (!curriculum.emptyPoolError.includes('No vocabulary available for this stage')) {
  throw new Error(`Empty word pools must fail instead of falling back to every word: ${curriculum.emptyPoolError}`);
}
if (!curriculum.signatureEffectsUsed || !curriculum.signatureEffectsResolve) {
  throw new Error(`Signature moves must be attached and render their own effects: ${JSON.stringify(curriculum)}`);
}
if (curriculum.noExampleQuestion.answer !== 'naughty' || !curriculum.noExampleQuestion.prompt) {
  throw new Error(`Context fallback failed: ${JSON.stringify(curriculum.noExampleQuestion)}`);
}
if (curriculum.audioQuestions.some((question) => question.speakText !== question.word || question.answer !== question.word)) {
  throw new Error(`Every quiz kind must expose the word pronunciation: ${JSON.stringify(curriculum.audioQuestions)}`);
}
const textbookChecks = curriculum.newTextbookSelectionChecks;
if (
  textbookChecks.count !== 20 ||
  textbookChecks.legacyWordCount !== 677 ||
  textbookChecks.bankCount !== 8 ||
  textbookChecks.bankWordCount !== 8190 ||
  textbookChecks.english58Count !== 11 ||
  textbookChecks.english58BookCount !== 68 ||
  textbookChecks.english58UnitCount !== 404 ||
  textbookChecks.english58UniqueCount !== 5623 ||
  textbookChecks.english58ManifestRows !== 14491 ||
  textbookChecks.english58WordIdCount !== 5623 ||
  textbookChecks.english58ResolvedCount !== 5623 ||
  textbookChecks.english58HasAudio ||
  textbookChecks.english58ChooserCount !== 12 ||
  textbookChecks.chooserLegacyCount !== 1 ||
  textbookChecks.chooserBankCount !== 0 ||
  JSON.stringify(textbookChecks.defaultSelection) !== JSON.stringify({
    selectedTextbookIds: ['legacy-waiyanshe'],
    mainTextbookId: 'legacy-waiyanshe'
  }) ||
  JSON.stringify(textbookChecks.defaultChooserSelection) !== JSON.stringify({
    selectedTextbookIds: ['e58-rjxx2024'],
    mainTextbookId: 'e58-rjxx2024'
  }) ||
  !textbookChecks.consistent ||
  textbookChecks.legacySampleWord !== 'use' ||
  !textbookChecks.newSampleWord
) {
  throw new Error(`Textbook catalog counts or lookups are wrong: ${JSON.stringify(textbookChecks)}`);
}
if (
  textbookChecks.newOnly.wordCount === 0 ||
  !textbookChecks.newOnly.allFromPep ||
  !textbookChecks.newOnly.bookLabel.includes('人教版') ||
  !textbookChecks.newOnly.moduleLabel.includes('人教版 · Unit 1') ||
  textbookChecks.newOnly.moduleLabel.includes('Module') ||
  textbookChecks.newOnly.unitTitles.length !== 1 ||
  textbookChecks.newOnly.unitTitles[0][0] !== 'Unit 1' ||
  textbookChecks.newOnly.unitTitles[0][1] !== ''
) {
  throw new Error(`New textbook maps must use their real Units and word bank: ${JSON.stringify(textbookChecks.newOnly)}`);
}
const expectedListenKind = textbookChecks.systemSpeechAvailable ? 'listen' : 'meaning';
if (textbookChecks.listenFallbackKind !== expectedListenKind || textbookChecks.meaningHintEn !== null) {
  throw new Error(`New textbook listen questions must use system speech when available and degrade otherwise: ${JSON.stringify(textbookChecks)}`);
}
if (
  textbookChecks.e58Route.wordCount === 0 ||
  !textbookChecks.e58Route.allFromTextbook ||
  textbookChecks.e58Route.listenFallbackKind !== expectedListenKind ||
  textbookChecks.e58Route.meaningHintEn !== null ||
  textbookChecks.e58MissingBookFallbacks.some((entry) => entry.wordCount === 0 || !entry.allFromTextbook)
) {
  throw new Error(`English58 route pools must resolve and use the available pronunciation path: ${JSON.stringify({ e58Route: textbookChecks.e58Route, fallbacks: textbookChecks.e58MissingBookFallbacks })}`);
}
if (
  JSON.stringify(textbookChecks.order) !== JSON.stringify(['pep-wuxin', 'legacy-waiyanshe']) ||
  textbookChecks.mixedCount !== 980 + 677 ||
  textbookChecks.mixedFirstWord !== textbookChecks.expectedMixedFirstWord ||
  !textbookChecks.mixedStartsWithPep ||
  textbookChecks.validation.some((message) => !message)
) {
  throw new Error(`Textbook multi-select ordering or validation is wrong: ${JSON.stringify(textbookChecks)}`);
}

await page.click('#title-new');
await wait(450);
await page.waitForSelector('#player-name-input', { timeout: 6000 });
await page.locator('#player-name-input').fill('主测试玩家');
await page.click('#confirm-player-name');
await wait(450);
if ((await page.locator('.hero-card').count()) !== 4) throw new Error('Character chooser missing');
await page.waitForFunction(
  () => [...document.querySelectorAll('.hero-portrait')].length === 4 &&
    [...document.querySelectorAll('.hero-portrait')].every((image) =>
      image.complete && image.naturalWidth === 640 && image.naturalHeight === 800
    ),
  null,
  { timeout: 5000 }
);
const heroPortraitSources = await page.locator('.hero-portrait').evaluateAll((images) =>
  images.map((image) => image.getAttribute('src') ?? '')
);
if (heroPortraitSources.some((src) => !src.includes('/q-portraits/trainer_'))) {
  throw new Error(`Character chooser must use the static Q-style portraits: ${JSON.stringify(heroPortraitSources)}`);
}
await page.click('[data-character="red"]');
await page.waitForSelector('#confirm-textbooks', { timeout: 6000 });
if ((await page.locator('.textbook-card').count()) !== 12) {
  throw new Error('Textbook chooser must list all 12 chooser textbooks');
}
await page.click('#confirm-textbooks');
await wait(1100);
if ((await page.locator('#hud .hud-map').textContent()) !== '真新镇') {
  throw new Error('World screen did not start in 真新镇');
}
const worldCharacterTextures = await page.evaluate(() => {
  const scene = window.__wordPokemon.game.scene.getScene('WorldScene');
  const describe = (sprite) => ({
    texture: sprite.texture.key,
    frame: sprite.frame.name,
    sourcePortrait: sprite.texture.customData?.sourcePortrait ?? null,
    usesQPortrait: sprite.texture.customData?.usesQPortrait === true
  });
  return {
    player: describe(scene.player),
    npcs: [...scene.npcSprites.entries()].map(([id, sprite]) => ({ id, ...describe(sprite) }))
  };
});
if (
  worldCharacterTextures.player.texture !== 'hero_red' ||
  worldCharacterTextures.player.sourcePortrait !== 'trainer_red' ||
  !worldCharacterTextures.player.usesQPortrait ||
  worldCharacterTextures.npcs.length < 2 ||
  worldCharacterTextures.npcs.some((npc) => !npc.usesQPortrait || !npc.sourcePortrait)
) {
  throw new Error(`World scene must render the player and NPCs with Q-style textures: ${JSON.stringify(worldCharacterTextures)}`);
}
const iconControls = await page.evaluate(() => ({
  menuButtons: [...document.querySelectorAll('#hud [data-menu]')].map((button) => ({
    menu: button.getAttribute('data-menu'),
    text: button.textContent?.trim() ?? '',
    icon: Boolean(button.querySelector('svg.ui-icon'))
  })),
  interactIcon: Boolean(document.querySelector('#interact-button .interact-icon svg.ui-icon'))
}));
if (
  iconControls.menuButtons.length < 6 ||
  !iconControls.menuButtons.some((button) => button.menu === 'pokedex') ||
  iconControls.menuButtons.some((button) => button.text || !button.icon) ||
  !iconControls.interactIcon
) {
  throw new Error(`HUD and world controls must render as icons: ${JSON.stringify(iconControls)}`);
}
const worldMusic = await page.evaluate(() => window.__wordPokemon.audio.getDebugState());
if (worldMusic.track !== 'town' || worldMusic.contextState !== 'running' || !worldMusic.playing) {
  throw new Error(`World music did not start after the first user gesture: ${JSON.stringify(worldMusic)}`);
}

const audioSfxIds = [
  'uiClick',
  'confirm',
  'cancel',
  'warning',
  'step',
  'grass',
  'bump',
  'dialogue',
  'correct',
  'wrong',
  'encounterWild',
  'encounterTrainer',
  'attack',
  'hit',
  'superEffective',
  'faint',
  'catchThrow',
  'catchShake',
  'catchSuccess',
  'catchFail',
  'heal',
  'purchase',
  'levelUp',
  'victory',
  'defeat',
  'run'
];
const audioRuntime = await page.evaluate((sfxIds) => {
  const audio = window.__wordPokemon.audio;
  const failures = [];
  const tracks = [
    'title',
    'town',
    'route',
    'forest',
    'cave',
    'indoor',
    'gym',
    'battle',
    'battle-trainer',
    'battle-rocket',
    'battle-gym',
    'battle-boss',
    'catch'
  ];
  const trackStates = [];
  for (const id of tracks) {
    try {
      audio.play(id);
      trackStates.push({ id, track: audio.getDebugState().track });
    } catch (error) {
      failures.push(`track:${id}:${error instanceof Error ? error.message : String(error)}`);
    }
  }
  audio.play('town');
  for (const id of sfxIds) {
    try {
      audio.playSfx(id);
    } catch (error) {
      failures.push(`sfx:${id}:${error instanceof Error ? error.message : String(error)}`);
    }
  }
  const debug = audio.getDebugState();
  return {
    failures,
    trackStates,
    lastSfx: debug.lastSfx
  };
}, audioSfxIds);
await wait(900);
const audioSettled = await page.evaluate(() => window.__wordPokemon.audio.getDebugState());
if (
  audioRuntime.failures.length > 0 ||
  audioRuntime.trackStates.length !== 13 ||
  audioRuntime.trackStates.some((state) => state.track !== state.id) ||
  audioRuntime.lastSfx !== 'run' ||
  audioSettled.track !== 'town' ||
  audioSettled.contextState !== 'running' ||
  !audioSettled.playing ||
  errors.length > 0
) {
  throw new Error(`Licensed music and SFX failed at runtime: ${JSON.stringify({ audioRuntime, audioSettled })} ${errors.join('\n')}`);
}

await runStudyFlow();

const stepsBefore = await page.evaluate(() => window.__wordPokemon.state.totalSteps);
await page.locator('.dpad-button.down').click();
await wait(500);
const stepsAfter = await page.evaluate(() => window.__wordPokemon.state.totalSteps);
if (stepsAfter <= stepsBefore) throw new Error('D-pad movement did not update steps');
const movementSfx = await page.evaluate(() => window.__wordPokemon.audio.getDebugState());
if (!movementSfx.recentSfx.includes('step') && !movementSfx.recentSfx.includes('grass')) {
  throw new Error(`Walking should play a footstep or grass effect: ${JSON.stringify(movementSfx)}`);
}
await page.evaluate(() => {
  const { state, game } = window.__wordPokemon;
  const scene = game.scene.getScene('WorldScene');
  state.playerX = 8;
  state.playerY = 8;
  state.facing = 'right';
  scene.facing = 'right';
  scene.player.setPosition(8 * 48 + 24, 8 * 48 + 24);
  scene.playerShadow.setPosition(8 * 48 + 24, 8 * 48 + 24 + 15);
  scene.player.setDepth(8 * 48 + 24);
  window.__walkStepsBefore = state.totalSteps;
  window.__walkAnimationStops = 0;
  window.__walkFrames = [];
  scene.__walkFrameSampler = true;
  const stop = scene.player.anims.stop.bind(scene.player.anims);
  scene.player.anims.stop = (...args) => {
    window.__walkAnimationStops += 1;
    return stop(...args);
  };
  const sampleWalkFrames = () => {
    if (!scene.__walkFrameSampler) return;
    if (scene.player.anims.isPlaying) {
      window.__walkFrames.push(Number(scene.player.frame.name));
    }
    requestAnimationFrame(sampleWalkFrames);
  };
  requestAnimationFrame(sampleWalkFrames);
});
await page.keyboard.down('ArrowRight');
await wait(900);
const continuousWalk = await page.evaluate(() => {
  const { state, game } = window.__wordPokemon;
  const scene = game.scene.getScene('WorldScene');
  scene.__walkFrameSampler = false;
  return {
    moved: state.totalSteps - window.__walkStepsBefore,
    animationStops: window.__walkAnimationStops,
    animationPlaying: scene.player.anims.isPlaying,
    frames: [...new Set(window.__walkFrames)].sort((first, second) => first - second)
  };
});
await page.keyboard.up('ArrowRight');
await wait(220);
const walkStopped = await page.evaluate(() => {
  const scene = window.__wordPokemon.game.scene.getScene('WorldScene');
  return { animationPlaying: scene.player.anims.isPlaying, moving: scene.moving };
});
if (continuousWalk.moved < 3) {
  throw new Error(`Held direction should walk continuously: ${JSON.stringify(continuousWalk)}`);
}
if (continuousWalk.animationStops !== 0 || !continuousWalk.animationPlaying) {
  throw new Error(`Walking animation should continue between tiles: ${JSON.stringify(continuousWalk)}`);
}
if (continuousWalk.frames.length < 2 || !continuousWalk.frames.includes(7) || !continuousWalk.frames.includes(8)) {
  throw new Error(`Walking animation should alternate articulated gait frames: ${JSON.stringify(continuousWalk)}`);
}
if (walkStopped.animationPlaying || walkStopped.moving) {
  throw new Error(`Walking animation should settle after key release: ${JSON.stringify(walkStopped)}`);
}
await page.evaluate(() => {
  const { state, game } = window.__wordPokemon;
  const scene = game.scene.getScene('WorldScene');
  state.playerX = 12;
  state.playerY = 10;
  state.facing = 'down';
  scene.facing = 'down';
  scene.player.setPosition(12 * 48 + 24, 10 * 48 + 24);
  scene.playerShadow.setPosition(12 * 48 + 24, 10 * 48 + 24 + 15);
  scene.player.setDepth(10 * 48 + 24);
  window.__upStepsBefore = state.totalSteps;
  window.__upFrames = [];
  scene.__walkFrameSampler = true;
  const sampleUpFrames = () => {
    if (!scene.__walkFrameSampler) return;
    if (scene.player.anims.isPlaying) {
      window.__upFrames.push(Number(scene.player.frame.name));
    }
    requestAnimationFrame(sampleUpFrames);
  };
  requestAnimationFrame(sampleUpFrames);
});
await page.keyboard.down('ArrowUp');
await wait(900);
const upwardWalk = await page.evaluate(() => {
  const { state, game } = window.__wordPokemon;
  const scene = game.scene.getScene('WorldScene');
  scene.__walkFrameSampler = false;
  return {
    moved: state.totalSteps - window.__upStepsBefore,
    facing: scene.facing,
    animationPlaying: scene.player.anims.isPlaying,
    frames: [...new Set(window.__upFrames)].sort((first, second) => first - second)
  };
});
await page.keyboard.up('ArrowUp');
await wait(260);
const upwardStopped = await page.evaluate(() => {
  const scene = window.__wordPokemon.game.scene.getScene('WorldScene');
  return {
    animationPlaying: scene.player.anims.isPlaying,
    moving: scene.moving,
    facing: scene.facing,
    frame: Number(scene.player.frame.name)
  };
});
if (upwardWalk.moved < 3 || upwardWalk.facing !== 'up') {
  throw new Error(`Holding ArrowUp should move upward: ${JSON.stringify(upwardWalk)}`);
}
if (!upwardWalk.animationPlaying || upwardWalk.frames.length < 2 || !upwardWalk.frames.includes(5) || !upwardWalk.frames.includes(6)) {
  throw new Error(`Upward walking should alternate back-view gait frames 5/6: ${JSON.stringify(upwardWalk)}`);
}
if (upwardStopped.animationPlaying || upwardStopped.moving || upwardStopped.facing !== 'up' || upwardStopped.frame !== 1) {
  throw new Error(`Upward idle should settle on back-view frame 1: ${JSON.stringify(upwardStopped)}`);
}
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
if ((await page.locator('#interact-button').getAttribute('data-mode')) !== 'talk') {
  throw new Error('NPC interaction button should switch to talk mode');
}
await page.keyboard.press('e');
await wait(700);
const npcInteraction = await page.evaluate(() => ({
  dialogue: Boolean(document.querySelector('#dialogue-layer:not(.hidden)')),
  battle: window.__wordPokemon.game.scene.isActive('BattleScene'),
  dialogueIcon: Boolean(document.querySelector('.dialogue-next svg.ui-icon')),
  dialogueText: document.querySelector('.dialogue-next')?.textContent?.trim() ?? ''
}));
if (!npcInteraction.dialogue || npcInteraction.battle) {
  throw new Error(`NPC interaction should open dialogue, not battle: ${JSON.stringify(npcInteraction)}`);
}
if (!npcInteraction.dialogueIcon || npcInteraction.dialogueText) {
  throw new Error(`Dialogue advance control must be icon-only: ${JSON.stringify(npcInteraction)}`);
}
for (let i = 0; i < 10; i += 1) {
  if (!(await page.locator('#dialogue-layer:not(.hidden)').count())) break;
  await page.locator('.dialogue-box').click();
  await wait(180);
}
await wait(300);
await page.waitForSelector('.starter-card', { timeout: 5000 }).catch(() => {});
const starterSpecies = await page.locator('.pick-starter').evaluateAll((buttons) =>
  buttons.map((button) => button.getAttribute('data-species'))
);
if (starterSpecies.join(',') !== 'pikachu,bulbasaur,charmander,squirtle') {
  throw new Error(`Starter chooser order is wrong: ${JSON.stringify(starterSpecies)}`);
}
const starterTypePills = await page.locator('.pick-starter').evaluateAll((buttons) =>
  buttons.map((button) => ({
    id: button.getAttribute('data-species'),
    types: [...(button.closest('.starter-card')?.querySelectorAll('.type-pill') ?? [])]
      .map((pill) => pill.textContent?.trim() ?? '')
  }))
);
if (
  JSON.stringify(starterTypePills) !== JSON.stringify([
    { id: 'pikachu', types: ['电'] },
    { id: 'bulbasaur', types: ['草', '毒'] },
    { id: 'charmander', types: ['火'] },
    { id: 'squirtle', types: ['水'] }
  ])
) {
  throw new Error(`Starter cards must render every official type: ${JSON.stringify(starterTypePills)}`);
}
const starterSubtitle = (await page.locator('.modal-subtitle').textContent()) ?? '';
if (!starterSubtitle.includes('四只')) throw new Error('Starter chooser subtitle was not updated');
await page.click('[data-species="pikachu"]');
await wait(600);
for (let i = 0; i < 10; i += 1) {
  if (!(await page.locator('#dialogue-layer:not(.hidden)').count())) break;
  await page.locator('.dialogue-box').click();
  await wait(180);
}
const starterState = await page.evaluate(() => window.__wordPokemon?.state);
if (
  starterState?.starterId !== 'pikachu' ||
  starterState?.party.length !== 1 ||
  starterState?.party[0]?.speciesId !== 'pikachu'
) {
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
const routeMusic = await page.evaluate(() => window.__wordPokemon.audio.getDebugState());
if (routeMusic.track !== 'route') {
  throw new Error('Route scene should switch to route music automatically: ' + JSON.stringify(routeMusic));
}
if ((await page.locator('.answer-button, .question-options').count()) !== 0) {
  throw new Error('Choice buttons should not exist anymore');
}

const normalization = await page.evaluate(async () => {
  const engine = await import('/src/game/core/quiz-engine.ts');
  return {
    fastFood: engine.answersMatch('  FAST-FOOD ', 'fast food'),
    spacing: engine.answersMatch('a  knife  and fork', 'a knife and fork'),
    contractionSame: engine.answersMatch('I’m', 'I am'),
    contractionExpected: engine.answersMatch("can't", 'cannot'),
    parenthesizedEquals: engine.answersMatch('TV', 'TV (=television)'),
    pluralParenthetical: engine.answersMatch('children', 'child (pl. children)'),
    spellingVariant: engine.answersMatch('colour', 'colour (AmE color)'),
    irregularVerb: engine.answersMatch('brought', 'bring (brought)'),
    slashArticle: engine.answersMatch('an', 'a/an'),
    slashSynonym: engine.answersMatch('hi', 'hello/hi'),
    optionalPrefix: engine.answersMatch('full of', '(be) full of'),
    morphologyDistinct: engine.answersMatch('use', 'used')
  };
});
if (
  !normalization.fastFood ||
  !normalization.spacing ||
  !normalization.contractionSame ||
  !normalization.contractionExpected ||
  !normalization.parenthesizedEquals ||
  !normalization.pluralParenthetical ||
  !normalization.spellingVariant ||
  !normalization.irregularVerb ||
  !normalization.slashArticle ||
  !normalization.slashSynonym ||
  !normalization.optionalPrefix ||
  normalization.morphologyDistinct
) {
  throw new Error(`Answer normalization is wrong: ${JSON.stringify(normalization)}`);
}

const spawns = await page.evaluate(() => {
  const scene = window.__wordPokemon.game.scene.getScene('WorldScene');
  return (scene.wildSpawns ?? []).map((spawn) => ({
    id: spawn.id,
    x: spawn.x,
    y: spawn.y,
    species: spawn.entry.speciesId,
    level: spawn.level
  }));
});
if (spawns.length < 2) throw new Error(`Expected visible wild spawns, got ${spawns.length}`);

const grassWalk = await page.evaluate(async () => {
  const { game, state } = window.__wordPokemon;
  const scene = game.scene.getScene('WorldScene');
  const tile = 48;
  let start = null;
  for (let y = 0; y < scene.map.height && !start; y += 1) {
    for (let x = 0; x < scene.map.width; x += 1) {
      if (scene.tileAt(x, y) !== 'G' || !scene.isWalkable(x, y) || scene.portalAt(x, y)) continue;
      const walkableNeighbors = [[1, 0], [0, 1], [-1, 0], [0, -1]].filter(([dx, dy]) =>
        scene.isWalkable(x + dx, y + dy) && !scene.portalAt(x + dx, y + dy)
      );
      if (walkableNeighbors.length >= 2) {
        start = { x, y, directions: walkableNeighbors };
        break;
      }
    }
  }
  if (!start) return { error: 'no walkable grass tile' };
  state.playerX = start.x;
  state.playerY = start.y;
  scene.player.setPosition(start.x * tile + tile / 2, start.y * tile + tile / 2);
  scene.playerShadow.setPosition(start.x * tile + tile / 2, start.y * tile + tile / 2 + 15);
  scene.player.setDepth(start.y * tile + tile / 2);
  const beforeSteps = state.totalSteps;
  for (const [dx, dy] of start.directions) {
    await scene.tryMove(dx, dy);
    await new Promise((resolve) => window.setTimeout(resolve, 260));
  }
  const grassTiles = scene.grassTiles ?? [];
  return {
    moved: state.totalSteps - beforeSteps,
    battle: game.scene.isActive('BattleScene'),
    world: game.scene.isActive('WorldScene'),
    grassTileCount: grassTiles.length,
    bladesPerTile: grassTiles.map((tile) => tile.blades.length),
    twoLayerBlades: grassTiles.every((tile) =>
      tile.blades.some((blade) => blade.front) && tile.blades.some((blade) => !blade.front)
    ),
    bentTiles: grassTiles.filter((tile) => tile.bendX !== 0 || tile.bendY !== 0).length
  };
});
if (grassWalk.error) throw new Error(grassWalk.error);
if (grassWalk.battle || !grassWalk.world) throw new Error('Walking in grass started a random battle');
if (grassWalk.moved < 1) throw new Error('Grass walk did not move the player');
if (grassWalk.grassTileCount < 10) throw new Error(`Expected procedural grass patches, got ${grassWalk.grassTileCount}`);
if (grassWalk.bladesPerTile.some((count) => count !== 14)) {
  throw new Error(`Every grass tile should have 14 blades: ${JSON.stringify(grassWalk.bladesPerTile.slice(0, 8))}`);
}
if (!grassWalk.twoLayerBlades) throw new Error('Grass blades should be split into front and back layers');
if (grassWalk.bentTiles < 1) throw new Error('Walking through grass did not bend any blades');

const encounter = await page.evaluate(() => {
  const { game, state } = window.__wordPokemon;
  const scene = game.scene.getScene('WorldScene');
  const spawn = scene.wildSpawns[0];
  if (!spawn) return { error: 'no spawn to interact with' };
  const tile = 48;
  const directions = [[0, -1, 'up'], [0, 1, 'down'], [-1, 0, 'left'], [1, 0, 'right']];
  const spot = directions.find(([dx, dy]) => scene.isWalkable(spawn.x + dx, spawn.y + dy));
  if (!spot) return { error: 'spawn has no reachable neighbor' };
  const [dx, dy, facing] = spot;
  const x = spawn.x + dx;
  const y = spawn.y + dy;
  state.playerX = x;
  state.playerY = y;
  state.facing = facing;
  scene.facing = facing;
  scene.player.setPosition(x * tile + tile / 2, y * tile + tile / 2);
  scene.playerShadow.setPosition(x * tile + tile / 2, y * tile + tile / 2 + 15);
  scene.player.setDepth(y * tile + tile / 2);
  return { id: spawn.id, species: spawn.entry.speciesId, level: spawn.level };
});
if (encounter.error) throw new Error(encounter.error);
await wait(220);
if ((await page.locator('#interact-button').getAttribute('data-mode')) !== 'interact') {
  throw new Error('Wild spawn interaction button should switch to interact mode');
}
await page.keyboard.press('e');
await wait(1800);
const battleStarted = await page.evaluate(() => {
  const { game, state } = window.__wordPokemon;
  return {
    active: game.scene.isActive('BattleScene'),
    id: state.activeBattle?.id ?? null,
    mode: state.activeBattle?.mode ?? null,
    musicTrack: window.__wordPokemon.audio.getDebugState().track
  };
});
if (
  !battleStarted.active ||
  battleStarted.mode !== 'wild' ||
  battleStarted.id !== encounter.id ||
  battleStarted.musicTrack !== 'battle'
) {
  throw new Error(`Interacting did not start the expected wild battle: ${JSON.stringify(battleStarted)}`);
}

const wildUi = await page.evaluate(() => {
  const { state, game } = window.__wordPokemon;
  const battle = state.activeBattle;
  return {
    active: game.scene.isActive('BattleScene'),
    moveButtons: document.querySelectorAll('.move-button').length,
    noMoves: document.querySelector('.battle-no-moves')?.textContent ?? '',
    message: document.querySelector('#battle-message')?.textContent ?? '',
    rule: document.querySelector('#battle-rule')?.textContent ?? '',
    catchButtons: document.querySelectorAll('#battle-catch').length,
    pokeballs: state.inventory.pokeballs,
    turn: battle?.turn ?? null,
    enemyHp: battle?.enemyTeam[0]?.hp ?? null,
    playerHp: state.party[battle?.playerIndex ?? 0]?.hp ?? null
  };
});
if (
  !wildUi.active ||
  wildUi.moveButtons !== 0 ||
  !wildUi.noMoves.includes('野生宝可梦不能对战') ||
  !wildUi.message.includes('只能投出精灵球收服') ||
  !wildUi.rule.includes('精灵球收服') ||
  wildUi.catchButtons !== 1
) {
  throw new Error(`Wild battles must only allow Pokeball capture: ${JSON.stringify(wildUi)}`);
}

const battleWordSource = await page.evaluate(async () => {
  const { state } = window.__wordPokemon;
  const { saveNow } = await import('/src/game/core/game-state.ts');
  const { getActiveSaveKey } = await import('/src/game/core/save-system.ts');
  saveNow();
  const stored = JSON.parse(localStorage.getItem(getActiveSaveKey()) ?? '{}').activeBattle;
  const battle = state.activeBattle;
  return {
    livePool: battle?.wordPool ?? [],
    storedPool: stored?.wordPool ?? [],
    liveBook: battle?.bookLabel ?? '',
    storedBook: stored?.bookLabel ?? '',
    liveModules: battle?.moduleLabel ?? '',
    storedModules: stored?.moduleLabel ?? '',
    liveUnits: battle?.unitTitles ?? [],
    storedUnits: stored?.unitTitles ?? [],
    sourceText: document.querySelector('.battle-source')?.textContent ?? ''
  };
});
if (
  battleWordSource.livePool.length === 0 ||
  JSON.stringify(battleWordSource.livePool) !== JSON.stringify(battleWordSource.storedPool) ||
  !battleWordSource.liveBook.includes('三年级上册') ||
  battleWordSource.liveBook !== battleWordSource.storedBook ||
  !battleWordSource.liveModules.includes('Unit 1') ||
  battleWordSource.liveModules !== battleWordSource.storedModules ||
  JSON.stringify(battleWordSource.liveUnits) !== JSON.stringify(battleWordSource.storedUnits) ||
  !battleWordSource.sourceText.includes('三年级上册') ||
  !battleWordSource.sourceText.includes('Unit 1')
) {
  throw new Error(`Battle word source must be stage-scoped and persist in the snapshot: ${JSON.stringify(battleWordSource)}`);
}

const moveGuard = await page.evaluate(async () => {
  const { state, game } = window.__wordPokemon;
  const scene = game.scene.getScene('BattleScene');
  const battle = state.activeBattle;
  const player = state.party[battle.playerIndex];
  const before = {
    turn: battle.turn,
    enemyHp: battle.enemyTeam[0].hp,
    playerHp: player.hp,
    questions: document.querySelectorAll('.question-panel').length
  };
  await scene.useMove(player.moves[0]);
  return {
    before,
    after: {
      turn: battle.turn,
      enemyHp: battle.enemyTeam[0].hp,
      playerHp: player.hp,
      questions: document.querySelectorAll('.question-panel').length
    },
    message: document.querySelector('#battle-message')?.textContent ?? ''
  };
});
if (
  moveGuard.after.questions !== 0 ||
  moveGuard.after.turn !== moveGuard.before.turn ||
  moveGuard.after.enemyHp !== moveGuard.before.enemyHp ||
  moveGuard.after.playerHp !== moveGuard.before.playerHp ||
  !moveGuard.message.includes('只能投出精灵球收服')
) {
  throw new Error(`Wild battles must reject move attacks: ${JSON.stringify(moveGuard)}`);
}

await page.evaluate(() => {
  window.__wordPokemonOriginalRandom = Math.random;
  Math.random = () => 0.999;
});
await page.locator('#battle-catch').click();
await wait(700);
const catchPromptMessage = (await page.locator('#battle-message').textContent()) ?? '';
if (!catchPromptMessage.includes('连续回答 6 道单词题')) {
  throw new Error(`Catch prompt must explain the six-question check: ${catchPromptMessage}`);
}
for (let i = 0; i < 6; i += 1) {
  await page.waitForSelector('#question-input', { timeout: 5000 });
  if (i === 0) await answerCurrent();
  else await answerWrongCurrent();
  await wait(260);
}
await page.waitForFunction(() => !window.__wordPokemon.state.activeBattle?.catch, null, { timeout: 10000 });
await page.waitForFunction(
  () => !document.querySelector('#battle-command')?.classList.contains('hidden'),
  null,
  { timeout: 10000 }
);
await wait(220);
const catchFailState = await page.evaluate(() => {
  const { state } = window.__wordPokemon;
  const battle = state.activeBattle;
  return {
    pokeballs: state.inventory.pokeballs,
    turn: battle.turn,
    enemyHp: battle.enemyTeam[0].hp,
    playerHp: state.party[battle.playerIndex].hp,
    catch: Boolean(battle.catch),
    track: window.__wordPokemon.audio.getDebugState().track,
    resultOpen: Boolean(document.querySelector('.battle-result-panel')),
    commandVisible: !document.querySelector('#battle-command')?.classList.contains('hidden'),
    message: document.querySelector('#battle-message')?.textContent ?? ''
  };
});
if (
  catchFailState.pokeballs !== wildUi.pokeballs - 1 ||
  catchFailState.turn !== wildUi.turn ||
  catchFailState.enemyHp !== wildUi.enemyHp ||
  catchFailState.playerHp !== wildUi.playerHp ||
  catchFailState.catch ||
  catchFailState.track !== 'battle' ||
  catchFailState.resultOpen ||
  !catchFailState.commandVisible ||
  !catchFailState.message.includes('只能投出精灵球收服')
) {
  throw new Error(`Failed capture must only consume one Pokeball: ${JSON.stringify({ wildUi, catchFailState })}`);
}
await page.evaluate(() => {
  if (window.__wordPokemonOriginalRandom) Math.random = window.__wordPokemonOriginalRandom;
});

await page.locator('#battle-catch').click();
await wait(700);
const catchKinds = [];
for (let i = 0; i < 6; i += 1) {
  await page.waitForSelector('#question-input', { timeout: 5000 });
  catchKinds.push(await page.locator('.question-panel').getAttribute('class'));
  await answerCurrent();
  await wait(260);
}
const catchSpeechAvailable = await page.evaluate(async () =>
  (await import('/src/game/core/pronunciation.ts')).hasSystemSpeech()
);
const listenOrMeaning = catchSpeechAvailable ? 'kind-listen' : 'kind-meaning';
const expectedCatchKinds = ['kind-meaning', listenOrMeaning, 'kind-spelling', 'kind-meaning', listenOrMeaning, 'kind-spelling'];
if (
  catchKinds.length !== expectedCatchKinds.length ||
  !expectedCatchKinds.every((kind, index) => catchKinds[index]?.includes(kind))
) {
  throw new Error(`Each Pokeball must ask 6 ordered word questions: ${JSON.stringify(catchKinds)}`);
}
await page.waitForSelector('.battle-result-panel', { timeout: 10000 });
const wildCatch = await page.evaluate((species) => {
  const state = window.__wordPokemon.state;
  return {
    title: document.querySelector('.battle-result-panel h2')?.textContent ?? '',
    caught: state.caughtSpecies.includes(species),
    party: state.party.length,
    pc: state.pc.length,
    pokeballs: state.inventory.pokeballs
  };
}, encounter.species);
if (
  wildCatch.title !== '收服成功！' ||
  !wildCatch.caught ||
  wildCatch.party + wildCatch.pc !== 2 ||
  wildCatch.pokeballs !== wildUi.pokeballs - 2
) {
  throw new Error(`Wild Pokemon must be caught with Pokeballs only: ${JSON.stringify(wildCatch)}`);
}
await page.locator('#battle-result-continue').click();
await wait(1200);
const spawnFlag = await page.evaluate((id) => Boolean(window.__wordPokemon.state.flags[id]), encounter.id);
if (!spawnFlag) throw new Error('Captured wild spawn flag was not set');

await page.reload({ waitUntil: 'domcontentloaded' });
await wait(1800);
if (!(await page.locator('#title-continue').count())) throw new Error('Continue button missing after reload');
await continuePlayer(page);
await wait(1300);
const restored = await page.evaluate(() => window.__wordPokemon?.state);
if (restored?.party.length !== 2 || restored?.currentMap !== 'route1') {
  throw new Error('Save/continue did not restore progress');
}

await page.evaluate(() => {
  const { state, save, game } = window.__wordPokemon;
  state.inventory.pokeballs = 0;
  state.activeBattle = {
    id: 'smoke-catch',
    mode: 'wild',
    title: '野生的波波出现了！',
    enemyTeam: [{
      uid: 'catch-enemy',
      speciesId: 'pidgey',
      level: 4,
      hp: 40,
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
  save();
  game.scene.stop('WorldScene');
  game.scene.start('BattleScene');
});
await wait(1800);
const emptyBallState = await page.evaluate(async () => {
  const { state, game } = window.__wordPokemon;
  const scene = game.scene.getScene('BattleScene');
  const button = document.querySelector('#battle-catch');
  const before = {
    party: state.party.length,
    pc: state.pc.length,
    pokeballs: state.inventory.pokeballs
  };
  if (!(button instanceof HTMLButtonElement)) return { error: 'catch button missing' };
  const disabled = button.disabled;
  const label = button.getAttribute('aria-label') ?? '';
  const title = button.title;
  button.click();
  await scene.tryCatch();
  return {
    disabled,
    label,
    title,
    before,
    after: {
      party: state.party.length,
      pc: state.pc.length,
      pokeballs: state.inventory.pokeballs,
      catching: Boolean(state.activeBattle?.catch)
    }
  };
});
if (emptyBallState.error) throw new Error(emptyBallState.error);
if (!emptyBallState.disabled || !emptyBallState.label.includes('没有精灵球') || !emptyBallState.title.includes('没有精灵球')) {
  throw new Error(`Empty pokeball button should be disabled: ${JSON.stringify(emptyBallState)}`);
}
if (
  emptyBallState.after.party !== emptyBallState.before.party ||
  emptyBallState.after.pc !== emptyBallState.before.pc ||
  emptyBallState.after.pokeballs !== 0 ||
  emptyBallState.after.catching
) {
  throw new Error(`Empty pokeballs must not start a catch: ${JSON.stringify(emptyBallState)}`);
}
await page.evaluate(() => {
  const { state, game, save } = window.__wordPokemon;
  state.inventory.pokeballs = 3;
  save();
  game.scene.getScene('BattleScene').beginPlayerTurn();
});
await wait(120);
await page.locator('#battle-catch').click();
await wait(700);
const catchMusic = await page.evaluate(() => window.__wordPokemon.audio.getDebugState().track);
if (catchMusic !== 'catch') {
  throw new Error(`Throwing a Pokeball must switch to catch music: ${catchMusic}`);
}
const catchThrowSfx = await page.evaluate(() => window.__wordPokemon.audio.getDebugState().recentSfx);
if (!catchThrowSfx.includes('catchThrow')) {
  throw new Error(`Throwing a Pokeball must play its sound immediately: ${JSON.stringify(catchThrowSfx)}`);
}
for (let i = 0; i < 6; i += 1) {
  await page.waitForSelector('#question-input', { timeout: 5000 });
  if (i === 0 && (await page.locator('.question-panel').getAttribute('data-question-mode')) !== 'catch') {
    throw new Error('Catch check question should use catch feedback mode');
  }
  await answerCurrent();
  await wait(260);
}
await page.waitForSelector('.battle-result-panel', { timeout: 8000 });
const catchState = await page.evaluate(() => {
  const state = window.__wordPokemon.state;
  return {
    title: document.querySelector('.battle-result-panel h2')?.textContent ?? '',
    caught: state.caughtSpecies.includes('pidgey'),
    party: state.party.length,
    pc: state.pc.length,
    pokeballs: state.inventory.pokeballs,
    track: window.__wordPokemon.audio.getDebugState().track,
    recentSfx: window.__wordPokemon.audio.getDebugState().recentSfx
  };
});
if (
  catchState.title !== '收服成功！' ||
  !catchState.caught ||
  catchState.party + catchState.pc !== 3 ||
  catchState.pokeballs !== 2 ||
  catchState.track !== 'catch' ||
  !catchState.recentSfx.includes('catchShake') ||
  !catchState.recentSfx.includes('catchSuccess')
) {
  throw new Error(`Pokeball catch flow failed: ${JSON.stringify(catchState)}`);
}

await page.locator('#battle-result-continue').click();
await wait(1200);
const returnMusic = await page.evaluate(() => window.__wordPokemon.audio.getDebugState());
if (returnMusic.track !== 'route') {
  throw new Error('Returning from battle should restore the source map music: ' + JSON.stringify(returnMusic));
}

const toastDuplicates = await page.evaluate(() => {
  const { ui } = window.__wordPokemon;
  ui.showToast('dup-test', 'normal');
  ui.showToast('dup-test', 'normal');
  return [...document.querySelectorAll('.game-toast')].filter((toast) => toast.textContent === 'dup-test').length;
});
if (toastDuplicates !== 1) {
  throw new Error(`Duplicate toasts should collapse into one: ${toastDuplicates}`);
}

const pendingToastState = await page.evaluate(async () => {
  const { state, game } = window.__wordPokemon;
  state.pendingToast = 'pending-toast-once';
  game.scene.stop('WorldScene');
  game.scene.start('WorldScene');
  await new Promise((resolve) => setTimeout(resolve, 520));
  const first = [...document.querySelectorAll('.game-toast')]
    .filter((toast) => toast.textContent === 'pending-toast-once').length;
  const cleared = state.pendingToast === null;
  game.scene.stop('WorldScene');
  game.scene.start('WorldScene');
  await new Promise((resolve) => setTimeout(resolve, 520));
  const second = [...document.querySelectorAll('.game-toast')]
    .filter((toast) => toast.textContent === 'pending-toast-once').length;
  return { first, cleared, second };
});
if (pendingToastState.first !== 1 || !pendingToastState.cleared || pendingToastState.second !== 0) {
  throw new Error(`Pending toast must render once and clear: ${JSON.stringify(pendingToastState)}`);
}

const trainerSetup = await page.evaluate(async () => {
  const { state, save, game } = window.__wordPokemon;
  const { makePokemon } = await import('/src/game/core/game-state.ts');
  const { SPECIES } = await import('/src/game/data/species.ts');
  const lead = state.party[0];
  const partner = makePokemon('pikachu', 8);
  lead.hp = 0;
  partner.hp = partner.maxHp;
  state.party = [lead, partner];
  state.inventory.pokeballs = 2;
  save();
  const scene = game.scene.getScene('WorldScene');
  await scene.startTrainerBattle({
    id: 'smoke-trainer',
    name: '测试训练家',
    sprite: 'youngster',
    x: 0,
    y: 0,
    dialogue: [],
    action: 'trainer',
    trainerTitle: '短裤小子',
    setFlag: 'smokeTrainerDefeated',
    enemyTeam: [
      { speciesId: 'caterpie', level: 4 },
      { speciesId: 'pidgey', level: 5 }
    ]
  });
  return {
    playerIndex: state.activeBattle?.playerIndex,
    partnerName: SPECIES[partner.speciesId].name
  };
});
await wait(1000);
const trainerStart = await page.evaluate(() => {
  const { state, game } = window.__wordPokemon;
  const battle = state.activeBattle;
  return {
    active: game.scene.isActive('BattleScene'),
    mode: battle?.mode ?? null,
    playerIndex: battle?.playerIndex ?? null,
    enemyCount: battle?.enemyTeam.length ?? 0,
    playerCard: document.querySelector('#player-card .battle-name')?.textContent ?? '',
    playerCount: document.querySelector('#player-card .battle-count')?.textContent ?? '',
    enemyCountLabel: document.querySelector('#enemy-card .battle-count')?.textContent ?? '',
    rule: document.querySelector('#battle-rule')?.textContent ?? '',
    catchButtons: document.querySelectorAll('#battle-catch').length,
    runButtons: document.querySelectorAll('#battle-run').length,
    pokeballs: state.inventory.pokeballs,
    musicTrack: window.__wordPokemon.audio.getDebugState().track
  };
});
if (!trainerStart.active || trainerStart.mode !== 'trainer' || trainerStart.musicTrack !== 'battle-trainer') {
  throw new Error(`Trainer battle did not start: ${JSON.stringify(trainerStart)}`);
}
if (trainerStart.playerIndex !== 1 || trainerStart.playerCard !== trainerSetup.partnerName) {
  throw new Error(`Trainer battle must use the player's healthy party member: ${JSON.stringify({ trainerSetup, trainerStart })}`);
}
if (trainerStart.enemyCount !== 2 || trainerStart.enemyCountLabel !== '1/2' || trainerStart.playerCount !== '2/2') {
  throw new Error(`Trainer battle teams were not rendered: ${JSON.stringify(trainerStart)}`);
}
if (!trainerStart.rule.includes('使用你的队伍') || trainerStart.catchButtons !== 0 || trainerStart.runButtons !== 0) {
  throw new Error(`Trainer battle must not expose catch or run: ${JSON.stringify(trainerStart)}`);
}

await page.evaluate(() => {
  window.__wordPokemon.state.activeBattle.enemyTeam[0].hp = 1;
  window.__wordPokemon.save();
});
await page.locator('.move-button').first().click();
await wait(800);
await answerCurrent();
await wait(2800);
const afterEnemyOne = await page.evaluate(() => ({
  enemyIndex: window.__wordPokemon.state.activeBattle?.enemyIndex ?? null,
  enemyCard: document.querySelector('#enemy-card .battle-name')?.textContent ?? '',
  enemyCount: document.querySelector('#enemy-card .battle-count')?.textContent ?? '',
  resultOpen: Boolean(document.querySelector('.battle-result-panel'))
}));
if (afterEnemyOne.enemyIndex !== 1 || afterEnemyOne.enemyCard !== '波波' || afterEnemyOne.enemyCount !== '2/2' || afterEnemyOne.resultOpen) {
  throw new Error(`Trainer's second Pokemon did not enter: ${JSON.stringify(afterEnemyOne)}`);
}

await page.evaluate(() => {
  window.__wordPokemon.state.activeBattle.enemyTeam[1].hp = 1;
  window.__wordPokemon.save();
});
await page.locator('.move-button').first().click();
await wait(800);
await answerCurrent();
await wait(2600);
const trainerWin = await page.evaluate(() => {
  const state = window.__wordPokemon.state;
  return {
    title: document.querySelector('.battle-result-panel h2')?.textContent ?? '',
    flag: Boolean(state.flags.smokeTrainerDefeated),
    activeBattle: state.activeBattle,
    pokeballs: state.inventory.pokeballs
  };
});
if (!trainerWin.title.includes('胜利') || !trainerWin.flag || trainerWin.activeBattle !== null || trainerWin.pokeballs !== 2) {
  throw new Error(`Trainer battle win flow failed: ${JSON.stringify(trainerWin)}`);
}

const partyXpUi = await page.evaluate(() => {
  const { ui, state } = window.__wordPokemon;
  ui.showParty();
  return {
    labels: [...document.querySelectorAll('.party-card .party-xp')].map((element) => element.textContent ?? ''),
    bars: [...document.querySelectorAll('.party-card .mini-xp i')].map((element) => element.getAttribute('style') ?? ''),
    party: state.party.map((pokemon) => ({ xp: pokemon.xp, xpToNext: pokemon.xpToNext }))
  };
});
if (partyXpUi.labels.length === 0 || partyXpUi.labels.some((label) => !label.startsWith('EXP '))) {
  throw new Error(`Party XP labels are missing: ${JSON.stringify(partyXpUi)}`);
}
if (partyXpUi.bars.some((style) => !style.includes('width:'))) {
  throw new Error(`Party XP bars are missing: ${JSON.stringify(partyXpUi)}`);
}
if (partyXpUi.party.some((pokemon) => !Number.isFinite(pokemon.xpToNext) || pokemon.xpToNext <= 0)) {
  throw new Error(`Party XP thresholds are invalid: ${JSON.stringify(partyXpUi.party)}`);
}

for (const character of ['misty', 'may', 'brendan']) {
  await page.reload({ waitUntil: 'domcontentloaded' });
  await wait(1500);
  await startNewPlayer(page, `角色测试-${character}`, character);
  await wait(900);
  const chosen = await page.evaluate(() => window.__wordPokemon?.state);
  if (chosen?.playerCharacter !== character) throw new Error(`Character ${character} was not saved`);
  if ((await page.locator('#hud .hud-map').textContent()) !== '真新镇') {
    throw new Error(`World screen failed for ${character}`);
  }
}

const overlayContext = await browser.newContext();
const overlayPage = await overlayContext.newPage({ viewport: { width: 1280, height: 720 } });
overlayPage.on('console', (message) => {
  if (message.type() === 'error') errors.push(`overlay console: ${message.text()}`);
});
overlayPage.on('pageerror', (error) => errors.push(`overlay pageerror: ${error.message}`));
const overlayWait = (ms) => overlayPage.waitForTimeout(ms);
await overlayPage.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
await overlayWait(1200);
await overlayPage.evaluate(() => localStorage.clear());
await overlayPage.reload({ waitUntil: 'domcontentloaded' });
await overlayWait(1400);
await startNewPlayer(overlayPage, '界面测试玩家', 'red');
await overlayWait(1000);

await overlayPage.click('[data-menu="pokedex"]');
await overlayWait(250);
const pokedexInitial = await overlayPage.evaluate(() => ({
  title: document.querySelector('.comic-modal .modal-title')?.textContent ?? '',
  count: document.querySelectorAll('.pokemon-dex-item').length,
  progress: document.querySelector('[data-pokedex-progress]')?.textContent ?? ''
}));
if (!pokedexInitial.title.includes('宝可梦图鉴') || pokedexInitial.count !== 153 || !pokedexInitial.progress.includes('/153')) {
  throw new Error(`Pokemon Pokedex did not render all 153 species: ${JSON.stringify(pokedexInitial)}`);
}
await overlayPage.locator('[data-pokedex-search]').fill('皮卡丘');
await overlayWait(200);
const pokedexSearch = await overlayPage.evaluate(() => ({
  visible: [...document.querySelectorAll('.pokemon-dex-item')].filter((item) => !item.classList.contains('is-hidden')).length,
  detail: document.querySelector('.pokemon-dex-detail')?.textContent ?? ''
}));
if (pokedexSearch.visible !== 1 || !pokedexSearch.detail.includes('皮卡丘') || !pokedexSearch.detail.includes('常磐森林')) {
  throw new Error(`Pokemon Pokedex search or habitat detail failed: ${JSON.stringify(pokedexSearch)}`);
}
await overlayPage.keyboard.press('Escape');
await overlayWait(200);
if ((await overlayPage.locator('.comic-modal').count()) !== 0) {
  throw new Error('Escape did not close the Pokemon Pokedex modal');
}

await overlayPage.click('[data-menu="settings"]');
await overlayWait(250);
const audioSettingDefaults = await overlayPage.evaluate(() => ({
  musicChecked: document.querySelector('#setting-music-enabled')?.checked ?? false,
  musicVolume: document.querySelector('#setting-music-volume')?.value ?? '',
  musicOutput: document.querySelector('#setting-music-volume-value')?.textContent ?? '',
  musicCreditsText: document.querySelector('#music-credits')?.textContent ?? '',
  musicCreditsLinks: [...document.querySelectorAll('#music-credits a')].map((link) => link.getAttribute('href') ?? ''),
  sfxChecked: document.querySelector('#setting-sfx-enabled')?.checked ?? false,
  sfxVolume: document.querySelector('#setting-sfx-volume')?.value ?? '',
  sfxOutput: document.querySelector('#setting-sfx-volume-value')?.textContent ?? '',
  liveMusicEnabled: window.__wordPokemon.state.settings.musicEnabled,
  liveMusicVolume: window.__wordPokemon.state.settings.musicVolume,
  liveSfxEnabled: window.__wordPokemon.state.settings.sfxEnabled,
  liveSfxVolume: window.__wordPokemon.state.settings.sfxVolume,
  audio: window.__wordPokemon.audio.getDebugState()
}));
if (
  !audioSettingDefaults.musicChecked ||
  audioSettingDefaults.musicVolume !== '35' ||
  audioSettingDefaults.musicOutput !== '35%' ||
  !audioSettingDefaults.musicCreditsText.includes('Kevin MacLeod') ||
  !audioSettingDefaults.musicCreditsText.includes('incompetech.com') ||
  !audioSettingDefaults.musicCreditsText.includes('CC BY 4.0') ||
  !audioSettingDefaults.musicCreditsLinks.includes('https://incompetech.com/music/royalty-free/music.html') ||
  !audioSettingDefaults.musicCreditsLinks.includes('https://creativecommons.org/licenses/by/4.0/') ||
  audioSettingDefaults.liveMusicEnabled !== true ||
  Math.abs(audioSettingDefaults.liveMusicVolume - 0.35) > 0.001 ||
  !audioSettingDefaults.sfxChecked ||
  audioSettingDefaults.sfxVolume !== '55' ||
  audioSettingDefaults.sfxOutput !== '55%' ||
  audioSettingDefaults.liveSfxEnabled !== true ||
  Math.abs(audioSettingDefaults.liveSfxVolume - 0.55) > 0.001 ||
  audioSettingDefaults.audio.sfxEnabled !== true ||
  Math.abs(audioSettingDefaults.audio.sfxVolume - 0.55) > 0.001 ||
  !audioSettingDefaults.audio.recentSfx.includes('uiClick')
) {
  throw new Error(`Audio settings defaults are incorrect: ${JSON.stringify(audioSettingDefaults)}`);
}
await overlayPage.locator('#setting-reduced-effects').check();
await overlayWait(200);
await overlayPage.locator('label[for="setting-music-enabled"]').click();
await overlayPage.evaluate(() => {
  const input = document.querySelector('#setting-music-volume');
  if (!(input instanceof HTMLInputElement)) throw new Error('Music volume input missing');
  input.value = '20';
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
});
await overlayPage.evaluate(() => {
  const input = document.querySelector('#setting-sfx-volume');
  if (!(input instanceof HTMLInputElement)) throw new Error('SFX volume input missing');
  input.value = '45';
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
});
await overlayWait(250);
const reducedSetting = await overlayPage.evaluate(async () => {
  const { getActiveSaveKey } = await import('/src/game/core/save-system.ts');
  const saved = JSON.parse(localStorage.getItem(getActiveSaveKey()) ?? '{}');
  return {
    live: window.__wordPokemon.state.settings.reducedEffects,
    stored: saved.settings?.reducedEffects,
    checked: document.querySelector('#setting-reduced-effects')?.checked ?? false,
    musicLive: window.__wordPokemon.state.settings.musicEnabled,
    musicStored: saved.settings?.musicEnabled,
    volumeLive: window.__wordPokemon.state.settings.musicVolume,
    volumeStored: saved.settings?.musicVolume,
    volumeDisabled: document.querySelector('#setting-music-volume')?.disabled ?? false,
    volumeOutput: document.querySelector('#setting-music-volume-value')?.textContent ?? '',
    sfxLive: window.__wordPokemon.state.settings.sfxEnabled,
    sfxStored: saved.settings?.sfxEnabled,
    sfxVolumeLive: window.__wordPokemon.state.settings.sfxVolume,
    sfxVolumeStored: saved.settings?.sfxVolume,
    sfxVolumeDisabled: document.querySelector('#setting-sfx-volume')?.disabled ?? false,
    sfxVolumeOutput: document.querySelector('#setting-sfx-volume-value')?.textContent ?? '',
    audio: window.__wordPokemon.audio.getDebugState()
  };
});
if (reducedSetting.live !== true || reducedSetting.stored !== true || !reducedSetting.checked) {
  throw new Error(`Reduced-effects setting was not saved: ${JSON.stringify(reducedSetting)}`);
}
if (
  reducedSetting.musicLive !== false ||
  reducedSetting.musicStored !== false ||
  Math.abs(reducedSetting.volumeLive - 0.2) > 0.001 ||
  Math.abs(reducedSetting.volumeStored - 0.2) > 0.001 ||
  !reducedSetting.volumeDisabled ||
  reducedSetting.volumeOutput !== '20%' ||
  reducedSetting.audio.enabled !== false ||
  reducedSetting.audio.playing !== false ||
  reducedSetting.sfxLive !== true ||
  reducedSetting.sfxStored !== true ||
  Math.abs(reducedSetting.sfxVolumeLive - 0.45) > 0.001 ||
  Math.abs(reducedSetting.sfxVolumeStored - 0.45) > 0.001 ||
  reducedSetting.sfxVolumeDisabled ||
  reducedSetting.sfxVolumeOutput !== '45%' ||
  reducedSetting.audio.sfxEnabled !== true ||
  Math.abs(reducedSetting.audio.sfxVolume - 0.45) > 0.001 ||
  !reducedSetting.audio.recentSfx.includes('uiClick')
) {
  throw new Error(`Music and SFX settings were not independently applied or saved: ${JSON.stringify(reducedSetting)}`);
}
await overlayPage.locator('label[for="setting-music-enabled"]').click();
await overlayWait(900);
const musicRestored = await overlayPage.evaluate(() => ({
  live: window.__wordPokemon.state.settings.musicEnabled,
  audio: window.__wordPokemon.audio.getDebugState()
}));
if (musicRestored.live !== true || musicRestored.audio.enabled !== true || !musicRestored.audio.playing) {
  throw new Error(`Music toggle did not resume playback: ${JSON.stringify(musicRestored)}`);
}
await overlayPage.locator('label[for="setting-music-enabled"]').click();
await overlayWait(200);
const musicMutedAgain = await overlayPage.evaluate(() => ({
  live: window.__wordPokemon.state.settings.musicEnabled,
  audio: window.__wordPokemon.audio.getDebugState()
}));
if (musicMutedAgain.live !== false || musicMutedAgain.audio.enabled !== false || musicMutedAgain.audio.playing !== false) {
  throw new Error(`Music toggle did not pause playback: ${JSON.stringify(musicMutedAgain)}`);
}
await overlayPage.locator('label[for="setting-sfx-enabled"]').click();
await overlayWait(150);
const sfxMuted = await overlayPage.evaluate(() => ({
  live: window.__wordPokemon.state.settings.sfxEnabled,
  volumeDisabled: document.querySelector('#setting-sfx-volume')?.disabled ?? false,
  audio: window.__wordPokemon.audio.getDebugState()
}));
if (sfxMuted.live !== false || !sfxMuted.volumeDisabled || sfxMuted.audio.sfxEnabled !== false) {
  throw new Error(`SFX toggle did not mute effects independently: ${JSON.stringify(sfxMuted)}`);
}
await overlayPage.locator('label[for="setting-sfx-enabled"]').click();
await overlayWait(180);
const sfxRestored = await overlayPage.evaluate(() => ({
  live: window.__wordPokemon.state.settings.sfxEnabled,
  volume: window.__wordPokemon.state.settings.sfxVolume,
  audio: window.__wordPokemon.audio.getDebugState()
}));
if (
  sfxRestored.live !== true ||
  Math.abs(sfxRestored.volume - 0.45) > 0.001 ||
  sfxRestored.audio.sfxEnabled !== true ||
  Math.abs(sfxRestored.audio.sfxVolume - 0.45) > 0.001 ||
  !sfxRestored.audio.recentSfx.includes('confirm')
) {
  throw new Error(`SFX toggle did not restore effects: ${JSON.stringify(sfxRestored)}`);
}
await overlayPage.keyboard.press('Escape');
await overlayWait(250);
if ((await overlayPage.locator('.comic-modal').count()) !== 0) {
  throw new Error('Escape did not close the settings modal');
}

await overlayPage.evaluate(() => {
  window.__overlayDialogue = window.__wordPokemon.ui.showDialogue(['测试：对话层保持最上', '测试：菜单不应覆盖']);
});
await overlayWait(250);
await overlayPage.keyboard.press('m');
await overlayPage.locator('[data-menu="map"]').click({ force: true });
await overlayWait(300);
const layeredDialogue = await overlayPage.evaluate(() => ({
  dialogue: Boolean(document.querySelector('#dialogue-layer:not(.hidden)')),
  modal: Boolean(document.querySelector('.comic-modal'))
}));
if (!layeredDialogue.dialogue || layeredDialogue.modal) {
  throw new Error(`Dialogue overlay was covered by a menu: ${JSON.stringify(layeredDialogue)}`);
}
await overlayPage.evaluate(() => window.__wordPokemon.ui.closeDialogue());
await overlayWait(200);

await overlayPage.evaluate(async () => {
  const engine = await import('/src/game/core/quiz-engine.ts');
  window.__overlayQuestion = window.__wordPokemon.ui.askQuestion(engine.makeQuestion(['g3a-m3-naughty'], 'context'));
});
await overlayPage.waitForSelector('#question-input');
const pronunciationUi = await overlayPage.evaluate(() => ({
  speakText: window.__wordPokemon.ui.lastQuestion?.speakText ?? '',
  word: window.__wordPokemon.ui.lastQuestion?.word?.word ?? '',
  speakerIcon: Boolean(document.querySelector('#question-speaker svg.ui-icon')),
  submitIcon: Boolean(document.querySelector('#question-submit svg.ui-icon')),
  submitText: document.querySelector('#question-submit')?.textContent?.trim() ?? ''
}));
if (
  !pronunciationUi.speakText ||
  pronunciationUi.speakText !== pronunciationUi.word ||
  !pronunciationUi.speakerIcon ||
  !pronunciationUi.submitIcon ||
  pronunciationUi.submitText
) {
  throw new Error(`Question pronunciation and icon controls are incomplete: ${JSON.stringify(pronunciationUi)}`);
}
const localSpeech = await overlayPage.evaluate(async () => {
  const vocab = await import('/src/game/data/vocabulary.ts');
  const pronunciations = await import('/src/game/data/pronunciations.ts');
  const entries = Object.entries(pronunciations.PRONUNCIATION_FILES);
  const missing = vocab.WORDS.filter((word) => !pronunciations.PRONUNCIATION_FILES[word.id]).map((word) => word.id);
  const invalid = entries.filter(([, file]) => !/^audio\/words\/[a-z0-9-]+\.(?:mp3|wav)$/.test(file));
  const expectedId = window.__wordPokemon.ui.lastQuestion?.word?.id ?? '';
  const expectedFile = pronunciations.PRONUNCIATION_FILES[expectedId] ?? '';
  const originalAudio = window.Audio;
  const plays = [];
  const instances = [];
  class FakeAudio {
    constructor() {
      this.src = '';
      this.preload = '';
      this.onplaying = null;
      this.onended = null;
      this.onerror = null;
      instances.push(this);
    }
    play() {
      plays.push(this.src);
      window.setTimeout(() => this.onplaying?.(), 0);
      return Promise.resolve();
    }
    pause() {}
    removeAttribute(name) {
      if (name === 'src') this.src = '';
    }
    load() {}
  }
  Object.defineProperty(window, 'Audio', { configurable: true, value: FakeAudio });
  try {
    document.querySelector('#question-speaker')?.click();
    await new Promise((resolve) => window.setTimeout(resolve, 80));
  } finally {
    instances.at(-1)?.onended?.();
    await new Promise((resolve) => window.setTimeout(resolve, 0));
    Object.defineProperty(window, 'Audio', { configurable: true, value: originalAudio });
  }
  const sampleIds = [expectedId, 'use', 'g6b-m10-physics'];
  const sampleAudio = await Promise.all(sampleIds.map(async (id) => {
    const file = pronunciations.PRONUNCIATION_FILES[id];
    const response = await fetch(new URL(file, document.baseURI));
    const buffer = await response.arrayBuffer();
    return {
      id,
      status: response.status,
      contentType: response.headers.get('content-type') ?? '',
      bytes: buffer.byteLength
    };
  }));
  return {
    count: entries.length,
    missing,
    invalid,
    expectedFile,
    plays,
    sameOrigin: plays.every((src) => new URL(src, document.location.href).origin === document.location.origin),
    sampleAudio
  };
});
if (
  localSpeech.count !== 677 ||
  localSpeech.missing.length > 0 ||
  localSpeech.invalid.length > 0 ||
  !localSpeech.expectedFile
) {
  throw new Error(`Local pronunciation manifest is incomplete: ${JSON.stringify(localSpeech)}`);
}
if (
  localSpeech.plays.length !== 1 ||
  !localSpeech.plays[0].endsWith(localSpeech.expectedFile) ||
  !localSpeech.sameOrigin
) {
  throw new Error(`Question pronunciation must play bundled local audio: ${JSON.stringify(localSpeech)}`);
}
if (localSpeech.sampleAudio.some((sample) => sample.status !== 200 || !sample.contentType.startsWith('audio/') || sample.bytes < 1000)) {
  throw new Error(`Bundled pronunciation audio must be served as valid audio: ${JSON.stringify(localSpeech.sampleAudio)}`);
}
await overlayPage.keyboard.press('b');
await overlayWait(250);
const layeredQuestion = await overlayPage.evaluate(() => ({
  question: Boolean(document.querySelector('#question-layer:not(.hidden)')),
  modal: Boolean(document.querySelector('.comic-modal'))
}));
if (!layeredQuestion.question || layeredQuestion.modal) {
  throw new Error(`Question overlay was covered by a menu: ${JSON.stringify(layeredQuestion)}`);
}
const overlayQuestion = await overlayPage.evaluate(() => window.__wordPokemon.ui.lastQuestion);
await overlayPage.locator('#question-input').fill(`${overlayQuestion.answer}x`);
await overlayPage.locator('#question-input').press('Enter');
await overlayPage.waitForSelector('.question-feedback.show', { timeout: 5000 });
await overlayPage.locator('#question-continue').click();
await overlayWait(250);
const wrongAnswerSfx = await overlayPage.evaluate(() => window.__wordPokemon.audio.getDebugState());
if (!wrongAnswerSfx.recentSfx.includes('wrong')) {
  throw new Error(`Wrong answers should play a distinct sound effect: ${JSON.stringify(wrongAnswerSfx)}`);
}

await overlayPage.reload({ waitUntil: 'domcontentloaded' });
await overlayPage.waitForFunction(
  () => window.__wordPokemon?.audio.getDebugState().track === 'title',
  null,
  { timeout: 6000 }
);
const persistedSetting = await overlayPage.evaluate(() => ({
  reducedEffects: window.__wordPokemon.state.settings.reducedEffects,
  musicEnabled: window.__wordPokemon.state.settings.musicEnabled,
  musicVolume: window.__wordPokemon.state.settings.musicVolume,
  sfxEnabled: window.__wordPokemon.state.settings.sfxEnabled,
  sfxVolume: window.__wordPokemon.state.settings.sfxVolume,
  audio: window.__wordPokemon.audio.getDebugState()
}));
if (
  persistedSetting.reducedEffects !== true ||
  persistedSetting.musicEnabled !== false ||
  Math.abs(persistedSetting.musicVolume - 0.2) > 0.001 ||
  persistedSetting.sfxEnabled !== true ||
  Math.abs(persistedSetting.sfxVolume - 0.45) > 0.001 ||
  persistedSetting.audio.enabled !== false ||
  persistedSetting.audio.sfxEnabled !== true ||
  Math.abs(persistedSetting.audio.sfxVolume - 0.45) > 0.001 ||
  persistedSetting.audio.track !== 'title'
) {
  throw new Error(`Audio settings did not survive reload: ${JSON.stringify(persistedSetting)}`);
}
await overlayContext.close();

const saveContext = await browser.newContext();
const savePage = await saveContext.newPage();
await savePage.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
await wait(1200);

await savePage.evaluate(async () => {
  const { SAVE_KEY } = await import('/src/game/core/save-system.ts');
  localStorage.clear();
  localStorage.setItem(SAVE_KEY, JSON.stringify({
    version: 2,
    started: true,
    playerName: '迁移训练家',
    playerCharacter: 'red',
    starterId: 'bulbasaur',
    currentMap: 'route1',
    playerX: 12,
    playerY: 13,
    facing: 'down',
    party: [{
      uid: 'legacy-starter',
      speciesId: 'bulbasaur',
      level: 8,
      hp: 30,
      maxHp: 30,
      moves: []
    }],
    pc: [],
    inventory: { pokeballs: 3, potions: 2 },
    coins: 45,
    badges: [],
    seenSpecies: ['bulbasaur'],
    caughtSpecies: ['bulbasaur'],
    wordProgress: { use: { seen: 1, correct: 1, wrong: 0, mastery: 1, lastSeen: 1 } },
    flags: { hasStarter: true },
    totalSteps: 7,
    trailProgress: 0,
    lastCenter: { map: 'centerViridian', x: 13, y: 13 },
    activeBattle: null,
    pendingToast: null,
    savedAt: 1
  }));
});
await savePage.reload({ waitUntil: 'domcontentloaded' });
await wait(1400);
const migration = await savePage.evaluate(async () => {
  const state = window.__wordPokemon.state;
  const { listPlayers, saveLoadInfo } = await import('/src/game/core/game-state.ts');
  const legacyRaw = localStorage.getItem('word-pokemon-save-v1');
  return {
    version: state.version,
    playerName: state.playerName,
    xp: state.party[0]?.xp,
    xpToNext: state.party[0]?.xpToNext,
    settings: state.settings,
    visitedMaps: state.visitedMaps,
    currentMap: state.currentMap,
    lastCenter: state.lastCenter,
    selectedTextbookIds: state.selectedTextbookIds,
    mainTextbookId: state.mainTextbookId,
    source: saveLoadInfo.source,
    reason: saveLoadInfo.reason,
    players: listPlayers().map((player) => ({
      name: player.name,
      currentMap: player.currentMap,
      partyCount: player.partyCount,
      learnedCount: player.learnedCount
    })),
    legacyPreserved: Boolean(legacyRaw) && JSON.parse(legacyRaw ?? '{}').playerName === '迁移训练家'
  };
});
if (migration.version !== 4 || migration.playerName !== '迁移训练家' || migration.source !== 'primary') {
  throw new Error(`v2 save did not migrate on the primary slot: ${JSON.stringify(migration)}`);
}
if (
  JSON.stringify(migration.selectedTextbookIds) !== JSON.stringify(['legacy-waiyanshe']) ||
  migration.mainTextbookId !== 'legacy-waiyanshe'
) {
  throw new Error(`Migrated save must default to the legacy textbook: ${JSON.stringify(migration)}`);
}
if (migration.xp !== 0 || !Number.isFinite(migration.xpToNext) || migration.xpToNext <= 0) {
  throw new Error(`Migrated Pokemon is missing XP defaults: ${JSON.stringify(migration)}`);
}
if (
  !migration.settings ||
  migration.settings.reducedEffects !== false ||
  migration.settings.musicEnabled !== true ||
  Math.abs(migration.settings.musicVolume - 0.35) > 0.001 ||
  migration.settings.sfxEnabled !== true ||
  Math.abs(migration.settings.sfxVolume - 0.55) > 0.001
) {
  throw new Error(`Migrated save is missing settings defaults: ${JSON.stringify(migration)}`);
}
if (
  !Array.isArray(migration.visitedMaps) ||
  migration.currentMap !== 'route1' ||
  !migration.visitedMaps.includes('route1') ||
  migration.visitedMaps.includes('centerViridian') ||
  migration.visitedMaps.includes('viridian') ||
  migration.lastCenter?.map !== 'centerViridian'
) {
  throw new Error(`Old save must seed visitedMaps from currentMap without unlocking lastCenter: ${JSON.stringify(migration)}`);
}
if (
  migration.players.length !== 1 ||
  migration.players[0].name !== '迁移训练家' ||
  migration.players[0].currentMap !== 'route1' ||
  migration.players[0].partyCount !== 1 ||
  migration.players[0].learnedCount !== 1 ||
  !migration.legacyPreserved
) {
  throw new Error(`Legacy save must migrate into a selectable player without overwriting the old key: ${JSON.stringify(migration)}`);
}

await saveContext.close();

const recoveryContext = await browser.newContext();
await recoveryContext.addInitScript(({ primary, backup }) => {
  localStorage.clear();
  localStorage.setItem('word-pokemon-save-v1', primary);
  localStorage.setItem('word-pokemon-save-v1-backup', backup);
}, {
  primary: '{broken-json',
  backup: JSON.stringify({
    version: 3,
    started: true,
    playerName: '备份训练家',
    playerCharacter: 'red',
    currentMap: 'pallet',
    playerX: 13,
    playerY: 12,
    party: [],
    pc: [],
    inventory: { pokeballs: 1, potions: 1 },
    flags: {},
    settings: { reducedEffects: false }
  })
});
const savePageRecovered = await recoveryContext.newPage();
await savePageRecovered.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
await wait(1400);
const backupRecovery = await savePageRecovered.evaluate(async () => {
  const { saveLoadInfo, hasSave } = await import('/src/game/core/game-state.ts');
  return {
    version: window.__wordPokemon.state.version,
    playerName: window.__wordPokemon.state.playerName,
    settings: window.__wordPokemon.state.settings,
    selectedTextbookIds: window.__wordPokemon.state.selectedTextbookIds,
    mainTextbookId: window.__wordPokemon.state.mainTextbookId,
    source: saveLoadInfo.source,
    recovered: saveLoadInfo.recovered,
    hasSave: hasSave()
  };
});
if (
  backupRecovery.version !== 4 ||
  backupRecovery.playerName !== '备份训练家' ||
  backupRecovery.source !== 'backup' ||
  !backupRecovery.recovered ||
  !backupRecovery.hasSave ||
  JSON.stringify(backupRecovery.selectedTextbookIds) !== JSON.stringify(['legacy-waiyanshe']) ||
  backupRecovery.mainTextbookId !== 'legacy-waiyanshe' ||
  backupRecovery.settings.sfxEnabled !== true ||
  Math.abs(backupRecovery.settings.sfxVolume - 0.55) > 0.001
) {
  throw new Error(`Corrupt primary save did not recover from backup: ${JSON.stringify(backupRecovery)}`);
}
await recoveryContext.close();

const challengeContext = await browser.newContext({ viewport: { width: 1280, height: 720 } });
await challengeContext.addInitScript((save) => {
  localStorage.clear();
  localStorage.setItem('word-pokemon-save-v1', JSON.stringify(save));
}, {
  version: 4,
  started: true,
  playerName: '挑战测试',
  playerCharacter: 'red',
  starterId: 'bulbasaur',
  currentMap: 'route1',
  playerX: 14,
  playerY: 9,
  facing: 'up',
  party: [{
    uid: 'challenge-starter',
    speciesId: 'bulbasaur',
    level: 8,
    hp: 30,
    maxHp: 30,
    moves: [],
    xp: 0,
    xpToNext: 30
  }],
  pc: [],
  inventory: { pokeballs: 2, potions: 2 },
  coins: 200,
  badges: [],
  seenSpecies: ['bulbasaur'],
  caughtSpecies: ['bulbasaur'],
  wordProgress: {},
  flags: { hasStarter: true },
  settings: { reducedEffects: true },
  totalSteps: 0,
  trailProgress: 0,
  lastCenter: { map: 'centerViridian', x: 13, y: 13 },
  activeBattle: null,
  pendingToast: null,
  savedAt: 1
});
const challengePage = await challengeContext.newPage();
challengePage.on('pageerror', (error) => errors.push(`challenge pageerror: ${error.message}`));
await challengePage.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
await continuePlayer(challengePage);
await challengePage.waitForFunction(
  () => {
    const text = document.querySelector('.dialogue-text')?.textContent ?? '';
    return text.includes('主动') || window.__wordPokemon.game.scene.isActive('BattleScene');
  },
  null,
  { timeout: 10000 }
);
const proactiveChallenge = await challengePage.evaluate(() => ({
  dialogue: Boolean(document.querySelector('#dialogue-layer:not(.hidden)')),
  dialogueText: document.querySelector('.dialogue-text')?.textContent ?? '',
  battle: window.__wordPokemon.game.scene.isActive('BattleScene')
}));
if (!proactiveChallenge.dialogue || proactiveChallenge.battle || !proactiveChallenge.dialogueText.includes('主动')) {
  throw new Error(`Trainer should challenge proactively before battle: ${JSON.stringify(proactiveChallenge)}`);
}
for (let i = 0; i < 12; i += 1) {
  if (!(await challengePage.locator('#dialogue-layer:not(.hidden)').count())) break;
  await challengePage.locator('.dialogue-box').click();
  await wait(220);
}
await challengePage.waitForFunction(() => window.__wordPokemon.game.scene.isActive('BattleScene'), null, { timeout: 6000 });
const unavoidableBattle = await challengePage.evaluate(() => {
  const { state } = window.__wordPokemon;
  return {
    mode: state.activeBattle?.mode ?? null,
    trainerName: state.activeBattle?.trainerName ?? '',
    catchButtons: document.querySelectorAll('#battle-catch').length,
    runButtons: document.querySelectorAll('#battle-run').length,
    bagIcon: Boolean(document.querySelector('#battle-bag svg.ui-icon')),
    bagText: document.querySelector('#battle-bag')?.textContent?.trim() ?? ''
  };
});
if (
  unavoidableBattle.mode !== 'trainer' ||
  unavoidableBattle.trainerName !== '小茂' ||
  unavoidableBattle.catchButtons !== 0 ||
  unavoidableBattle.runButtons !== 0 ||
  !unavoidableBattle.bagIcon ||
  !/^\d+$/.test(unavoidableBattle.bagText)
) {
  throw new Error(`Proactive trainer battle must be unavoidable and icon-driven: ${JSON.stringify(unavoidableBattle)}`);
}
await challengeContext.close();

const mapTravelContext = await browser.newContext({ viewport: { width: 1280, height: 720 } });
await mapTravelContext.addInitScript((save) => {
  localStorage.clear();
  localStorage.setItem('word-pokemon-save-v1', JSON.stringify(save));
}, {
  version: 4,
  started: true,
  playerName: '地图测试',
  playerCharacter: 'red',
  starterId: 'bulbasaur',
  currentMap: 'pallet',
  visitedMaps: ['pallet', 'viridian', 'centerViridian'],
  playerX: 13,
  playerY: 12,
  facing: 'down',
  party: [{
    uid: 'map-starter',
    speciesId: 'bulbasaur',
    level: 8,
    hp: 30,
    maxHp: 30,
    moves: [],
    xp: 0,
    xpToNext: 30
  }],
  pc: [],
  inventory: { pokeballs: 3, potions: 2 },
  coins: 200,
  badges: [],
  seenSpecies: ['bulbasaur'],
  caughtSpecies: ['bulbasaur'],
  wordProgress: {},
  flags: { hasStarter: true },
  settings: { reducedEffects: true },
  totalSteps: 0,
  trailProgress: 0,
  lastCenter: { map: 'centerViridian', x: 13, y: 13 },
  activeBattle: null,
  pendingToast: null,
  savedAt: 1
});
const mapTravelPage = await mapTravelContext.newPage();
mapTravelPage.on('pageerror', (error) => errors.push(`map travel pageerror: ${error.message}`));
await mapTravelPage.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
await continuePlayer(mapTravelPage);
await mapTravelPage.waitForFunction(
  () => window.__wordPokemon?.game.scene.isActive('WorldScene') && Boolean(document.querySelector('[data-menu="map"]')),
  null,
  { timeout: 7000 }
);
await mapTravelPage.locator('[data-menu="map"]').click();
await mapTravelPage.waitForSelector('.map-current', { timeout: 4000 });
const initialMapUi = await mapTravelPage.evaluate(() => {
  const travelButton = (id) => document.querySelector(`[data-travel-map="${id}"]`);
  const travelCard = (id) => document.querySelector(`[data-travel-card="${id}"]`);
  return {
    currentText: document.querySelector('.map-current')?.textContent ?? '',
    currentDisabled: travelButton('pallet')?.disabled ?? null,
    viridianDisabled: travelButton('viridian')?.disabled ?? null,
    centerViridianDisabled: travelButton('centerViridian')?.disabled ?? null,
    pewterDisabled: travelButton('pewter')?.disabled ?? null,
    lockedCardText: travelCard('pewter')?.textContent ?? '',
    cardCount: document.querySelectorAll('.map-travel-card').length
  };
});
if (
  initialMapUi.cardCount !== 20 ||
  !initialMapUi.currentText.includes('真新镇') ||
  initialMapUi.currentDisabled !== true ||
  initialMapUi.viridianDisabled !== false ||
  initialMapUi.centerViridianDisabled !== false ||
  initialMapUi.pewterDisabled !== true ||
  !initialMapUi.lockedCardText.includes('尚未到访/抵达后解锁')
) {
  throw new Error(`World map travel cards are not gated correctly: ${JSON.stringify(initialMapUi)}`);
}
await mapTravelPage.evaluate(() => {
  document.querySelector('[data-travel-map="pewter"]')?.click();
  window.__wordPokemon.game.scene.getScene('WorldScene').travelTo('pewter');
});
await mapTravelPage.waitForTimeout(350);
const lockedTravelAttempt = await mapTravelPage.evaluate(() => ({
  currentMap: window.__wordPokemon.state.currentMap,
  visitedMaps: [...window.__wordPokemon.state.visitedMaps],
  modalOpen: Boolean(document.querySelector('.comic-modal'))
}));
if (
  lockedTravelAttempt.currentMap !== 'pallet' ||
  lockedTravelAttempt.visitedMaps.includes('pewter') ||
  !lockedTravelAttempt.modalOpen
) {
  throw new Error(`Unvisited map travel must stay locked: ${JSON.stringify(lockedTravelAttempt)}`);
}
await mapTravelPage.locator('[data-travel-map="viridian"]').click();
await mapTravelPage.waitForFunction(
  () => {
    const state = window.__wordPokemon?.state;
    const hud = document.querySelector('.hud-map')?.textContent ?? '';
    return state?.currentMap === 'viridian' &&
      window.__wordPokemon.game.scene.isActive('WorldScene') &&
      hud.includes('常磐市');
  },
  null,
  { timeout: 7000 }
);
const visitedTownTravel = await mapTravelPage.evaluate(async () => {
  const { getActiveSaveKey } = await import('/src/game/core/save-system.ts');
  const save = JSON.parse(localStorage.getItem(getActiveSaveKey()) ?? '{}');
  const { state, audio } = window.__wordPokemon;
  return {
    currentMap: state.currentMap,
    playerX: state.playerX,
    playerY: state.playerY,
    hudMap: document.querySelector('.hud-map')?.textContent ?? '',
    savedMap: save.currentMap,
    savedVisited: save.visitedMaps,
    track: audio.getDebugState().track,
    modalOpen: Boolean(document.querySelector('.comic-modal'))
  };
});
if (
  visitedTownTravel.currentMap !== 'viridian' ||
  visitedTownTravel.playerX !== 13 ||
  visitedTownTravel.playerY !== 10 ||
  !visitedTownTravel.hudMap.includes('常磐市') ||
  visitedTownTravel.savedMap !== 'viridian' ||
  !visitedTownTravel.savedVisited?.includes('viridian') ||
  !visitedTownTravel.savedVisited?.includes('centerViridian') ||
  visitedTownTravel.track !== 'town' ||
  visitedTownTravel.modalOpen
) {
  throw new Error(`Travel to a visited town did not persist with town music: ${JSON.stringify(visitedTownTravel)}`);
}
await mapTravelPage.locator('[data-menu="map"]').click();
await mapTravelPage.waitForSelector('[data-travel-map="centerViridian"]', { timeout: 4000 });
await mapTravelPage.locator('[data-travel-map="centerViridian"]').click();
await mapTravelPage.waitForFunction(
  () => {
    const state = window.__wordPokemon?.state;
    const hud = document.querySelector('.hud-map')?.textContent ?? '';
    return state?.currentMap === 'centerViridian' &&
      window.__wordPokemon.game.scene.isActive('WorldScene') &&
      hud.includes('常磐宝可梦中心');
  },
  null,
  { timeout: 7000 }
);
const visitedCenterTravel = await mapTravelPage.evaluate(async () => {
  const { getActiveSaveKey } = await import('/src/game/core/save-system.ts');
  const save = JSON.parse(localStorage.getItem(getActiveSaveKey()) ?? '{}');
  const { state, audio } = window.__wordPokemon;
  return {
    currentMap: state.currentMap,
    playerX: state.playerX,
    playerY: state.playerY,
    lastCenterMap: state.lastCenter?.map,
    savedMap: save.currentMap,
    savedVisited: save.visitedMaps,
    savedLastCenterMap: save.lastCenter?.map,
    track: audio.getDebugState().track,
    modalOpen: Boolean(document.querySelector('.comic-modal'))
  };
});
if (
  visitedCenterTravel.currentMap !== 'centerViridian' ||
  visitedCenterTravel.playerX !== 13 ||
  visitedCenterTravel.playerY !== 13 ||
  visitedCenterTravel.lastCenterMap !== 'centerViridian' ||
  visitedCenterTravel.savedMap !== 'centerViridian' ||
  visitedCenterTravel.savedLastCenterMap !== 'centerViridian' ||
  !visitedCenterTravel.savedVisited?.includes('centerViridian') ||
  !visitedCenterTravel.savedVisited?.includes('viridian') ||
  visitedCenterTravel.track !== 'indoor' ||
  visitedCenterTravel.modalOpen
) {
  throw new Error(`Travel to a visited Pokemon Center did not persist with indoor music: ${JSON.stringify(visitedCenterTravel)}`);
}
await mapTravelContext.close();

const worldTravelContext = await browser.newContext({ viewport: { width: 1280, height: 720 } });
await worldTravelContext.addInitScript((save) => {
  if (sessionStorage.getItem('__smoke_seeded')) return;
  localStorage.clear();
  localStorage.setItem('word-pokemon-save-v1', JSON.stringify(save));
  sessionStorage.setItem('__smoke_seeded', '1');
}, {
  version: 4,
  started: true,
  playerName: '星界测试',
  playerCharacter: 'red',
  starterId: 'bulbasaur',
  currentMap: 'pallet',
  visitedMaps: ['pallet'],
  playerX: 15,
  playerY: 12,
  facing: 'right',
  party: [{
    uid: 'world-starter',
    speciesId: 'bulbasaur',
    level: 8,
    hp: 30,
    maxHp: 30,
    moves: [],
    xp: 0,
    xpToNext: 30
  }],
  pc: [],
  inventory: { pokeballs: 3, potions: 2 },
  coins: 200,
  badges: [],
  seenSpecies: ['bulbasaur'],
  caughtSpecies: ['bulbasaur'],
  wordProgress: {},
  flags: { hasStarter: true },
  settings: { reducedEffects: true },
  totalSteps: 0,
  trailProgress: 0,
  lastCenter: { map: 'centerPallet', x: 13, y: 13 },
  activeBattle: null,
  pendingToast: null,
  savedAt: 1
});
const worldTravelPage = await worldTravelContext.newPage();
worldTravelPage.on('pageerror', (error) => errors.push(`world travel pageerror: ${error.message}`));
await worldTravelPage.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
await continuePlayer(worldTravelPage);
await worldTravelPage.waitForFunction(
  () => window.__wordPokemon?.game.scene.isActive('WorldScene') && Boolean(document.querySelector('[data-menu="map"]')),
  null,
  { timeout: 7000 }
);
await worldTravelPage.locator('[data-menu="map"]').click();
await worldTravelPage.waitForSelector('.world-travel-card', { timeout: 4000 });
const lockedWorldUi = await worldTravelPage.evaluate(() => {
  const cards = [...document.querySelectorAll('.world-travel-card')];
  return {
    worldCardCount: cards.length,
    quickCardCount: document.querySelectorAll('.map-travel-card').length,
    lockedCardCount: cards.filter((card) => card.classList.contains('locked')).length,
    disabledButtons: cards.filter((card) => card.querySelector('[data-world-travel]')?.disabled).length,
    plannedCopy: cards
      .filter((card) => card.classList.contains('planned'))
      .every((card) => (card.textContent ?? '').includes('入口可探索，完整主线剧情待制作')),
    note: document.querySelector('.world-travel-note')?.textContent ?? ''
  };
});
if (
  lockedWorldUi.worldCardCount !== 8 ||
  lockedWorldUi.quickCardCount !== 20 ||
  lockedWorldUi.lockedCardCount !== 8 ||
  lockedWorldUi.disabledButtons !== 8 ||
  !lockedWorldUi.plannedCopy ||
  !lockedWorldUi.note.includes('世界传送尚未解锁')
) {
  throw new Error(`World teleport cards must be locked before activation: ${JSON.stringify(lockedWorldUi)}`);
}
await worldTravelPage.evaluate(async () => {
  const { getActiveSaveKey } = await import('/src/game/core/save-system.ts');
  const save = JSON.parse(localStorage.getItem(getActiveSaveKey()) ?? '{}');
  window.__worldTravelBefore = {
    savedFlags: JSON.stringify(save.flags ?? {})
  };
  window.__wordPokemon.game.scene.getScene('WorldScene').travelToWorld('world-cerulean');
});
await worldTravelPage.waitForTimeout(350);
const lockedWorldAttempt = await worldTravelPage.evaluate(async () => {
  const { getActiveSaveKey } = await import('/src/game/core/save-system.ts');
  const save = JSON.parse(localStorage.getItem(getActiveSaveKey()) ?? '{}');
  const { state } = window.__wordPokemon;
  return {
    before: window.__worldTravelBefore,
    currentMap: state.currentMap,
    visitedMaps: [...state.visitedMaps],
    unlocked: Boolean(state.flags.worldTeleportUnlocked),
    savedMap: save.currentMap,
    savedVisited: save.visitedMaps,
    savedFlags: JSON.stringify(save.flags ?? {}),
    modalOpen: Boolean(document.querySelector('.comic-modal'))
  };
});
if (
  lockedWorldAttempt.currentMap !== 'pallet' ||
  lockedWorldAttempt.visitedMaps.includes('world-cerulean') ||
  lockedWorldAttempt.unlocked ||
  lockedWorldAttempt.savedMap !== 'pallet' ||
  lockedWorldAttempt.savedVisited.includes('world-cerulean') ||
  lockedWorldAttempt.savedFlags !== lockedWorldAttempt.before.savedFlags ||
  !lockedWorldAttempt.modalOpen
) {
  throw new Error(`Locked world teleport must not change state or save: ${JSON.stringify(lockedWorldAttempt)}`);
}
await worldTravelPage.locator('.modal-close').click();
await worldTravelPage.waitForFunction(() => !document.querySelector('.comic-modal'), null, { timeout: 3000 });
await worldTravelPage.locator('#interact-button').click();
await worldTravelPage.waitForFunction(
  () => window.__wordPokemon?.state.flags.worldTeleportUnlocked === true,
  null,
  { timeout: 4000 }
);
const activatedWaygate = await worldTravelPage.evaluate(async () => {
  const { getActiveSaveKey } = await import('/src/game/core/save-system.ts');
  const save = JSON.parse(localStorage.getItem(getActiveSaveKey()) ?? '{}');
  return {
    unlocked: window.__wordPokemon.state.flags.worldTeleportUnlocked === true,
    savedUnlocked: save.flags?.worldTeleportUnlocked === true,
    toast: document.querySelector('#toast-layer')?.textContent ?? ''
  };
});
if (
  !activatedWaygate.unlocked ||
  !activatedWaygate.savedUnlocked ||
  !activatedWaygate.toast.includes('星界装置已启动')
) {
  throw new Error(`Interacting with the waygate must unlock world teleport: ${JSON.stringify(activatedWaygate)}`);
}
await worldTravelPage.locator('[data-menu="map"]').click();
await worldTravelPage.waitForSelector('[data-world-travel="world-cerulean"]', { timeout: 4000 });
const unlockedWorldUi = await worldTravelPage.evaluate(() => {
  const button = (id) => document.querySelector(`[data-world-travel="${id}"]`);
  return {
    worldCardCount: document.querySelectorAll('.world-travel-card').length,
    quickCardCount: document.querySelectorAll('.map-travel-card').length,
    lockedCardCount: document.querySelectorAll('.world-travel-card.locked').length,
    pewterDisabled: button('world-pewter')?.disabled ?? null,
    ceruleanDisabled: button('world-cerulean')?.disabled ?? null,
    plannedCopy: [...document.querySelectorAll('.world-travel-card.planned')]
      .every((card) => (card.textContent ?? '').includes('入口可探索，完整主线剧情待制作')),
    note: document.querySelector('.world-travel-note')?.textContent ?? ''
  };
});
if (
  unlockedWorldUi.worldCardCount !== 8 ||
  unlockedWorldUi.quickCardCount !== 20 ||
  unlockedWorldUi.lockedCardCount !== 0 ||
  unlockedWorldUi.pewterDisabled !== true ||
  unlockedWorldUi.ceruleanDisabled !== false ||
  !unlockedWorldUi.plannedCopy ||
  !unlockedWorldUi.note.includes('星界装置已启动')
) {
  throw new Error(`Unlocked world teleport cards are not gated correctly: ${JSON.stringify(unlockedWorldUi)}`);
}
await worldTravelPage.locator('[data-world-travel="world-cerulean"]').click();
await worldTravelPage.waitForFunction(
  () => {
    const state = window.__wordPokemon?.state;
    const hud = document.querySelector('.hud-map')?.textContent ?? '';
    return state?.currentMap === 'world-cerulean' &&
      window.__wordPokemon.game.scene.isActive('WorldScene') &&
      hud.includes('华蓝市');
  },
  null,
  { timeout: 7000 }
);
const worldTravel = await worldTravelPage.evaluate(async () => {
  const { getActiveSaveKey } = await import('/src/game/core/save-system.ts');
  const saveRaw = localStorage.getItem(getActiveSaveKey()) ?? '';
  const save = JSON.parse(saveRaw || '{}');
  const { state, audio } = window.__wordPokemon;
  return {
    saveRaw,
    currentMap: state.currentMap,
    playerX: state.playerX,
    playerY: state.playerY,
    hudMap: document.querySelector('.hud-map')?.textContent ?? '',
    visitedMaps: [...state.visitedMaps],
    track: audio.getDebugState().track,
    modalOpen: Boolean(document.querySelector('.comic-modal')),
    savedMap: save.currentMap,
    savedVisited: save.visitedMaps,
    savedUnlocked: save.flags?.worldTeleportUnlocked === true
  };
});
const worldTravelState = { ...worldTravel };
delete worldTravelState.saveRaw;
if (
  worldTravelState.currentMap !== 'world-cerulean' ||
  worldTravelState.playerX !== 13 ||
  worldTravelState.playerY !== 12 ||
  !worldTravelState.hudMap.includes('华蓝市') ||
  !worldTravelState.visitedMaps.includes('world-cerulean') ||
  worldTravelState.track !== 'route' ||
  worldTravelState.modalOpen ||
  worldTravelState.savedMap !== 'world-cerulean' ||
  !worldTravelState.savedVisited?.includes('world-cerulean') ||
  !worldTravelState.savedUnlocked
) {
  throw new Error(`World teleport did not reach and persist the new world: ${JSON.stringify(worldTravelState)}`);
}
await worldTravelPage.reload({ waitUntil: 'domcontentloaded' });
await continuePlayer(worldTravelPage);
await worldTravelPage.waitForFunction(
  () => window.__wordPokemon?.game.scene.isActive('WorldScene') && Boolean(document.querySelector('.hud-map')),
  null,
  { timeout: 7000 }
);
const reloadedWorld = await worldTravelPage.evaluate(() => {
  const { state, audio } = window.__wordPokemon;
  return {
    currentMap: state.currentMap,
    unlocked: state.flags.worldTeleportUnlocked === true,
    hudMap: document.querySelector('.hud-map')?.textContent ?? '',
    track: audio.getDebugState().track
  };
});
if (
  reloadedWorld.currentMap !== 'world-cerulean' ||
  !reloadedWorld.unlocked ||
  !reloadedWorld.hudMap.includes('华蓝市') ||
  reloadedWorld.track !== 'route'
) {
  throw new Error(`Saved world teleport unlock and current world must survive reload: ${JSON.stringify(reloadedWorld)}`);
}
await worldTravelContext.close();

const openCenterTraining = async (targetPage) => {
  await targetPage.locator('#interact-button').click();
  await targetPage.waitForSelector('.dialogue-box', { timeout: 5000 });
  for (let step = 0; step < 16; step += 1) {
    if (await targetPage.locator('[data-training-panel]').count()) return;
    if (await targetPage.locator('.dialogue-next').count()) {
      await targetPage.locator('.dialogue-next').click();
    }
    await targetPage.waitForTimeout(160);
  }
  await targetPage.waitForSelector('[data-training-panel]', { timeout: 5000 });
};

const centerTrainingSave = {
  version: 4,
  started: true,
  playerName: '特训测试',
  playerCharacter: 'red',
  starterId: 'bulbasaur',
  currentMap: 'centerViridian',
  visitedMaps: ['pallet', 'viridian', 'centerViridian'],
  playerX: 13,
  playerY: 5,
  facing: 'up',
  party: [
    { uid: 'training-bulbasaur', speciesId: 'bulbasaur', level: 1, xp: 0, moves: [] },
    { uid: 'training-charmander', speciesId: 'charmander', level: 1, xp: 5, moves: [] },
    { uid: 'training-squirtle', speciesId: 'squirtle', level: 1, xp: 0, moves: [] },
    { uid: 'training-pikachu', speciesId: 'pikachu', level: 1, xp: 0, moves: [] },
    { uid: 'training-rattata', speciesId: 'rattata', level: 1, xp: 0, moves: [] }
  ],
  pc: [],
  inventory: { pokeballs: 8, potions: 3 },
  coins: 200,
  badges: [],
  seenSpecies: ['bulbasaur', 'charmander', 'squirtle', 'pikachu', 'rattata'],
  caughtSpecies: ['bulbasaur', 'charmander', 'squirtle', 'pikachu', 'rattata'],
  wordProgress: {},
  flags: { hasStarter: true },
  settings: { reducedEffects: true },
  totalSteps: 0,
  trailProgress: 0,
  lastCenter: { map: 'centerViridian', x: 13, y: 13 },
  activeBattle: null,
  pendingToast: null,
  savedAt: 1
};
const centerTrainingContext = await browser.newContext({
  viewport: { width: 1280, height: 720 },
  storageState: {
    cookies: [],
    origins: [{
      origin: new URL(BASE_URL).origin,
      localStorage: [{ name: 'word-pokemon-save-v1', value: JSON.stringify(centerTrainingSave) }]
    }]
  }
});
const centerTrainingPage = await centerTrainingContext.newPage();
centerTrainingPage.on('pageerror', (error) => errors.push(`center training pageerror: ${error.message}`));
await centerTrainingPage.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
await continuePlayer(centerTrainingPage);
await centerTrainingPage.waitForFunction(
  () => window.__wordPokemon?.game.scene.isActive('WorldScene') &&
    document.querySelector('#interact-button')?.dataset.mode === 'talk',
  null,
  { timeout: 9000 }
);
await openCenterTraining(centerTrainingPage);

const initialTrainingUi = await centerTrainingPage.evaluate(() => {
  const cards = [...document.querySelectorAll('[data-training-pokemon]')].map((card) => {
    const button = card.querySelector('[data-training-upgrade]');
    return {
      index: Number(card.getAttribute('data-training-pokemon')),
      name: card.querySelector('[data-training-name]')?.textContent?.trim() ?? '',
      level: Number(card.getAttribute('data-level')),
      xp: Number(card.getAttribute('data-xp')),
      xpToNext: Number(card.getAttribute('data-xp-to-next')),
      hp: Number(card.getAttribute('data-hp')),
      maxHp: Number(card.getAttribute('data-max-hp')),
      cost: Number(card.getAttribute('data-cost')),
      levelText: card.querySelector('[data-training-level]')?.textContent?.trim() ?? '',
      hpText: card.querySelector('[data-training-hp]')?.textContent?.trim() ?? '',
      xpText: card.querySelector('[data-training-xp]')?.textContent?.trim() ?? '',
      xpNeededText: card.querySelector('[data-training-xp-needed]')?.textContent?.trim() ?? '',
      costText: card.querySelector('[data-training-cost]')?.textContent?.trim() ?? '',
      statusText: card.querySelector('[data-training-status]')?.textContent?.trim() ?? '',
      buttonText: button?.textContent?.trim() ?? '',
      buttonDisabled: Boolean(button?.disabled),
      buttonAria: button?.getAttribute('aria-label') ?? '',
      cardAria: card.getAttribute('aria-label') ?? ''
    };
  });
  return {
    cardCount: cards.length,
    cards,
    conversion: document.querySelector('[data-training-conversion]')?.textContent?.trim() ?? '',
    coins: Number(document.querySelector('[data-training-coins]')?.textContent),
    healButtonText: document.querySelector('#heal-confirm')?.textContent?.trim() ?? ''
  };
});
const expectedTrainingNames = ['妙蛙种子', '小火龙', '杰尼龟', '皮卡丘', '小拉达'];
if (
  initialTrainingUi.cardCount !== 5 ||
  !initialTrainingUi.conversion.includes('1 金币 = 2 经验') ||
  initialTrainingUi.coins !== 200 ||
  !initialTrainingUi.healButtonText.includes('治疗')
) {
  throw new Error(`Pokemon Center training UI did not open with all required controls: ${JSON.stringify(initialTrainingUi)}`);
}
for (const [index, card] of initialTrainingUi.cards.entries()) {
  const expectedXp = index === 1 ? 5 : 0;
  const expectedCurve = Math.max(40, Math.round(28 + card.level * 14));
  const expectedCost = Math.ceil((expectedCurve - expectedXp) / 2);
  const expectedMissingXp = expectedCurve - expectedXp;
  if (
    card.index !== index ||
    card.name !== expectedTrainingNames[index] ||
    card.level !== 1 ||
    card.xp !== expectedXp ||
    card.xpToNext !== expectedCurve ||
    card.xpToNext !== 42 ||
    card.cost !== expectedCost ||
    card.costText !== `${expectedCost} 金币` ||
    card.levelText !== 'Lv.1' ||
    !card.hpText.startsWith('HP ') ||
    card.xpText !== `EXP ${expectedXp}/42` ||
    !card.xpNeededText.includes(`${expectedMissingXp} 经验`) ||
    !card.statusText.includes('可升级至 Lv.2') ||
    card.buttonDisabled ||
    !card.buttonAria.includes(`${expectedCost} 金币`) ||
    !card.cardAria.includes('Lv.1')
  ) {
    throw new Error(`Party member ${index} has incorrect training details: ${JSON.stringify(card)}`);
  }
}
if (
  initialTrainingUi.cards[0].cost !== 21 ||
  initialTrainingUi.cards[1].cost !== 19
) {
  throw new Error(`Training costs must use the XP curve and 1 coin = 2 XP conversion: ${JSON.stringify(initialTrainingUi.cards)}`);
}

const initialTrainingCard = initialTrainingUi.cards[0];
await centerTrainingPage.locator('[data-training-upgrade="0"]').click();
await centerTrainingPage.waitForFunction(
  () => {
    const card = document.querySelector('[data-training-pokemon="0"]');
    return window.__wordPokemon?.state.coins === 179 &&
      card?.getAttribute('data-level') === '2' &&
      card?.getAttribute('data-xp') === '0' &&
      card?.getAttribute('data-xp-to-next') === '56';
  },
  null,
  { timeout: 5000 }
);
const upgradedTraining = await centerTrainingPage.evaluate(async () => {
  const { getActiveSaveKey } = await import('/src/game/core/save-system.ts');
  const saved = JSON.parse(localStorage.getItem(getActiveSaveKey()) ?? '{}');
  const { state, audio } = window.__wordPokemon;
  const card = document.querySelector('[data-training-pokemon="0"]');
  const button = card?.querySelector('[data-training-upgrade]');
  return {
    statePokemon: state.party[0],
    savedVersion: saved.version,
    savedCoins: saved.coins,
    savedPokemon: saved.party?.[0],
    otherStateLevels: state.party.slice(1).map((pokemon) => pokemon.level),
    otherCardLevels: [...document.querySelectorAll('[data-training-pokemon]')]
      .slice(1)
      .map((node) => Number(node.getAttribute('data-level'))),
    hudCoins: Number(document.querySelector('[data-hud-stat="coins"]')?.textContent),
    trainingCoins: Number(document.querySelector('[data-training-coins]')?.textContent),
    resultText: document.querySelector('[data-training-result]')?.textContent?.trim() ?? '',
    resultHidden: document.querySelector('[data-training-result]')?.hasAttribute('hidden'),
    level: Number(card?.getAttribute('data-level')),
    xp: Number(card?.getAttribute('data-xp')),
    xpToNext: Number(card?.getAttribute('data-xp-to-next')),
    hp: Number(card?.getAttribute('data-hp')),
    maxHp: Number(card?.getAttribute('data-max-hp')),
    cost: Number(card?.getAttribute('data-cost')),
    levelText: card?.querySelector('[data-training-level]')?.textContent?.trim() ?? '',
    hpText: card?.querySelector('[data-training-hp]')?.textContent?.trim() ?? '',
    xpText: card?.querySelector('[data-training-xp]')?.textContent?.trim() ?? '',
    xpNeededText: card?.querySelector('[data-training-xp-needed]')?.textContent?.trim() ?? '',
    costText: card?.querySelector('[data-training-cost]')?.textContent?.trim() ?? '',
    statusText: card?.querySelector('[data-training-status]')?.textContent?.trim() ?? '',
    buttonText: button?.textContent?.trim() ?? '',
    buttonDisabled: Boolean(button?.disabled),
    recentSfx: audio.getDebugState().recentSfx
  };
});
if (
  upgradedTraining.statePokemon.level !== 2 ||
  upgradedTraining.statePokemon.xp !== 0 ||
  upgradedTraining.statePokemon.xpToNext !== 56 ||
  upgradedTraining.statePokemon.maxHp !== initialTrainingCard.maxHp + 3 ||
  upgradedTraining.level !== 2 ||
  upgradedTraining.xp !== 0 ||
  upgradedTraining.xpToNext !== 56 ||
  upgradedTraining.hp !== initialTrainingCard.hp + 3 ||
  upgradedTraining.maxHp !== initialTrainingCard.maxHp + 3 ||
  upgradedTraining.cost !== 28 ||
  upgradedTraining.levelText !== 'Lv.2' ||
  upgradedTraining.hpText !== `HP ${initialTrainingCard.hp + 3}/${initialTrainingCard.maxHp + 3}` ||
  upgradedTraining.xpText !== 'EXP 0/56' ||
  !upgradedTraining.xpNeededText.includes('56 经验') ||
  upgradedTraining.costText !== '28 金币' ||
  !upgradedTraining.statusText.includes('可升级至 Lv.3') ||
  upgradedTraining.buttonText !== '升级到 Lv.3（28 金币）' ||
  upgradedTraining.buttonDisabled ||
  upgradedTraining.resultHidden ||
  !upgradedTraining.resultText.includes('Lv.2') ||
  !upgradedTraining.resultText.includes('21 金币') ||
  upgradedTraining.hudCoins !== 179 ||
  upgradedTraining.trainingCoins !== 179 ||
  upgradedTraining.savedVersion !== 4 ||
  upgradedTraining.savedCoins !== 179 ||
  upgradedTraining.savedPokemon?.level !== 2 ||
  upgradedTraining.savedPokemon?.xp !== 0 ||
  upgradedTraining.savedPokemon?.xpToNext !== 56 ||
  upgradedTraining.savedPokemon?.maxHp !== initialTrainingCard.maxHp + 3 ||
  upgradedTraining.otherStateLevels.some((level) => level !== 1) ||
  upgradedTraining.otherCardLevels.some((level) => level !== 1) ||
  !upgradedTraining.recentSfx.includes('purchase') ||
  !upgradedTraining.recentSfx.includes('levelUp')
) {
  throw new Error(`Center training upgrade did not update UI, HUD, state, save, and SFX correctly: ${JSON.stringify(upgradedTraining)}`);
}

await centerTrainingPage.reload({ waitUntil: 'domcontentloaded' });
await continuePlayer(centerTrainingPage);
await centerTrainingPage.waitForFunction(
  () => window.__wordPokemon?.game.scene.isActive('WorldScene') &&
    document.querySelector('#interact-button')?.dataset.mode === 'talk',
  null,
  { timeout: 9000 }
);
await openCenterTraining(centerTrainingPage);
const persistedTraining = await centerTrainingPage.evaluate(() => {
  const card = document.querySelector('[data-training-pokemon="0"]');
  return {
    coins: window.__wordPokemon.state.coins,
    level: Number(card?.getAttribute('data-level')),
    xp: Number(card?.getAttribute('data-xp')),
    xpToNext: Number(card?.getAttribute('data-xp-to-next')),
    hp: Number(card?.getAttribute('data-hp')),
    maxHp: Number(card?.getAttribute('data-max-hp')),
    cost: Number(card?.getAttribute('data-cost'))
  };
});
if (
  persistedTraining.coins !== 179 ||
  persistedTraining.level !== 2 ||
  persistedTraining.xp !== 0 ||
  persistedTraining.xpToNext !== 56 ||
  persistedTraining.hp !== initialTrainingCard.hp + 3 ||
  persistedTraining.maxHp !== initialTrainingCard.maxHp + 3 ||
  persistedTraining.cost !== 28
) {
  throw new Error(`Center training upgrade did not persist after reload: ${JSON.stringify(persistedTraining)}`);
}

await centerTrainingPage.setViewportSize({ width: 390, height: 844 });
await centerTrainingPage.waitForTimeout(180);
const narrowTraining = await centerTrainingPage.evaluate(() => {
  const modal = document.querySelector('.comic-modal');
  const content = document.querySelector('.modal-content');
  const cards = [...document.querySelectorAll('[data-training-pokemon]')];
  const modalRect = modal?.getBoundingClientRect();
  return {
    viewportWidth: window.innerWidth,
    documentScrollWidth: document.documentElement.scrollWidth,
    modalLeft: Math.round(modalRect?.left ?? -1),
    modalRight: Math.round(modalRect?.right ?? -1),
    contentOverflow: content ? content.scrollWidth - content.clientWidth : 999,
    cardRects: cards.map((card) => {
      const rect = card.getBoundingClientRect();
      return { left: Math.round(rect.left), right: Math.round(rect.right) };
    }),
    firstButtonVisible: (cards[0]?.querySelector('[data-training-upgrade]')?.getBoundingClientRect().height ?? 0) > 0
  };
});
if (
  narrowTraining.documentScrollWidth > narrowTraining.viewportWidth ||
  narrowTraining.modalLeft < 0 ||
  narrowTraining.modalRight > narrowTraining.viewportWidth ||
  narrowTraining.contentOverflow > 1 ||
  narrowTraining.cardRects.some((rect) => rect.left < 0 || rect.right > narrowTraining.viewportWidth) ||
  !narrowTraining.firstButtonVisible
) {
  throw new Error(`Center training UI overflows a narrow screen: ${JSON.stringify(narrowTraining)}`);
}
await centerTrainingContext.close();

const centerEdgeContext = await browser.newContext({ viewport: { width: 1280, height: 720 } });
await centerEdgeContext.addInitScript((save) => {
  localStorage.clear();
  localStorage.setItem('word-pokemon-save-v1', JSON.stringify(save));
}, {
  version: 4,
  started: true,
  playerName: '特训限制测试',
  playerCharacter: 'misty',
  starterId: 'squirtle',
  currentMap: 'centerViridian',
  visitedMaps: ['pallet', 'viridian', 'centerViridian'],
  playerX: 13,
  playerY: 5,
  facing: 'up',
  party: [
    { uid: 'edge-max-level', speciesId: 'rattata', level: 100, xp: 0, hp: 12, maxHp: 338, moves: [] },
    { uid: 'edge-low-coins', speciesId: 'squirtle', level: 1, xp: 0, hp: 20, maxHp: 69, moves: [] }
  ],
  pc: [],
  inventory: { pokeballs: 4, potions: 1 },
  coins: 10,
  badges: [],
  seenSpecies: ['rattata', 'squirtle'],
  caughtSpecies: ['rattata', 'squirtle'],
  wordProgress: {},
  flags: { hasStarter: true },
  settings: { reducedEffects: true },
  totalSteps: 0,
  trailProgress: 0,
  lastCenter: { map: 'centerViridian', x: 13, y: 13 },
  activeBattle: null,
  pendingToast: null,
  savedAt: 1
});
const centerEdgePage = await centerEdgeContext.newPage();
centerEdgePage.on('pageerror', (error) => errors.push(`center edge pageerror: ${error.message}`));
await centerEdgePage.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
await continuePlayer(centerEdgePage);
await centerEdgePage.waitForFunction(
  () => window.__wordPokemon?.game.scene.isActive('WorldScene') &&
    document.querySelector('#interact-button')?.dataset.mode === 'talk',
  null,
  { timeout: 9000 }
);
await openCenterTraining(centerEdgePage);
const centerGating = await centerEdgePage.evaluate(() => ({
  coins: Number(document.querySelector('[data-training-coins]')?.textContent),
  cards: [...document.querySelectorAll('[data-training-pokemon]')].map((card) => {
    const button = card.querySelector('[data-training-upgrade]');
    return {
      level: Number(card.getAttribute('data-level')),
      cost: Number(card.getAttribute('data-cost')),
      xpText: card.querySelector('[data-training-xp]')?.textContent?.trim() ?? '',
      xpNeededText: card.querySelector('[data-training-xp-needed]')?.textContent?.trim() ?? '',
      statusText: card.querySelector('[data-training-status]')?.textContent?.trim() ?? '',
      buttonText: button?.textContent?.trim() ?? '',
      buttonAria: button?.getAttribute('aria-label') ?? '',
      buttonDisabled: Boolean(button?.disabled)
    };
  })
}));
if (
  centerGating.coins !== 10 ||
  centerGating.cards.length !== 2 ||
  centerGating.cards[0].level !== 100 ||
  centerGating.cards[0].cost !== 0 ||
  !centerGating.cards[0].buttonDisabled ||
  !centerGating.cards[0].statusText.includes('已达最高等级 Lv.100') ||
  centerGating.cards[0].buttonText !== '已满级' ||
  centerGating.cards[0].xpText !== 'EXP 0/MAX' ||
  !centerGating.cards[0].xpNeededText.includes('0 经验') ||
  centerGating.cards[1].level !== 1 ||
  centerGating.cards[1].cost !== 21 ||
  !centerGating.cards[1].buttonDisabled ||
  !centerGating.cards[1].statusText.includes('还差 11 金币') ||
  !centerGating.cards[1].buttonText.includes('还差 11 金币') ||
  !centerGating.cards[1].buttonAria.includes('还需要 11 金币') ||
  centerGating.cards[1].xpText !== 'EXP 0/42'
) {
  throw new Error(`Lv.100 and insufficient-coin training states are incorrect: ${JSON.stringify(centerGating)}`);
}

await centerEdgePage.locator('#heal-confirm').click();
await centerEdgePage.waitForFunction(
  () => !document.querySelector('.comic-modal') &&
    window.__wordPokemon.state.party[0].hp === 338 &&
    window.__wordPokemon.state.party[1].hp === 69,
  null,
  { timeout: 4000 }
);
const freeHealing = await centerEdgePage.evaluate(async () => {
  const { getActiveSaveKey } = await import('/src/game/core/save-system.ts');
  const saved = JSON.parse(localStorage.getItem(getActiveSaveKey()) ?? '{}');
  const { state } = window.__wordPokemon;
  return {
    coins: state.coins,
    levels: state.party.map((pokemon) => pokemon.level),
    hp: state.party.map((pokemon) => pokemon.hp),
    savedCoins: saved.coins,
    savedHp: saved.party?.map((pokemon) => pokemon.hp),
    modalOpen: Boolean(document.querySelector('.comic-modal')),
    toastText: document.querySelector('#toast-layer')?.textContent ?? ''
  };
});
if (
  freeHealing.coins !== 10 ||
  freeHealing.levels[0] !== 100 ||
  freeHealing.levels[1] !== 1 ||
  freeHealing.hp[0] !== 338 ||
  freeHealing.hp[1] !== 69 ||
  freeHealing.savedCoins !== 10 ||
  freeHealing.savedHp?.[0] !== 338 ||
  freeHealing.savedHp?.[1] !== 69 ||
  freeHealing.modalOpen ||
  !freeHealing.toastText.includes('恢复满 HP')
) {
  throw new Error(`Free Pokemon Center healing regressed: ${JSON.stringify(freeHealing)}`);
}
await centerEdgeContext.close();

const caveDungeonContext = await browser.newContext({ viewport: { width: 1280, height: 720 } });
await caveDungeonContext.addInitScript((save) => {
  if (sessionStorage.getItem('__cave_dungeon_seeded')) return;
  localStorage.clear();
  localStorage.setItem('word-pokemon-save-v1', JSON.stringify(save));
  sessionStorage.setItem('__cave_dungeon_seeded', '1');
}, {
  version: 4,
  started: true,
  playerName: '副本测试',
  playerCharacter: 'red',
  starterId: 'squirtle',
  currentMap: 'cave-core',
  visitedMaps: ['pallet', 'route1', 'viridian', 'route2', 'cave', 'cave-depths-1', 'cave-depths-2', 'cave-core'],
  playerX: 13,
  playerY: 14,
  facing: 'up',
  party: [{
    uid: 'dungeon-starter',
    speciesId: 'blastoise',
    level: 50,
    hp: 200,
    maxHp: 200,
    moves: [],
    xp: 0,
    xpToNext: 0
  }],
  pc: [],
  inventory: { pokeballs: 4, potions: 2 },
  coins: 200,
  badges: [],
  seenSpecies: ['blastoise'],
  caughtSpecies: ['blastoise'],
  wordProgress: {},
  flags: {
    hasStarter: true,
    caveScoutDefeated: true,
    rocketCaveDefeated: true,
    caveTabletRead: true
  },
  settings: { reducedEffects: true },
  totalSteps: 0,
  trailProgress: 0,
  lastCenter: { map: 'centerPewter', x: 13, y: 13 },
  activeBattle: null,
  pendingToast: null,
  savedAt: 1
});
const cavePage = await caveDungeonContext.newPage();
cavePage.on('console', (message) => {
  if (message.type() === 'error') errors.push(`cave dungeon console: ${message.text()}`);
});
cavePage.on('pageerror', (error) => errors.push(`cave dungeon pageerror: ${error.message}`));
const waitCave = (ms) => cavePage.waitForTimeout(ms);
const waitCaveWorld = async () => {
  await cavePage.waitForFunction(
    () => {
      const app = window.__wordPokemon;
      const scene = app?.game.scene.getScene('WorldScene');
      return app?.game.scene.isActive('WorldScene') &&
        app.state.currentMap === 'cave-core' &&
        scene?.map?.id === 'cave-core' &&
        Boolean(scene.player?.setPosition) &&
        Boolean(document.querySelector('.hud-map'));
    },
    null,
    { timeout: 12000 }
  );
  await waitCave(220);
};
const placeCavePlayer = async (x, y, facing) => {
  await cavePage.evaluate(({ x, y, facing }) => {
    const { game, state, save } = window.__wordPokemon;
    const scene = game.scene.getScene('WorldScene');
    const tile = 48;
    state.playerX = x;
    state.playerY = y;
    state.facing = facing;
    scene.facing = facing;
    scene.player.setPosition(x * tile + tile / 2, y * tile + tile / 2);
    scene.playerShadow.setPosition(x * tile + tile / 2, y * tile + tile / 2 + 15);
    scene.player.setDepth(y * tile + tile / 2);
    scene.player.anims.stop();
    save();
  }, { x, y, facing });
  await waitCave(180);
};
const closeCaveDialogue = async () => {
  for (let step = 0; step < 50; step += 1) {
    if (!(await cavePage.locator('.dialogue-box').count())) return;
    await cavePage.locator('.dialogue-box').click();
    await waitCave(140);
  }
  throw new Error('Cave dialogue did not close');
};
const answerCaveQuestion = async (correct) => {
  await cavePage.waitForSelector('#question-input', { timeout: 10000 });
  const answer = correct
    ? await cavePage.evaluate(() => window.__wordPokemon.ui.lastQuestion?.answer)
    : 'zzzz-not-the-answer';
  if (typeof answer !== 'string' || answer.length === 0) {
    throw new Error('Cave question answer is missing');
  }
  await cavePage.locator('#question-input').fill(answer);
  await cavePage.locator('#question-input').press('Enter');
  await cavePage.waitForSelector('.question-feedback.show', { timeout: 8000 });
  await cavePage.locator('#question-continue').click();
  await waitCave(320);
};

await cavePage.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
await continuePlayer(cavePage);
await waitCaveWorld();

await placeCavePlayer(13, 4, 'up');
await cavePage.keyboard.press('e');
await cavePage.waitForSelector('.dialogue-box', { timeout: 5000 });
await cavePage.waitForFunction(
  () => (document.querySelector('.dialogue-text')?.textContent ?? '').includes('祭坛被强大的封印笼罩'),
  null,
  { timeout: 5000 }
);
const blockedAltar = await cavePage.evaluate(() => ({
  text: document.querySelector('.dialogue-text')?.textContent ?? '',
  battle: window.__wordPokemon.game.scene.isActive('BattleScene'),
  activeBattle: window.__wordPokemon.state.activeBattle
}));
if (
  !blockedAltar.text.includes('祭坛被强大的封印笼罩') ||
  blockedAltar.battle ||
  blockedAltar.activeBattle
) {
  throw new Error(`Sealed altar must block battles before the boss: ${JSON.stringify(blockedAltar)}`);
}
await closeCaveDialogue();

await placeCavePlayer(13, 7, 'up');
await cavePage.keyboard.press('e');
await cavePage.waitForSelector('.dialogue-box', { timeout: 5000 });
await closeCaveDialogue();
await cavePage.waitForFunction(
  () => {
    const app = window.__wordPokemon;
    const command = document.querySelector('#battle-command');
    return app?.game.scene.isActive('BattleScene') &&
      app.state.activeBattle?.mode === 'boss' &&
      Boolean(document.querySelector('#battle-rule')) &&
      command && !command.classList.contains('hidden') &&
      document.querySelectorAll('.move-button').length > 0;
  },
  null,
  { timeout: 12000 }
);
const bossStart = await cavePage.evaluate(() => {
  const { state } = window.__wordPokemon;
  const battle = state.activeBattle;
  return {
    mode: battle?.mode ?? null,
    title: battle?.title ?? '',
    teamLength: battle?.enemyTeam.length ?? 0,
    levels: battle?.enemyTeam.map((pokemon) => pokemon.level) ?? [],
    rewardCoins: battle?.rewardCoins ?? 0,
    flagsOnWin: battle?.flagsOnWin ?? [],
    catches: document.querySelectorAll('#battle-catch').length,
    runs: document.querySelectorAll('#battle-run').length,
    rule: document.querySelector('#battle-rule')?.textContent?.trim() ?? '',
    coins: state.coins,
    partyLevel: state.party[0].level,
    partyXp: state.party[0].xp,
    musicTrack: window.__wordPokemon.audio.getDebugState().track
  };
});
if (
  bossStart.mode !== 'boss' ||
  bossStart.musicTrack !== 'battle-boss' ||
  !bossStart.title.includes('守关 Boss') ||
  bossStart.teamLength !== 3 ||
  JSON.stringify(bossStart.levels) !== JSON.stringify([14, 15, 16]) ||
  bossStart.rewardCoins !== 1000 ||
  !bossStart.flagsOnWin.includes('caveDungeonBossDefeated') ||
  bossStart.catches !== 0 ||
  bossStart.runs !== 0 ||
  !bossStart.rule.includes('副本 Boss 战')
) {
  throw new Error(`Cave boss encounter setup is incorrect: ${JSON.stringify(bossStart)}`);
}

for (let enemyIndex = 0; enemyIndex < 3; enemyIndex += 1) {
  await cavePage.waitForFunction(
    (index) => {
      const app = window.__wordPokemon;
      const command = document.querySelector('#battle-command');
      return app?.game.scene.isActive('BattleScene') &&
        app.state.activeBattle?.mode === 'boss' &&
        app.state.activeBattle?.enemyIndex === index &&
        command && !command.classList.contains('hidden') &&
        document.querySelectorAll('.move-button').length > 0;
    },
    enemyIndex,
    { timeout: 15000 }
  );
  await cavePage.evaluate(() => {
    const { state, save } = window.__wordPokemon;
    if (!state.activeBattle) return;
    state.activeBattle.enemyTeam[state.activeBattle.enemyIndex].hp = 1;
    save();
  });
  await cavePage.locator('.move-button').first().click();
  await answerCaveQuestion(true);
  if (enemyIndex < 2) {
    await cavePage.waitForFunction(
      (index) => {
        const app = window.__wordPokemon;
        const command = document.querySelector('#battle-command');
        return app?.game.scene.isActive('BattleScene') &&
          app.state.activeBattle?.enemyIndex === index &&
          command && !command.classList.contains('hidden') &&
          document.querySelectorAll('.move-button').length > 0;
      },
      enemyIndex + 1,
      { timeout: 15000 }
    );
  } else {
    await cavePage.waitForSelector('.battle-result-panel', { timeout: 15000 });
  }
}
const bossResult = await cavePage.evaluate(() => {
  const { state } = window.__wordPokemon;
  return {
    title: document.querySelector('.battle-result-panel h2')?.textContent?.trim() ?? '',
    text: document.querySelector('.battle-result-panel p')?.textContent?.trim() ?? '',
    bossDefeated: state.flags.caveDungeonBossDefeated === true,
    coins: state.coins,
    partyLevel: state.party[0].level,
    partyXp: state.party[0].xp,
    activeBattle: state.activeBattle
  };
});
if (
  !bossResult.title.includes('副本 Boss 击破') ||
  !bossResult.text.includes('1000 金币') ||
  !bossResult.text.includes('经验') ||
  !bossResult.bossDefeated ||
  bossResult.coins !== bossStart.coins + 1000 ||
  !(bossResult.partyLevel > bossStart.partyLevel || bossResult.partyXp > bossStart.partyXp) ||
  bossResult.activeBattle !== null
) {
  throw new Error(`Cave boss rewards or unlock flag are incorrect: ${JSON.stringify(bossResult)}`);
}
await cavePage.locator('#battle-result-continue').click();
await waitCaveWorld();

await placeCavePlayer(13, 4, 'up');
await cavePage.keyboard.press('e');
await cavePage.waitForSelector('.dialogue-box', { timeout: 5000 });
await closeCaveDialogue();
await cavePage.waitForFunction(
  () => {
    const app = window.__wordPokemon;
    const command = document.querySelector('#battle-command');
    return app?.game.scene.isActive('BattleScene') &&
      app.state.activeBattle?.mode === 'wild' &&
      app.state.activeBattle?.catchableSpeciesId === 'mewtwo' &&
      command && !command.classList.contains('hidden') &&
      Boolean(document.querySelector('#battle-catch'));
  },
  null,
  { timeout: 12000 }
);
const mewtwoStart = await cavePage.evaluate(() => {
  const { state } = window.__wordPokemon;
  const battle = state.activeBattle;
  const enemy = battle?.enemyTeam[0];
  return {
    mode: battle?.mode ?? null,
    catchable: battle?.catchableSpeciesId ?? null,
    teamLength: battle?.enemyTeam.length ?? 0,
    speciesId: enemy?.speciesId ?? null,
    level: enemy?.level ?? null,
    catchOnlyFlags: battle?.catchOnlyFlags ?? [],
    flagsOnWin: battle?.flagsOnWin ?? [],
    catches: document.querySelectorAll('#battle-catch').length,
    runs: document.querySelectorAll('#battle-run').length,
    pokeballs: state.inventory.pokeballs,
    coins: state.coins
  };
});
if (
  mewtwoStart.mode !== 'wild' ||
  mewtwoStart.catchable !== 'mewtwo' ||
  mewtwoStart.teamLength !== 1 ||
  mewtwoStart.speciesId !== 'mewtwo' ||
  mewtwoStart.level !== 70 ||
  !mewtwoStart.catchOnlyFlags.includes('mewtwoCaught') ||
  mewtwoStart.flagsOnWin.length !== 0 ||
  mewtwoStart.catches !== 1 ||
  mewtwoStart.runs !== 1
) {
  throw new Error(`Mewtwo altar encounter setup is incorrect: ${JSON.stringify(mewtwoStart)}`);
}

await cavePage.evaluate(() => {
  window.__caveOriginalRandom = Math.random;
  Math.random = () => 0.999;
});
await cavePage.locator('#battle-catch').click();
for (let questionIndex = 0; questionIndex < 6; questionIndex += 1) {
  await answerCaveQuestion(false);
}
await cavePage.waitForFunction(
  () => {
    const app = window.__wordPokemon;
    const battle = app?.state.activeBattle;
    const command = document.querySelector('#battle-command');
    return app?.game.scene.isActive('BattleScene') &&
      battle?.mode === 'wild' &&
      !battle.catch &&
      command && !command.classList.contains('hidden') &&
      Boolean(document.querySelector('#battle-catch')) &&
      !document.querySelector('.battle-result-panel');
  },
  null,
  { timeout: 15000 }
);
await cavePage.evaluate(() => {
  if (window.__caveOriginalRandom) Math.random = window.__caveOriginalRandom;
  delete window.__caveOriginalRandom;
});
const failedCatch = await cavePage.evaluate(() => {
  const { state } = window.__wordPokemon;
  return {
    flag: state.flags.mewtwoCaught === true,
    caught: state.caughtSpecies.includes('mewtwo'),
    owned: [...state.party, ...state.pc].some((pokemon) => pokemon.speciesId === 'mewtwo'),
    pokeballs: state.inventory.pokeballs,
    coins: state.coins
  };
});
if (
  failedCatch.flag ||
  failedCatch.caught ||
  failedCatch.owned ||
  failedCatch.pokeballs !== mewtwoStart.pokeballs - 1 ||
  failedCatch.coins !== mewtwoStart.coins
) {
  throw new Error(`Failed Mewtwo catch must not unlock or persist ownership: ${JSON.stringify(failedCatch)}`);
}

await waitCave(160);
await cavePage.locator('#battle-catch').click();
for (let questionIndex = 0; questionIndex < 6; questionIndex += 1) {
  await answerCaveQuestion(true);
}
await cavePage.waitForSelector('.battle-result-panel', { timeout: 15000 });
const mewtwoResult = await cavePage.evaluate(() => {
  const { state } = window.__wordPokemon;
  const ownedMewtwo = [...state.party, ...state.pc].find((pokemon) => pokemon.speciesId === 'mewtwo');
  return {
    title: document.querySelector('.battle-result-panel h2')?.textContent?.trim() ?? '',
    text: document.querySelector('.battle-result-panel p')?.textContent?.trim() ?? '',
    flag: state.flags.mewtwoCaught === true,
    caught: state.caughtSpecies.includes('mewtwo'),
    ownedLevel: ownedMewtwo?.level ?? null,
    coins: state.coins,
    pokeballs: state.inventory.pokeballs,
    activeBattle: state.activeBattle
  };
});
if (
  mewtwoResult.title !== '收服成功！' ||
  !mewtwoResult.text.includes('超梦') ||
  !mewtwoResult.flag ||
  !mewtwoResult.caught ||
  mewtwoResult.ownedLevel !== 70 ||
  mewtwoResult.coins !== failedCatch.coins + 30 ||
  mewtwoResult.pokeballs !== failedCatch.pokeballs - 1 ||
  mewtwoResult.activeBattle !== null
) {
  throw new Error(`Mewtwo catch result is incorrect: ${JSON.stringify(mewtwoResult)}`);
}
await cavePage.locator('#battle-result-continue').click();
await waitCaveWorld();

await cavePage.reload({ waitUntil: 'domcontentloaded' });
await continuePlayer(cavePage);
await waitCaveWorld();
const persistedDungeon = await cavePage.evaluate(() => {
  const { state } = window.__wordPokemon;
  const ownedMewtwo = [...state.party, ...state.pc].find((pokemon) => pokemon.speciesId === 'mewtwo');
  return {
    currentMap: state.currentMap,
    bossDefeated: state.flags.caveDungeonBossDefeated === true,
    mewtwoCaught: state.flags.mewtwoCaught === true,
    caught: state.caughtSpecies.includes('mewtwo'),
    ownedLevel: ownedMewtwo?.level ?? null
  };
});
if (
  persistedDungeon.currentMap !== 'cave-core' ||
  !persistedDungeon.bossDefeated ||
  !persistedDungeon.mewtwoCaught ||
  !persistedDungeon.caught ||
  persistedDungeon.ownedLevel !== 70
) {
  throw new Error(`Cave dungeon progress did not persist after reload: ${JSON.stringify(persistedDungeon)}`);
}

await placeCavePlayer(13, 4, 'up');
await cavePage.keyboard.press('e');
await cavePage.waitForSelector('.dialogue-box', { timeout: 5000 });
await cavePage.waitForFunction(
  () => {
    const text = document.querySelector('.dialogue-text')?.textContent ?? '';
    return text.includes('祭坛已经安静下来') || text.includes('超梦的力量已经与你同在');
  },
  null,
  { timeout: 5000 }
);
const claimedAltar = await cavePage.evaluate(() => ({
  text: document.querySelector('.dialogue-text')?.textContent ?? '',
  battle: window.__wordPokemon.game.scene.isActive('BattleScene'),
  activeBattle: window.__wordPokemon.state.activeBattle
}));
if (
  (!claimedAltar.text.includes('祭坛已经安静下来') && !claimedAltar.text.includes('超梦的力量已经与你同在')) ||
  claimedAltar.battle ||
  claimedAltar.activeBattle
) {
  throw new Error(`Claimed Mewtwo altar must stay calm after reload: ${JSON.stringify(claimedAltar)}`);
}
await closeCaveDialogue();
await caveDungeonContext.close();

const multiContext = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const multiPage = await multiContext.newPage();
multiPage.on('console', (message) => {
  if (message.type() === 'error') errors.push(`multi-player console: ${message.text()}`);
});
multiPage.on('pageerror', (error) => errors.push(`multi-player pageerror: ${error.message}`));
const waitMultiWorld = async (mapHint) => {
  await multiPage.waitForFunction(
    (hint) => {
      const app = window.__wordPokemon;
      return app?.game.scene.isActive('WorldScene') &&
        Boolean(document.querySelector('.hud-map')) &&
        (!hint || (document.querySelector('.hud-map')?.textContent ?? '').includes(hint));
    },
    mapHint,
    { timeout: 10000 }
  );
};

await multiPage.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
await multiPage.waitForSelector('#title-new', { timeout: 8000 });
await multiPage.evaluate(() => localStorage.clear());
await multiPage.reload({ waitUntil: 'domcontentloaded' });
await multiPage.waitForSelector('#title-new', { timeout: 8000 });
if (await multiPage.locator('#title-continue').count()) {
  throw new Error('Fresh storage must not show Continue before any player exists');
}

await multiPage.click('#title-new');
await multiPage.waitForSelector('#player-name-input', { timeout: 6000 });
await multiPage.click('#confirm-player-name');
await multiPage.waitForSelector('#player-name-error:not([hidden])', { timeout: 4000 });
const emptyNameError = (await multiPage.locator('#player-name-error').textContent())?.trim() ?? '';
if (!emptyNameError.includes('请输入玩家名称')) {
  throw new Error(`Empty player name must be rejected: ${JSON.stringify(emptyNameError)}`);
}
await multiPage.locator('#player-name-input').fill('一二三四五六七八九十甲乙丙');
await multiPage.click('#confirm-player-name');
await multiPage.waitForFunction(
  () => {
    const error = document.querySelector('#player-name-error');
    return Boolean(error && !error.hidden && (error.textContent ?? '').includes('最多 12'));
  },
  null,
  { timeout: 4000 }
);
const longNameError = (await multiPage.locator('#player-name-error').textContent())?.trim() ?? '';
if (!longNameError.includes('最多 12')) {
  throw new Error(`Overlong player name must be rejected: ${JSON.stringify(longNameError)}`);
}
if ((await multiPage.locator('.hero-card').count()) !== 0) {
  throw new Error('Invalid player name must not open the hero chooser');
}

await multiPage.locator('#player-name-input').fill('  小明  ');
await multiPage.click('#confirm-player-name');
await multiPage.waitForSelector('[data-character="red"]', { timeout: 6000 });
await multiPage.click('[data-character="red"]');
await multiPage.waitForSelector('#confirm-textbooks', { timeout: 6000 });
await multiPage.click('#confirm-textbooks');
await waitMultiWorld('真新镇');
const firstPlayer = await multiPage.evaluate(async () => {
  const { listPlayers } = await import('/src/game/core/game-state.ts');
  const { state } = window.__wordPokemon;
  return {
    name: state.playerName,
    character: state.playerCharacter,
    selectedTextbookIds: [...state.selectedTextbookIds],
    mainTextbookId: state.mainTextbookId,
    coins: state.coins,
    pokeballs: state.inventory.pokeballs,
    partyCount: state.party.length,
    players: listPlayers().map((player) => ({ id: player.id, name: player.name, character: player.playerCharacter }))
  };
});
if (
  firstPlayer.name !== '小明' ||
  firstPlayer.character !== 'red' ||
  JSON.stringify(firstPlayer.selectedTextbookIds) !== JSON.stringify(['e58-rjxx2024']) ||
  firstPlayer.mainTextbookId !== 'e58-rjxx2024' ||
  firstPlayer.coins !== 120 ||
  firstPlayer.pokeballs !== 8 ||
  firstPlayer.partyCount !== 0 ||
  firstPlayer.players.length !== 1 ||
  firstPlayer.players[0].name !== '小明'
) {
  throw new Error(`First new player was not created with trimmed defaults: ${JSON.stringify(firstPlayer)}`);
}

await multiPage.evaluate(async () => {
  const { state, save } = window.__wordPokemon;
  const { makePokemon } = await import('/src/game/core/game-state.ts');
  state.coins = 777;
  state.inventory.pokeballs = 11;
  state.inventory.potions = 6;
  state.badges = ['boulder'];
  state.party = [makePokemon('pikachu', 12)];
  state.caughtSpecies = ['pikachu'];
  state.seenSpecies = ['pikachu'];
  state.currentMap = 'route1';
  state.visitedMaps = ['pallet', 'route1'];
  state.playerX = 12;
  state.playerY = 13;
  state.flags = { ...state.flags, 'multi-player-flag': true };
  const { getSelectedWordIds } = await import('/src/game/data/textbooks.ts');
  const learnedWordId = getSelectedWordIds({
    selectedTextbookIds: state.selectedTextbookIds,
    mainTextbookId: state.mainTextbookId
  })[0];
  if (!learnedWordId) throw new Error('Selected textbook must expose at least one word for the multi-player fixture');
  state.wordProgress = { [learnedWordId]: { seen: 3, correct: 3, wrong: 0, mastery: 3, lastSeen: 12345 } };
  state.settings.reducedEffects = true;
  state.settings.musicEnabled = false;
  state.settings.musicVolume = 0.15;
  state.settings.sfxEnabled = false;
  state.settings.sfxVolume = 0.25;
  save();
});

await multiPage.reload({ waitUntil: 'domcontentloaded' });
await multiPage.waitForSelector('#title-continue', { timeout: 8000 });
await startNewPlayer(multiPage, '小红', 'misty', async (targetPage) => {
  const cardCount = await targetPage.locator('.textbook-card').count();
  const initialSummary = (await targetPage.locator('#textbook-selection-summary').textContent()) ?? '';
  if (cardCount !== 12 || !initialSummary.includes('人教版PEP') || !initialSummary.includes('1 套')) {
    throw new Error(`Textbook chooser must list all twelve textbooks with the English58 default selected: ${JSON.stringify({ cardCount, initialSummary })}`);
  }
  await targetPage.click('[data-textbook-toggle="e58-rjxx2024"]');
  const emptySummary = (await targetPage.locator('#textbook-selection-summary').textContent()) ?? '';
  if (!emptySummary.includes('尚未选择教材')) {
    throw new Error(`Deselecting every textbook must clear the selection summary: ${JSON.stringify(emptySummary)}`);
  }
  await targetPage.click('#confirm-textbooks');
  await targetPage.waitForSelector('#textbook-selection-error:not([hidden])', { timeout: 4000 });
  const emptyError = (await targetPage.locator('#textbook-selection-error').textContent()) ?? '';
  if (!emptyError.includes('请至少选择一本教材')) {
    throw new Error(`Empty textbook selection must be rejected in the UI: ${JSON.stringify(emptyError)}`);
  }
  await targetPage.click('[data-textbook-toggle="e58-rjxx2024"]');
  await targetPage.click('[data-textbook-toggle="legacy-waiyanshe"]');
  await targetPage.click('[data-main-textbook="e58-rjxx2024"]');
  const selectedSummary = (await targetPage.locator('#textbook-selection-summary').textContent()) ?? '';
  if (!selectedSummary.includes('2 套') || !selectedSummary.includes('主教材：人教版PEP')) {
    throw new Error(`Multi-textbook selection must show the chosen main textbook: ${JSON.stringify(selectedSummary)}`);
  }
});
await waitMultiWorld('真新镇');
const secondPlayer = await multiPage.evaluate(async () => {
  const { listPlayers } = await import('/src/game/core/game-state.ts');
  const { state, audio } = window.__wordPokemon;
  return {
    name: state.playerName,
    character: state.playerCharacter,
    selectedTextbookIds: [...state.selectedTextbookIds],
    mainTextbookId: state.mainTextbookId,
    coins: state.coins,
    pokeballs: state.inventory.pokeballs,
    potions: state.inventory.potions,
    badges: [...state.badges],
    partyCount: state.party.length,
    pcCount: state.pc.length,
    currentMap: state.currentMap,
    visitedMaps: [...state.visitedMaps],
    flags: { ...state.flags },
    wordProgressKeys: Object.keys(state.wordProgress),
    settings: { ...state.settings },
    reducedDataset: document.documentElement.dataset.reducedEffects,
    audio: audio.getDebugState(),
    players: listPlayers().map((player) => ({ id: player.id, name: player.name, character: player.playerCharacter }))
  };
});
if (
  secondPlayer.name !== '小红' ||
  secondPlayer.character !== 'misty' ||
  JSON.stringify(secondPlayer.selectedTextbookIds) !== JSON.stringify(['e58-rjxx2024', 'legacy-waiyanshe']) ||
  secondPlayer.mainTextbookId !== 'e58-rjxx2024' ||
  secondPlayer.coins !== 120 ||
  secondPlayer.pokeballs !== 8 ||
  secondPlayer.potions !== 3 ||
  secondPlayer.badges.length !== 0 ||
  secondPlayer.partyCount !== 0 ||
  secondPlayer.pcCount !== 0 ||
  secondPlayer.currentMap !== 'pallet' ||
  JSON.stringify(secondPlayer.visitedMaps) !== JSON.stringify(['pallet']) ||
  secondPlayer.flags['multi-player-flag'] ||
  secondPlayer.wordProgressKeys.length !== 0 ||
  secondPlayer.settings.reducedEffects !== false ||
  secondPlayer.settings.musicEnabled !== true ||
  Math.abs(secondPlayer.settings.musicVolume - 0.35) > 0.001 ||
  secondPlayer.settings.sfxEnabled !== true ||
  Math.abs(secondPlayer.settings.sfxVolume - 0.55) > 0.001 ||
  secondPlayer.reducedDataset !== 'false' ||
  secondPlayer.audio.enabled !== true ||
  Math.abs(secondPlayer.audio.volume - 0.35) > 0.001 ||
  secondPlayer.audio.sfxEnabled !== true ||
  Math.abs(secondPlayer.audio.sfxVolume - 0.55) > 0.001 ||
  secondPlayer.players.length !== 2 ||
  !secondPlayer.players.some((player) => player.name === '小明' && player.character === 'red') ||
  !secondPlayer.players.some((player) => player.name === '小红' && player.character === 'misty')
) {
  throw new Error(`Second player must start clean without leaking the first player's progress: ${JSON.stringify(secondPlayer)}`);
}

const speechFixture = await multiPage.evaluate(async () => {
  const { makeQuestion } = await import('/src/game/core/quiz-engine.ts');
  const { getTextbookById, getWordById, hasPronunciation } = await import('/src/game/data/textbooks.ts');
  const pronunciation = await import('/src/game/core/pronunciation.ts');

  window.__speechRestore = {
    speechSynthesis: window.speechSynthesis,
    SpeechSynthesisUtterance: window.SpeechSynthesisUtterance,
    Audio: window.Audio
  };
  window.__speechLog = [];
  window.__speechCancels = 0;
  window.__fakeAudioPlays = [];
  window.__fakeAudioInstances = [];

  class FakeUtterance {
    constructor(text) {
      this.text = text;
      this.lang = '';
      this.rate = 1;
      this.pitch = 1;
      this.volume = 1;
      this.voice = null;
      this.onstart = null;
      this.onend = null;
      this.onerror = null;
    }
  }
  const voices = [{
    name: 'Smoke Test English',
    lang: 'en-US',
    localService: true,
    default: true,
    voiceURI: 'smoke-test-en-US'
  }];
  const fakeSynth = {
    paused: false,
    speaking: false,
    getVoices: () => voices,
    addEventListener() {},
    removeEventListener() {},
    resume() { this.paused = false; },
    cancel() { window.__speechCancels += 1; },
    speak(utterance) {
      window.__speechLog.push({
        text: utterance.text,
        lang: utterance.lang,
        rate: utterance.rate,
        pitch: utterance.pitch,
        voice: utterance.voice?.name ?? ''
      });
      utterance.onstart?.();
      window.setTimeout(() => utterance.onend?.(), 0);
    }
  };
  class FakeAudio {
    constructor() {
      this.src = '';
      this.preload = '';
      this.onplaying = null;
      this.onended = null;
      this.onerror = null;
      window.__fakeAudioInstances.push(this);
    }
    play() {
      window.__fakeAudioPlays.push(this.src);
      window.setTimeout(() => this.onplaying?.(), 0);
      return Promise.resolve();
    }
    pause() {}
    removeAttribute(name) {
      if (name === 'src') this.src = '';
    }
    load() {}
  }
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, writable: true, value: fakeSynth });
  Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, writable: true, value: FakeUtterance });
  Object.defineProperty(window, 'Audio', { configurable: true, writable: true, value: FakeAudio });

  const textbook = getTextbookById('e58-rjxx2024');
  const wordIds = [...new Set((textbook?.books ?? []).flatMap((book) => book.wordIds))];
  const words = wordIds.map((id) => getWordById(id)).filter(Boolean);
  const ttsWord = words.find((word) => !pronunciation.pronunciationFileFor(word.id, word.word)) ?? null;
  const reusedWord = words.find((word) =>
    word && !hasPronunciation(word.id) && Boolean(pronunciation.pronunciationFileFor(word.id, word.word))
  ) ?? null;
  if (!ttsWord || !reusedWord) {
    throw new Error('English58 fixture must include both TTS-only and legacy-audio-reused words');
  }
  const ttsListenQuestion = makeQuestion([ttsWord.id], 'listen');
  const reusedListenQuestion = makeQuestion([reusedWord.id], 'listen');
  const battleQuestion = makeQuestion([ttsWord.id], 'meaning');
  window.__speechFixture = {
    ttsWord: { id: ttsWord.id, word: ttsWord.word },
    reusedWord: { id: reusedWord.id, word: reusedWord.word },
    reusedFile: pronunciation.pronunciationFileFor(reusedWord.id, reusedWord.word) ?? '',
    ttsListenKind: ttsListenQuestion.kind,
    reusedListenKind: reusedListenQuestion.kind,
    battleSpeakText: battleQuestion.speakText ?? battleQuestion.word.word
  };
  window.__speechBattleStart = window.__speechLog.length;
  window.__speechBattleResult = null;
  window.__wordPokemon.ui
    .askQuestion(battleQuestion, { mode: 'battle', label: '战斗朗读测试' })
    .then((value) => { window.__speechBattleResult = value; });
  return {
    hasSystemSpeech: pronunciation.hasSystemSpeech(),
    ttsWord: window.__speechFixture.ttsWord,
    reusedWord: window.__speechFixture.reusedWord,
    reusedFile: window.__speechFixture.reusedFile,
    ttsListenKind: window.__speechFixture.ttsListenKind,
    reusedListenKind: window.__speechFixture.reusedListenKind,
    battleSpeakText: window.__speechFixture.battleSpeakText
  };
});
if (
  !speechFixture.hasSystemSpeech ||
  !speechFixture.ttsWord?.id ||
  !speechFixture.reusedWord?.id ||
  !speechFixture.reusedFile ||
  speechFixture.ttsListenKind !== 'listen' ||
  speechFixture.reusedListenKind !== 'listen'
) {
  throw new Error(`New-textbook words must stay listenable with system speech and reused local audio: ${JSON.stringify(speechFixture)}`);
}
await multiPage.waitForSelector('#question-input', { timeout: 5000 });
await multiPage.waitForTimeout(600);
const battleSpeechUi = await multiPage.evaluate(() => ({
  panelClass: document.querySelector('.question-panel')?.className ?? '',
  mode: document.querySelector('.question-panel')?.getAttribute('data-question-mode') ?? '',
  speakerCount: document.querySelectorAll('#question-speaker').length,
  hintEnCount: document.querySelectorAll('.question-hint-en').length,
  speech: window.__speechLog.slice(window.__speechBattleStart)
}));
if (
  !battleSpeechUi.panelClass.includes('kind-meaning') ||
  battleSpeechUi.mode !== 'battle' ||
  battleSpeechUi.speakerCount !== 1 ||
  battleSpeechUi.hintEnCount !== 0 ||
  battleSpeechUi.speech.length !== 1 ||
  battleSpeechUi.speech[0].text !== speechFixture.battleSpeakText ||
  battleSpeechUi.speech[0].lang !== 'en-US' ||
  battleSpeechUi.speech[0].voice !== 'Smoke Test English' ||
  Math.abs(battleSpeechUi.speech[0].rate - 0.82) > 0.001 ||
  Math.abs(battleSpeechUi.speech[0].pitch - 1.04) > 0.001
) {
  throw new Error(`Battle questions must auto-play system speech for new-textbook words: ${JSON.stringify(battleSpeechUi)}`);
}
await multiPage.locator('#question-input').fill('zzzz-not-the-answer');
await multiPage.locator('#question-input').press('Enter');
await multiPage.waitForSelector('.question-feedback.show', { timeout: 5000 });
await multiPage.waitForTimeout(350);
const battleFeedbackSpeech = await multiPage.evaluate(() => ({
  feedbackSpeakerCount: document.querySelectorAll('.feedback-speaker').length,
  speech: window.__speechLog.slice(window.__speechBattleStart)
}));
if (
  battleFeedbackSpeech.feedbackSpeakerCount !== 1 ||
  battleFeedbackSpeech.speech.length !== 2 ||
  battleFeedbackSpeech.speech[1].text !== speechFixture.battleSpeakText
) {
  throw new Error(`Battle feedback must replay the word pronunciation: ${JSON.stringify(battleFeedbackSpeech)}`);
}
await multiPage.click('#question-continue');
await multiPage.waitForFunction(() => window.__speechBattleResult !== null, null, { timeout: 4000 });

const reusedSpeechFixture = await multiPage.evaluate(async () => {
  const { makeQuestion } = await import('/src/game/core/quiz-engine.ts');
  const fixture = window.__speechFixture;
  const question = makeQuestion([fixture.reusedWord.id], 'meaning');
  window.__speechCatchQuestion = question;
  window.__speechCatchResult = null;
  window.__speechCatchSpeechStart = window.__speechLog.length;
  window.__speechCatchAudioStart = window.__fakeAudioPlays.length;
  window.__wordPokemon.ui
    .askQuestion(question, { mode: 'catch', label: '收服朗读测试' })
    .then((value) => { window.__speechCatchResult = value; });
  return { speakText: question.speakText ?? question.word.word };
});
await multiPage.waitForSelector('#question-input', { timeout: 5000 });
await multiPage.waitForTimeout(600);
const reusedSpeechUi = await multiPage.evaluate(() => ({
  mode: document.querySelector('.question-panel')?.getAttribute('data-question-mode') ?? '',
  speakerCount: document.querySelectorAll('#question-speaker').length,
  audioPlays: window.__fakeAudioPlays.slice(window.__speechCatchAudioStart),
  speech: window.__speechLog.slice(window.__speechCatchSpeechStart)
}));
if (
  reusedSpeechUi.mode !== 'catch' ||
  reusedSpeechUi.speakerCount !== 1 ||
  reusedSpeechUi.speech.length !== 0 ||
  reusedSpeechUi.audioPlays.length !== 1 ||
  !reusedSpeechUi.audioPlays[0].endsWith(speechFixture.reusedFile)
) {
  throw new Error(`Catch questions must prefer reused legacy audio over system speech: ${JSON.stringify({ reusedSpeechUi, speaker: reusedSpeechFixture })}`);
}
await multiPage.locator('#question-input').fill('zzzz-not-the-answer');
await multiPage.locator('#question-input').press('Enter');
await multiPage.waitForSelector('.question-feedback.show', { timeout: 5000 });
await multiPage.waitForTimeout(350);
const reusedFeedback = await multiPage.evaluate(() => ({
  feedbackSpeakerCount: document.querySelectorAll('.feedback-speaker').length,
  audioPlays: window.__fakeAudioPlays.slice(window.__speechCatchAudioStart),
  speech: window.__speechLog.slice(window.__speechCatchSpeechStart)
}));
if (
  reusedFeedback.feedbackSpeakerCount !== 1 ||
  reusedFeedback.audioPlays.length !== 2 ||
  reusedFeedback.speech.length !== 0
) {
  throw new Error(`Catch feedback must replay reused local audio without system speech: ${JSON.stringify(reusedFeedback)}`);
}
await multiPage.click('#question-continue');
await multiPage.waitForFunction(() => window.__speechCatchResult !== null, null, { timeout: 4000 });
await multiPage.evaluate(() => {
  window.__fakeAudioInstances.at(-1)?.onended?.();
});

const unavailableSpeechFixture = await multiPage.evaluate(async () => {
  const { makeQuestion } = await import('/src/game/core/quiz-engine.ts');
  const pronunciation = await import('/src/game/core/pronunciation.ts');
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, writable: true, value: undefined });
  Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, writable: true, value: undefined });
  const fixture = window.__speechFixture;
  const degradedQuestion = makeQuestion([fixture.ttsWord.id], 'listen');
  const reusedQuestion = makeQuestion([fixture.reusedWord.id], 'listen');
  window.__speechUnavailableResult = null;
  window.__speechUnavailableSpeechStart = window.__speechLog.length;
  window.__wordPokemon.ui
    .askQuestion(degradedQuestion, { mode: 'battle', label: '无系统语音测试' })
    .then((value) => { window.__speechUnavailableResult = value; });
  return {
    hasSystemSpeech: pronunciation.hasSystemSpeech(),
    degradedKind: degradedQuestion.kind,
    degradedAnswer: degradedQuestion.answer,
    reusedKind: reusedQuestion.kind,
    hasHintEn: Boolean(degradedQuestion.hintEn),
    ttsWord: fixture.ttsWord.word,
    reusedWord: fixture.reusedWord.word,
    speechBaseline: window.__speechUnavailableSpeechStart
  };
});
if (
  unavailableSpeechFixture.hasSystemSpeech ||
  unavailableSpeechFixture.degradedKind !== 'meaning' ||
  unavailableSpeechFixture.reusedKind !== 'listen' ||
  unavailableSpeechFixture.hasHintEn ||
  !unavailableSpeechFixture.ttsWord ||
  !unavailableSpeechFixture.reusedWord
) {
  throw new Error(`Listen questions must only degrade when neither local nor system speech is available: ${JSON.stringify(unavailableSpeechFixture)}`);
}
await multiPage.waitForSelector('#question-input', { timeout: 5000 });
const unavailableQuestionUi = await multiPage.evaluate(() => ({
  panelClass: document.querySelector('.question-panel')?.className ?? '',
  hintEnCount: document.querySelectorAll('.question-hint-en').length,
  speakerCount: document.querySelectorAll('#question-speaker').length,
  speech: window.__speechLog.slice(window.__speechUnavailableSpeechStart)
}));
if (
  !unavailableQuestionUi.panelClass.includes('kind-meaning') ||
  unavailableQuestionUi.hintEnCount !== 0 ||
  unavailableQuestionUi.speakerCount !== 0 ||
  unavailableQuestionUi.speech.length !== 0
) {
  throw new Error(`Questions without any speech source must hide playback and English clues: ${JSON.stringify(unavailableQuestionUi)}`);
}
await multiPage.locator('#question-input').fill('zzzz-not-the-answer');
await multiPage.locator('#question-input').press('Enter');
await multiPage.waitForSelector('.question-feedback.show', { timeout: 5000 });
await multiPage.waitForTimeout(350);
const unavailableFeedback = await multiPage.evaluate(() => ({
  feedbackSpeakerCount: document.querySelectorAll('.feedback-speaker').length,
  speechCount: window.__speechLog.length,
  failureToasts: [...document.querySelectorAll('#toast-layer .game-toast')]
    .map((toast) => toast.textContent ?? '')
    .filter((text) => text.includes('发音播放失败') || text.includes('朗读失败'))
}));
if (
  unavailableFeedback.feedbackSpeakerCount !== 0 ||
  unavailableFeedback.speechCount !== unavailableSpeechFixture.speechBaseline ||
  unavailableFeedback.failureToasts.length > 0
) {
  throw new Error(`Questions with no speech source must fail silently: ${JSON.stringify(unavailableFeedback)}`);
}
await multiPage.click('#question-continue');
await multiPage.waitForFunction(() => window.__speechUnavailableResult !== null, null, { timeout: 4000 });

await multiPage.click('[data-menu="dex"]');
await multiPage.waitForSelector('.comic-modal .dex-card', { timeout: 5000 });
const unavailableDex = await multiPage.evaluate(() => {
  const cards = [...document.querySelectorAll('.dex-card[data-has-audio="false"]')];
  const firstCard = cards[0];
  return {
    noAudioCount: cards.length,
    firstHasSpeak: firstCard ? Boolean(firstCard.querySelector('.dex-speak')) : null,
    firstHasNoAudio: firstCard ? Boolean(firstCard.querySelector('.dex-no-audio')) : null,
    speakableCount: document.querySelectorAll('.dex-card[data-has-audio="true"] .dex-speak').length,
    sections: [...document.querySelectorAll('.dex-book')].map((section) => section.getAttribute('data-dex-textbook')),
    summary: document.querySelector('.comic-modal .modal-subtitle')?.textContent?.trim() ?? '',
    speechCount: window.__speechLog.length
  };
});
if (
  unavailableDex.noAudioCount === 0 ||
  unavailableDex.firstHasSpeak !== false ||
  unavailableDex.firstHasNoAudio !== true ||
  unavailableDex.speakableCount === 0 ||
  !unavailableDex.sections.includes('legacy-waiyanshe') ||
  !unavailableDex.sections.includes('e58-rjxx2024') ||
  !unavailableDex.summary.includes('2 套教材') ||
  !unavailableDex.summary.includes('人教版PEP')
) {
  throw new Error(`Dex must list both textbooks, keep bundled audio available, and mark silent words: ${JSON.stringify(unavailableDex)}`);
}
await multiPage.locator('.dex-card[data-has-audio="false"]').first().click();
await multiPage.waitForTimeout(350);
const unavailableDexClick = await multiPage.evaluate(() => ({
  speechCount: window.__speechLog.length,
  failureToasts: [...document.querySelectorAll('#toast-layer .game-toast')]
    .map((toast) => toast.textContent ?? '')
    .filter((text) => text.includes('发音播放失败') || text.includes('朗读失败'))
}));
if (unavailableDexClick.speechCount !== unavailableDex.speechCount || unavailableDexClick.failureToasts.length > 0) {
  throw new Error(`Clicking a silent word must not call speech or show a failure toast: ${JSON.stringify(unavailableDexClick)}`);
}
await multiPage.keyboard.press('Escape');
await multiPage.waitForFunction(() => !document.querySelector('.comic-modal'), null, { timeout: 4000 });
await multiPage.evaluate(() => {
  const restore = window.__speechRestore;
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, writable: true, value: restore.speechSynthesis });
  Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, writable: true, value: restore.SpeechSynthesisUtterance });
  Object.defineProperty(window, 'Audio', { configurable: true, writable: true, value: restore.Audio });
  delete window.__speechRestore;
  delete window.__speechFixture;
  delete window.__speechLog;
  delete window.__speechCancels;
  delete window.__fakeAudioPlays;
  delete window.__fakeAudioInstances;
  delete window.__speechBattleStart;
  delete window.__speechBattleResult;
  delete window.__speechCatchQuestion;
  delete window.__speechCatchResult;
  delete window.__speechCatchSpeechStart;
  delete window.__speechCatchAudioStart;
  delete window.__speechUnavailableResult;
  delete window.__speechUnavailableSpeechStart;
});

await multiPage.reload({ waitUntil: 'domcontentloaded' });
await multiPage.waitForSelector('#title-continue', { timeout: 8000 });
await multiPage.click('#title-continue');
await multiPage.waitForSelector('.player-profile-card', { timeout: 6000 });
const profiles = await multiPage.evaluate(() => [...document.querySelectorAll('.player-profile-card')].map((card) => ({
  id: card.getAttribute('data-player-id') ?? '',
  name: card.getAttribute('data-player-name') ?? '',
  text: (card.textContent ?? '').replace(/\s+/g, ' ').trim()
})));
const xiaomingProfile = profiles.find((profile) => profile.name === '小明');
const xiaohongProfile = profiles.find((profile) => profile.name === '小红');
if (
  profiles.length !== 2 ||
  !xiaomingProfile ||
  !xiaohongProfile ||
  xiaomingProfile.id === xiaohongProfile.id ||
  !xiaomingProfile.text.includes('1 号道路') ||
  !xiaomingProfile.text.includes('1 枚徽章') ||
  !xiaomingProfile.text.includes('1 只同行宝可梦') ||
  !xiaomingProfile.text.includes('1 个已掌握单词') ||
  !xiaohongProfile.text.includes('真新镇') ||
  !xiaohongProfile.text.includes('0 枚徽章') ||
  !xiaohongProfile.text.includes('0 只同行宝可梦') ||
  !xiaohongProfile.text.includes('0 个已掌握单词')
) {
  throw new Error(`Continue player list did not show separate progress summaries: ${JSON.stringify(profiles)}`);
}

await multiPage.locator('.player-profile-card[data-player-name="小明"]').click();
await waitMultiWorld('1 号道路');
const restoredXiaoming = await multiPage.evaluate(async (xiaomingId) => {
  const { getActiveSaveKey, playerSaveKey, PLAYERS_KEY } = await import('/src/game/core/save-system.ts');
  const { getSelectedWordIds } = await import('/src/game/data/textbooks.ts');
  const activeKey = getActiveSaveKey();
  const saved = JSON.parse(localStorage.getItem(activeKey) ?? '{}');
  const { state, audio } = window.__wordPokemon;
  const expectedWordId = getSelectedWordIds({
    selectedTextbookIds: ['e58-rjxx2024'],
    mainTextbookId: 'e58-rjxx2024'
  })[0];
  const index = JSON.parse(localStorage.getItem(PLAYERS_KEY) ?? '{}');
  return {
    activeKey,
    savedName: saved.playerName,
    name: state.playerName,
    character: state.playerCharacter,
    selectedTextbookIds: [...state.selectedTextbookIds],
    mainTextbookId: state.mainTextbookId,
    savedTextbookIds: saved.selectedTextbookIds ?? [],
    savedMainTextbookId: saved.mainTextbookId,
    coins: state.coins,
    pokeballs: state.inventory.pokeballs,
    potions: state.inventory.potions,
    badges: [...state.badges],
    party: state.party.map((pokemon) => ({ speciesId: pokemon.speciesId, level: pokemon.level })),
    currentMap: state.currentMap,
    visitedMaps: [...state.visitedMaps],
    flag: state.flags['multi-player-flag'] === true,
    mastery: expectedWordId ? state.wordProgress[expectedWordId]?.mastery ?? 0 : 0,
    settings: { ...state.settings },
    reducedDataset: document.documentElement.dataset.reducedEffects,
    audio: audio.getDebugState(),
    savedCoins: saved.coins,
    savedParty: saved.party?.map((pokemon) => pokemon.speciesId) ?? [],
    playerKeys: Object.keys(localStorage)
      .filter((key) => key.startsWith('word-pokemon-save-v1:player:') && !key.endsWith('-backup')),
    activePlayerId: index.activeId,
    indexPlayerCount: index.players?.length ?? 0,
    legacySave: localStorage.getItem('word-pokemon-save-v1'),
    xiaomingKey: playerSaveKey(xiaomingId)
  };
}, xiaomingProfile.id);
if (
  !restoredXiaoming.activeKey.startsWith('word-pokemon-save-v1:player:') ||
  !restoredXiaoming.activeKey.endsWith(xiaomingProfile.id) ||
  restoredXiaoming.activeKey !== restoredXiaoming.xiaomingKey ||
  restoredXiaoming.savedName !== '小明' ||
  restoredXiaoming.name !== '小明' ||
  restoredXiaoming.character !== 'red' ||
  JSON.stringify(restoredXiaoming.selectedTextbookIds) !== JSON.stringify(['e58-rjxx2024']) ||
  restoredXiaoming.mainTextbookId !== 'e58-rjxx2024' ||
  JSON.stringify(restoredXiaoming.savedTextbookIds) !== JSON.stringify(['e58-rjxx2024']) ||
  restoredXiaoming.savedMainTextbookId !== 'e58-rjxx2024' ||
  restoredXiaoming.coins !== 777 ||
  restoredXiaoming.pokeballs !== 11 ||
  restoredXiaoming.potions !== 6 ||
  JSON.stringify(restoredXiaoming.badges) !== JSON.stringify(['boulder']) ||
  restoredXiaoming.party.length !== 1 ||
  restoredXiaoming.party[0].speciesId !== 'pikachu' ||
  restoredXiaoming.party[0].level !== 12 ||
  restoredXiaoming.currentMap !== 'route1' ||
  !restoredXiaoming.visitedMaps.includes('route1') ||
  !restoredXiaoming.flag ||
  restoredXiaoming.mastery !== 3 ||
  restoredXiaoming.settings.reducedEffects !== true ||
  restoredXiaoming.settings.musicEnabled !== false ||
  Math.abs(restoredXiaoming.settings.musicVolume - 0.15) > 0.001 ||
  restoredXiaoming.settings.sfxEnabled !== false ||
  Math.abs(restoredXiaoming.settings.sfxVolume - 0.25) > 0.001 ||
  restoredXiaoming.reducedDataset !== 'true' ||
  restoredXiaoming.audio.enabled !== false ||
  Math.abs(restoredXiaoming.audio.volume - 0.15) > 0.001 ||
  restoredXiaoming.audio.sfxEnabled !== false ||
  Math.abs(restoredXiaoming.audio.sfxVolume - 0.25) > 0.001 ||
  restoredXiaoming.savedCoins !== 777 ||
  JSON.stringify(restoredXiaoming.savedParty) !== JSON.stringify(['pikachu']) ||
  restoredXiaoming.playerKeys.length !== 2 ||
  restoredXiaoming.indexPlayerCount !== 2 ||
  restoredXiaoming.activePlayerId !== xiaomingProfile.id ||
  restoredXiaoming.legacySave !== null
) {
  throw new Error(`Selecting the first player must restore all isolated progress and settings: ${JSON.stringify(restoredXiaoming)}`);
}

await multiPage.reload({ waitUntil: 'domcontentloaded' });
await multiPage.waitForSelector('#title-continue', { timeout: 8000 });
await continuePlayer(multiPage, '小红');
await waitMultiWorld('真新镇');
const restoredXiaohong = await multiPage.evaluate(async ({ xiaomingId, xiaohongId }) => {
  const { getActiveSaveKey, playerSaveKey, PLAYERS_KEY } = await import('/src/game/core/save-system.ts');
  const activeKey = getActiveSaveKey();
  const xiaomingStored = JSON.parse(localStorage.getItem(playerSaveKey(xiaomingId)) ?? '{}');
  const { state, audio } = window.__wordPokemon;
  const index = JSON.parse(localStorage.getItem(PLAYERS_KEY) ?? '{}');
  return {
    activeKey,
    xiaohongKey: playerSaveKey(xiaohongId),
    name: state.playerName,
    character: state.playerCharacter,
    selectedTextbookIds: [...state.selectedTextbookIds],
    mainTextbookId: state.mainTextbookId,
    coins: state.coins,
    pokeballs: state.inventory.pokeballs,
    partyCount: state.party.length,
    currentMap: state.currentMap,
    flag: Boolean(state.flags['multi-player-flag']),
    wordProgressKeys: Object.keys(state.wordProgress),
    settings: { ...state.settings },
    reducedDataset: document.documentElement.dataset.reducedEffects,
    audio: audio.getDebugState(),
    xiaomingCoins: xiaomingStored.coins,
    xiaomingParty: xiaomingStored.party?.map((pokemon) => pokemon.speciesId) ?? [],
    xiaomingFlag: xiaomingStored.flags?.['multi-player-flag'] === true,
    xiaomingTextbookIds: xiaomingStored.selectedTextbookIds ?? [],
    xiaomingMainTextbookId: xiaomingStored.mainTextbookId,
    activePlayerId: index.activeId
  };
}, { xiaomingId: xiaomingProfile.id, xiaohongId: xiaohongProfile.id });
if (
  restoredXiaohong.activeKey !== restoredXiaohong.xiaohongKey ||
  restoredXiaohong.name !== '小红' ||
  restoredXiaohong.character !== 'misty' ||
  JSON.stringify(restoredXiaohong.selectedTextbookIds) !== JSON.stringify(['e58-rjxx2024', 'legacy-waiyanshe']) ||
  restoredXiaohong.mainTextbookId !== 'e58-rjxx2024' ||
  restoredXiaohong.coins !== 120 ||
  restoredXiaohong.pokeballs !== 8 ||
  restoredXiaohong.partyCount !== 0 ||
  restoredXiaohong.currentMap !== 'pallet' ||
  restoredXiaohong.flag ||
  restoredXiaohong.wordProgressKeys.length !== 0 ||
  restoredXiaohong.settings.reducedEffects !== false ||
  restoredXiaohong.settings.musicEnabled !== true ||
  Math.abs(restoredXiaohong.settings.musicVolume - 0.35) > 0.001 ||
  restoredXiaohong.settings.sfxEnabled !== true ||
  Math.abs(restoredXiaohong.settings.sfxVolume - 0.55) > 0.001 ||
  restoredXiaohong.reducedDataset !== 'false' ||
  restoredXiaohong.audio.enabled !== true ||
  Math.abs(restoredXiaohong.audio.volume - 0.35) > 0.001 ||
  restoredXiaohong.audio.sfxEnabled !== true ||
  Math.abs(restoredXiaohong.audio.sfxVolume - 0.55) > 0.001 ||
  restoredXiaohong.xiaomingCoins !== 777 ||
  JSON.stringify(restoredXiaohong.xiaomingParty) !== JSON.stringify(['pikachu']) ||
  !restoredXiaohong.xiaomingFlag ||
  JSON.stringify(restoredXiaohong.xiaomingTextbookIds) !== JSON.stringify(['e58-rjxx2024']) ||
  restoredXiaohong.xiaomingMainTextbookId !== 'e58-rjxx2024' ||
  restoredXiaohong.activePlayerId !== xiaohongProfile.id
) {
  throw new Error(`Selecting the second player must restore clean progress without touching the first player: ${JSON.stringify(restoredXiaohong)}`);
}

await multiPage.reload({ waitUntil: 'domcontentloaded' });
await multiPage.waitForSelector('#title-continue', { timeout: 8000 });
await multiPage.click('#title-new');
await multiPage.waitForSelector('#player-name-input', { timeout: 6000 });
await multiPage.locator('#player-name-input').fill('  小明  ');
await multiPage.click('#confirm-player-name');
await multiPage.waitForFunction(
  () => {
    const error = document.querySelector('#player-name-error');
    return Boolean(error && !error.hidden && (error.textContent ?? '').includes('已经被使用'));
  },
  null,
  { timeout: 4000 }
);
const duplicateName = await multiPage.evaluate(() => ({
  error: document.querySelector('#player-name-error')?.textContent ?? '',
  heroCards: document.querySelectorAll('.hero-card').length
}));
if (!duplicateName.error.includes('已经被使用') || duplicateName.heroCards !== 0) {
  throw new Error(`Duplicate player names must be rejected after trimming: ${JSON.stringify(duplicateName)}`);
}
await multiContext.close();

const fallbackPage = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await fallbackPage.route('**/q-portraits/*.png', (route) => route.abort());
await fallbackPage.route('**/q-portraits-back/*.png', (route) => route.abort());
await fallbackPage.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
await fallbackPage.waitForFunction(
  () => window.__wordPokemon?.game?.scene.isActive('TitleScene') && window.__wordPokemon.game.textures.exists('trainer_red'),
  null,
  { timeout: 12000 }
);
const fallbackPortraits = await fallbackPage.evaluate(async () => {
  const { TRAINER_PORTRAIT_KEYS } = await import('/src/game/art/trainer-art.ts');
  const textures = window.__wordPokemon.game.textures;
  return TRAINER_PORTRAIT_KEYS.map((key) => {
    const source = textures.exists(key) ? textures.get(key).getSourceImage() : null;
    return {
      key,
      exists: Boolean(source),
      tagName: source?.tagName ?? '',
      width: source?.width ?? 0,
      height: source?.height ?? 0
    };
  });
});
const fallbackAtlases = await fallbackPage.evaluate(async () => {
  const { CHARACTER_TEXTURE_KEYS } = await import('/src/game/art/character-art.ts');
  const textures = window.__wordPokemon.game.textures;
  return CHARACTER_TEXTURE_KEYS.map((key) => {
    if (!textures.exists(key)) return { key, exists: false };
    const texture = textures.get(key);
    const source = texture.getSourceImage();
    return {
      key,
      exists: true,
      width: source?.width ?? 0,
      height: source?.height ?? 0,
      numericFrames: texture.getFrameNames().filter((name) => /^\d+$/.test(name)).length,
      sourcePortrait: texture.customData?.sourcePortrait ?? null,
      usesQPortrait: texture.customData?.usesQPortrait === true,
      backSourcePortrait: texture.customData?.backSourcePortrait ?? null,
      usesQBackPortrait: texture.customData?.usesQBackPortrait === true
    };
  });
});
const fallbackBackTextures = await fallbackPage.evaluate(async () => {
  const { TRAINER_BACK_PORTRAIT_KEYS, trainerBackPortraitTextureKey } = await import('/src/game/art/trainer-art.ts');
  const textures = window.__wordPokemon.game.textures;
  return TRAINER_BACK_PORTRAIT_KEYS.filter((key) => textures.exists(trainerBackPortraitTextureKey(key)));
});
await fallbackPage.close();
if (
  fallbackPortraits.length !== 14 ||
  fallbackPortraits.some((portrait) =>
    !portrait.exists || portrait.tagName !== 'CANVAS' || portrait.width !== 640 || portrait.height !== 800
  )
) {
  throw new Error(`Missing static trainer portraits must fall back to 640x800 Canvas textures: ${JSON.stringify(fallbackPortraits)}`);
}
if (fallbackBackTextures.length !== 0) {
  throw new Error(`Missing static back portraits must not register textures: ${JSON.stringify(fallbackBackTextures)}`);
}
if (
  fallbackAtlases.length !== 15 ||
  fallbackAtlases.some((atlas) =>
    !atlas.exists ||
    atlas.width !== 1152 ||
    atlas.height !== 192 ||
    atlas.numericFrames !== 9 ||
    atlas.usesQPortrait ||
    atlas.sourcePortrait !== null ||
    atlas.usesQBackPortrait ||
    atlas.backSourcePortrait !== null
  )
) {
  throw new Error(`Missing static Q portraits must keep the 9-frame procedural exploration fallback: ${JSON.stringify(fallbackAtlases)}`);
}

const backFallbackPage = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await backFallbackPage.route('**/q-portraits-back/*.png', (route) => route.abort());
await backFallbackPage.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
await backFallbackPage.waitForFunction(
  () => window.__wordPokemon?.game?.scene.isActive('TitleScene') && window.__wordPokemon.game.textures.exists('trainer_red'),
  null,
  { timeout: 12000 }
);
const backFallback = await backFallbackPage.evaluate(async () => {
  const { TRAINER_PORTRAIT_KEYS, TRAINER_BACK_PORTRAIT_KEYS, trainerBackPortraitTextureKey } = await import('/src/game/art/trainer-art.ts');
  const {
    CHARACTER_TEXTURE_KEYS,
    CHARACTER_PORTRAIT_BY_KEY,
    CHARACTER_FRAME_WIDTH,
    CHARACTER_FRAME_HEIGHT,
    CHARACTER_BASELINE_Y
  } = await import('/src/game/art/character-art.ts');
  const chibi = await import('/src/game/art/chibi-art.ts');
  const textures = window.__wordPokemon.game.textures;
  const frontPortraits = TRAINER_PORTRAIT_KEYS.map((key) => {
    const source = textures.exists(key) ? textures.get(key).getSourceImage() : null;
    return {
      key,
      tagName: source?.tagName ?? '',
      width: source?.naturalWidth ?? source?.width ?? 0,
      height: source?.naturalHeight ?? source?.height ?? 0
    };
  });
  const backTextures = TRAINER_BACK_PORTRAIT_KEYS.map((key) => {
    const textureKey = trainerBackPortraitTextureKey(key);
    return { key, textureKey, exists: textures.exists(textureKey) };
  });
  const referenceCanvas = document.createElement('canvas');
  referenceCanvas.width = CHARACTER_FRAME_WIDTH;
  referenceCanvas.height = CHARACTER_FRAME_HEIGHT;
  const referenceContext = referenceCanvas.getContext('2d');
  const drawBackReference = (key, pose) => {
    referenceContext.clearRect(0, 0, CHARACTER_FRAME_WIDTH, CHARACTER_FRAME_HEIGHT);
    referenceContext.save();
    referenceContext.translate(CHARACTER_FRAME_WIDTH / 2, CHARACTER_BASELINE_Y);
    chibi.drawChibiSprite(referenceContext, chibi.resolveChibiLook(key), 'back', pose);
    referenceContext.restore();
    return referenceContext.getImageData(0, 0, CHARACTER_FRAME_WIDTH, CHARACTER_FRAME_HEIGHT).data;
  };
  const compareVisiblePixels = (first, second) => {
    let changed = 0;
    let visible = 0;
    for (let index = 0; index < first.length; index += 4) {
      const firstVisible = first[index + 3] >= 64;
      const secondVisible = second[index + 3] >= 64;
      if (firstVisible || secondVisible) visible += 1;
      if (firstVisible !== secondVisible) {
        changed += 1;
        continue;
      }
      if (
        firstVisible &&
        Math.max(
          Math.abs(first[index] - second[index]),
          Math.abs(first[index + 1] - second[index + 1]),
          Math.abs(first[index + 2] - second[index + 2])
        ) > 32
      ) {
        changed += 1;
      }
    }
    return Math.round((changed / Math.max(1, visible)) * 10000) / 100;
  };
  const atlases = CHARACTER_TEXTURE_KEYS.map((key) => {
    const texture = textures.get(key);
    const context = texture.getSourceImage().getContext('2d');
    const backReferences = [[1, 'idle'], [5, 'stepA'], [6, 'stepB']].map(([frame, pose]) => {
      const pixels = context.getImageData(
        frame * CHARACTER_FRAME_WIDTH,
        0,
        CHARACTER_FRAME_WIDTH,
        CHARACTER_FRAME_HEIGHT
      ).data;
      return compareVisiblePixels(pixels, drawBackReference(key, pose));
    });
    return {
      key,
      sourcePortrait: texture.customData?.sourcePortrait ?? null,
      expectedPortrait: CHARACTER_PORTRAIT_BY_KEY[key],
      usesQPortrait: texture.customData?.usesQPortrait === true,
      backSourcePortrait: texture.customData?.backSourcePortrait ?? null,
      usesQBackPortrait: texture.customData?.usesQBackPortrait === true,
      backReferences
    };
  });
  return { frontPortraits, backTextures, atlases };
});
await backFallbackPage.close();
if (
  backFallback.frontPortraits.length !== 14 ||
  backFallback.frontPortraits.some((portrait) =>
    portrait.tagName !== 'IMG' || portrait.width !== 640 || portrait.height !== 800
  ) ||
  backFallback.backTextures.some((texture) => texture.exists)
) {
  throw new Error(`Missing back portraits must keep front Q-style trainer images loaded: ${JSON.stringify(backFallback)}`);
}
if (
  backFallback.atlases.length !== 15 ||
  backFallback.atlases.some((atlas) =>
    !atlas.usesQPortrait ||
    atlas.sourcePortrait !== atlas.expectedPortrait ||
    atlas.usesQBackPortrait ||
    atlas.backSourcePortrait !== null ||
    atlas.backReferences.length !== 3 ||
    atlas.backReferences.some((match) => match > 0.2)
  )
) {
  throw new Error(`Missing back portraits must fall back to procedural back views while keeping Q-style fronts: ${JSON.stringify(backFallback)}`);
}

if (errors.length > 0) throw new Error(errors.join('\n'));
console.log('OK: mainline gates, layered grass walk, typed answers, visible wild spawns, pokeball-only catch, trainer team battles, party XP, city center/mart facilities, Center coin training and free healing, controlled world-map travel, map-scene music, music/SFX settings, settings/overlay stack, multi-textbook selection with main-textbook priority, no-audio question and dex degradation, textbook-isolated multi-player saves, save migration/backup recovery, Mt. Moon dungeon boss, rare encounters, Mewtwo altar catch and persistence');
await browser.close();
