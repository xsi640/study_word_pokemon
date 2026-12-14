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
  await page.waitForSelector('#question-input', { timeout: 5000 });
  const fillHint = (await page.locator('.question-fill-hint').textContent()) ?? '';
  if (!fillHint.includes('填空')) throw new Error('Fill-in-the-blank hint is missing');
  const hint = (await page.locator('.question-hint').textContent()) ?? '';
  const hintEn = (await page.locator('.question-hint-en').textContent()) ?? '';
  if (!hint.includes('提示') || !hintEn.includes('English clue:')) {
    throw new Error('Question hints must include both Chinese guidance and an English clue');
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

await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
await wait(1800);
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: 'domcontentloaded' });
await wait(1800);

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
  lab: 'indoor',
  centerViridian: 'indoor',
  centerPewter: 'indoor',
  gym: 'gym'
};
const mapMusicMismatch = Object.entries(expectedMapMusic).filter(([mapId, track]) => mapMusicTracks[mapId] !== track);
if (mapMusicMismatch.length > 0 || Object.keys(mapMusicTracks).length !== Object.keys(expectedMapMusic).length) {
  throw new Error('Map-scene music mapping is wrong: ' + JSON.stringify(mapMusicTracks));
}

const musicArchitecture = await page.evaluate(async () => {
  const { TRACKS, parseTrackBars } = await import('/src/game/core/audio-tracks.ts');
  return Object.entries(TRACKS).map(([id, definition]) => {
    const parsed = parseTrackBars(definition);
    return {
      id,
      bpm: definition.bpm,
      timbre: definition.leadTimbre,
      bassStyle: definition.bassStyle,
      arpMode: definition.arpMode,
      steps: parsed.steps,
      barCounts: [
        definition.bars.lead.length,
        definition.bars.pad.length,
        definition.bars.bass.length,
        definition.bars.drums.length
      ],
      layerCounts: [parsed.lead.size, parsed.pad.size, parsed.bass.size, parsed.drums.size]
    };
  });
});
if (
  musicArchitecture.length !== 8 ||
  musicArchitecture.some((track) =>
    track.steps !== 128 ||
    track.barCounts.some((count) => count !== 8) ||
    track.layerCounts.some((count) => count === 0)
  ) ||
  new Set(musicArchitecture.map((track) => track.bpm)).size !== 8 ||
  new Set(musicArchitecture.map((track) => `${track.timbre}-${track.bassStyle}-${track.arpMode}`)).size < 6
) {
  throw new Error(`Modern music architecture is incomplete: ${JSON.stringify(musicArchitecture)}`);
}

const curriculum = await page.evaluate(async () => {
  const vocab = await import('/src/game/data/vocabulary.ts');
  const chapters = await import('/src/game/data/chapters.ts');
  const engine = await import('/src/game/core/quiz-engine.ts');
  const definitions = await import('/src/game/data/definitions.ts');
  const species = await import('/src/game/data/species.ts');
  const battleEffects = await import('/src/game/scenes/battle-effects/core.ts');
  const { MAPS, MAP_ORDER } = await import('/src/game/data/maps.ts');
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
  const expectedPools = {
    route1: vocab.idsForModules(3, '上', [1]),
    'route1-meadow': vocab.idsForModules(3, '上', [1]),
    'route1-grove': vocab.idsForModules(3, '上', [1]),
    'route1-hill': vocab.idsForModules(3, '上', [1]),
    'route1-north': vocab.idsForModules(3, '上', [1]),
    viridian: vocab.idsForModules(3, '上', [2]),
    route2: vocab.idsForModules(3, '上', [3]),
    'route2-grove': vocab.idsForModules(3, '上', [3]),
    cave: vocab.idsForModules(3, '上', [4]),
    forest: vocab.idsForModules(3, '上', [5]),
    'forest-deep': vocab.idsForModules(3, '上', [5]),
    'forest-north': vocab.idsForModules(3, '上', [5]),
    pewter: vocab.idsForModules(3, '上', [6, 7, 8]),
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
  const gymTrainerFlags = MAPS.gym.npcs
    .filter((npc) => npc.setFlag?.startsWith('gymTrainer'))
    .map((npc) => npc.setFlag);
  const expectedMapOrder = [
    'pallet', 'lab',
    'route1', 'route1-meadow', 'route1-grove', 'route1-hill', 'route1-north',
    'viridian', 'centerViridian',
    'route2', 'route2-grove',
    'forest', 'forest-deep', 'forest-north',
    'cave',
    'pewter', 'centerPewter', 'gym'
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
  const chapterPoolsMatch = Object.keys(chapters.CHAPTER_ONE_MAP_MODULES)
    .every((mapId) => JSON.stringify(chapters.wordPoolForMap(mapId)) === JSON.stringify(MAPS[mapId].wordPool));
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
    chapterSummary,
    chapterPoolsMatch,
    route1WordSource,
    rocketWordModules: rocketNpc?.wordModules ?? [],
    signatureEffectsUsed,
    signatureEffectsResolve,
    emptyPoolError,
    mapOrderMatches: JSON.stringify(MAP_ORDER) === JSON.stringify(expectedMapOrder),
    routeChains: {
      route1: route1Chain.length >= 5 && chainConnected(route1Chain),
      route2: route2Chain.length >= 5 && chainConnected(route2Chain)
    },
    definitionsComplete,
    definitionCount,
    movesHaveEffects,
    moveEffectCount,
    quizHints,
    spellingCoverage,
    spellingMaskCount: spellingMasks.length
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
if (!curriculum.mapOrderMatches) throw new Error('Map order must include every expanded scene');
if (Object.values(curriculum.routeChains).some((passed) => !passed)) {
  throw new Error(`Both town routes must contain at least 5 connected scenes: ${JSON.stringify(curriculum.routeChains)}`);
}
if (!curriculum.definitionsComplete || curriculum.definitionCount !== 677) {
  throw new Error(`Every word needs an English definition: ${curriculum.definitionCount}`);
}
if (!curriculum.movesHaveEffects || curriculum.moveEffectCount < 20) {
  throw new Error(`Pokemon moves need distinct effects: ${curriculum.moveEffectCount}`);
}
if (curriculum.quizHints.some((entry) => !entry.hint || !entry.hintEn || !entry.definition || /[\u3400-\u9fff]/.test(entry.hintEn))) {
  throw new Error(`Every quiz needs Chinese guidance and an English definition: ${JSON.stringify(curriculum.quizHints)}`);
}
if (!curriculum.spellingCoverage || curriculum.spellingMaskCount < 600) {
  throw new Error(`Spelling questions must hide at least 50% of every word (${curriculum.spellingMaskCount} checked)`);
}
if (
  curriculum.chapterSummary.length !== 8 ||
  curriculum.chapterSummary.some((chapter) => chapter.modules !== 10) ||
  curriculum.chapterSummary.filter((chapter) => chapter.status === 'playable').length !== 1
) {
  throw new Error(`Chapter configuration is incomplete: ${JSON.stringify(curriculum.chapterSummary)}`);
}
if (!curriculum.chapterPoolsMatch) throw new Error('Chapter map modules do not match map word pools');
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

await page.click('#title-new');
await wait(1100);
if ((await page.locator('.hero-card').count()) !== 4) throw new Error('Character chooser missing');
await page.click('[data-character="red"]');
await wait(1100);
if ((await page.locator('#hud .hud-map').textContent()) !== '真新镇') {
  throw new Error('World screen did not start in 真新镇');
}
const iconControls = await page.evaluate(() => ({
  menuButtons: [...document.querySelectorAll('#hud [data-menu]')].map((button) => ({
    text: button.textContent?.trim() ?? '',
    icon: Boolean(button.querySelector('svg.ui-icon'))
  })),
  interactIcon: Boolean(document.querySelector('#interact-button .interact-icon svg.ui-icon'))
}));
if (
  iconControls.menuButtons.length < 5 ||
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
  const tracks = ['title', 'town', 'route', 'forest', 'cave', 'indoor', 'gym', 'battle'];
  const trackStates = [];
  for (const id of tracks) {
    try {
      audio.play(id);
      const debug = audio.getDebugState();
      trackStates.push({ id, track: debug.track, playing: debug.playing });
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
    lastSfx: debug.lastSfx,
    track: debug.track,
    contextState: debug.contextState,
    playing: debug.playing
  };
}, audioSfxIds);
await wait(750);
if (
  audioRuntime.failures.length > 0 ||
  audioRuntime.trackStates.length !== 8 ||
  audioRuntime.trackStates.some((state) => state.track !== state.id || !state.playing) ||
  audioRuntime.lastSfx !== 'run' ||
  audioRuntime.track !== 'town' ||
  audioRuntime.contextState !== 'running' ||
  !audioRuntime.playing ||
  errors.length > 0
) {
  throw new Error(`Modern music and SFX failed at runtime: ${JSON.stringify(audioRuntime)} ${errors.join('\n')}`);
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
  const stop = scene.player.anims.stop.bind(scene.player.anims);
  scene.player.anims.stop = (...args) => {
    window.__walkAnimationStops += 1;
    return stop(...args);
  };
});
await page.keyboard.down('ArrowRight');
await wait(900);
const continuousWalk = await page.evaluate(() => {
  const { state, game } = window.__wordPokemon;
  const scene = game.scene.getScene('WorldScene');
  return {
    moved: state.totalSteps - window.__walkStepsBefore,
    animationStops: window.__walkAnimationStops,
    animationPlaying: scene.player.anims.isPlaying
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
if (walkStopped.animationPlaying || walkStopped.moving) {
  throw new Error(`Walking animation should settle after key release: ${JSON.stringify(walkStopped)}`);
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
const routeMusic = await page.evaluate(() => window.__wordPokemon.audio.getDebugState());
if (routeMusic.track !== 'route') {
  throw new Error('Route scene should switch to route music automatically: ' + JSON.stringify(routeMusic));
}
if ((await page.locator('.answer-button, .question-options').count()) !== 0) {
  throw new Error('Choice buttons should not exist anymore');
}

const normalization = await page.evaluate(async () => {
  const engine = await import('/src/game/core/quiz-engine.ts');
  return [
    engine.answersMatch('  FAST-FOOD ', 'fast food'),
    engine.answersMatch('a  knife  and fork', 'a knife and fork'),
    engine.answersMatch('use', 'used')
  ];
});
if (!normalization[0] || !normalization[1] || normalization[2]) {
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
  const { SAVE_KEY } = await import('/src/game/core/save-system.ts');
  saveNow();
  const stored = JSON.parse(localStorage.getItem(SAVE_KEY) ?? '{}').activeBattle;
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
  !battleWordSource.liveModules.includes('Module 1') ||
  battleWordSource.liveModules !== battleWordSource.storedModules ||
  JSON.stringify(battleWordSource.liveUnits) !== JSON.stringify(battleWordSource.storedUnits) ||
  !battleWordSource.sourceText.includes('三年级上册') ||
  !battleWordSource.sourceText.includes('Module 1')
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
const expectedCatchKinds = ['kind-meaning', 'kind-listen', 'kind-spelling', 'kind-meaning', 'kind-listen', 'kind-spelling'];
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
await page.click('#title-continue');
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
    recentSfx: window.__wordPokemon.audio.getDebugState().recentSfx
  };
});
if (
  catchState.title !== '收服成功！' ||
  !catchState.caught ||
  catchState.party + catchState.pc !== 3 ||
  catchState.pokeballs !== 2 ||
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
    pokeballs: state.inventory.pokeballs
  };
});
if (!trainerStart.active || trainerStart.mode !== 'trainer') {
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
await overlayPage.click('#title-new');
await overlayWait(900);
await overlayPage.click('[data-character="red"]');
await overlayWait(1000);

await overlayPage.click('[data-menu="settings"]');
await overlayWait(250);
const audioSettingDefaults = await overlayPage.evaluate(() => ({
  musicChecked: document.querySelector('#setting-music-enabled')?.checked ?? false,
  musicVolume: document.querySelector('#setting-music-volume')?.value ?? '',
  musicOutput: document.querySelector('#setting-music-volume-value')?.textContent ?? '',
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
  const { SAVE_KEY } = await import('/src/game/core/save-system.ts');
  const saved = JSON.parse(localStorage.getItem(SAVE_KEY) ?? '{}');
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
  const { saveLoadInfo } = await import('/src/game/core/game-state.ts');
  return {
    version: state.version,
    playerName: state.playerName,
    xp: state.party[0]?.xp,
    xpToNext: state.party[0]?.xpToNext,
    settings: state.settings,
    source: saveLoadInfo.source,
    reason: saveLoadInfo.reason
  };
});
if (migration.version !== 3 || migration.playerName !== '迁移训练家' || migration.source !== 'primary') {
  throw new Error(`v2 save did not migrate on the primary slot: ${JSON.stringify(migration)}`);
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
    playerName: window.__wordPokemon.state.playerName,
    settings: window.__wordPokemon.state.settings,
    source: saveLoadInfo.source,
    recovered: saveLoadInfo.recovered,
    hasSave: hasSave()
  };
});
if (
  backupRecovery.playerName !== '备份训练家' ||
  backupRecovery.source !== 'backup' ||
  !backupRecovery.recovered ||
  !backupRecovery.hasSave ||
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
  version: 3,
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
await challengePage.waitForSelector('#title-continue', { timeout: 6000 });
await challengePage.click('#title-continue');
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

if (errors.length > 0) throw new Error(errors.join('\n'));
console.log('OK: mainline gates, layered grass walk, typed answers, visible wild spawns, pokeball-only catch, trainer team battles, party XP, map-scene music, music/SFX settings, settings/overlay stack, save migration/backup recovery');
await browser.close();
