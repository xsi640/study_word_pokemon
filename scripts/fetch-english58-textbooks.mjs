#!/usr/bin/env node
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE_URL = (process.env.ENGLISH58_BASE_URL ?? 'http://english58.com').replace(/\/+$/, '');
const OUTPUT_PATH = path.join(ROOT, 'src/game/data/english58-textbooks.ts');
const REPORT_PATH = path.join(ROOT, 'docs/english58-crawl-report.json');
const CONCURRENCY = Math.max(1, Number(process.env.ENGLISH58_CONCURRENCY ?? 8));
const TIMEOUT_MS = Math.max(5000, Number(process.env.ENGLISH58_TIMEOUT_MS ?? 30000));
const MAX_RETRIES = 4;
const BATCH_SIZE = 20;

const SERIES = [
  { slug: 'rjxx2024', id: 'e58-rjxx2024', shortName: '人教PEP', stage: '小学', stageLabel: '小学 · 三年级起点' },
  { slug: 'wylzy2024', id: 'e58-wylzy2024', shortName: '外研刘兆义', stage: '小学', stageLabel: '小学 · 三年级起点' },
  { slug: 'wysyz2024', id: 'e58-wysyz2024', shortName: '外研孙有中', stage: '小学', stageLabel: '小学 · 三年级起点' },
  { slug: 'ylxx2024', id: 'e58-ylxx2024', shortName: '译林小学', stage: '小学', stageLabel: '小学 · 三年级起点' },
  { slug: 'rjcz2024', id: 'e58-rjcz2024', shortName: '人教初中', stage: '初中', stageLabel: '初中 · 七至九年级' },
  { slug: 'wycz2024', id: 'e58-wycz2024', shortName: '外研初中', stage: '初中', stageLabel: '初中 · 七至九年级' },
  { slug: 'ylcz2024', id: 'e58-ylcz2024', shortName: '译林初中', stage: '初中', stageLabel: '初中 · 七至九年级' },
  { slug: 'rj2019', id: 'e58-rj2019', shortName: '人教高中', stage: '高中', stageLabel: '高中 · 必修/选必' },
  { slug: 'wy2019', id: 'e58-wy2019', shortName: '外研高中', stage: '高中', stageLabel: '高中 · 必修/选必' },
  { slug: 'bs2019', id: 'e58-bs2019', shortName: '北师大高中', stage: '高中', stageLabel: '高中 · 必修/选必' },
  { slug: 'yl2019', id: 'e58-yl2019', shortName: '译林高中', stage: '高中', stageLabel: '高中 · 必修/选必' }
];

const CHAPTER_SLOTS = [
  { grade: 3, term: '上', chapterId: 'chapter-1-pewter' },
  { grade: 3, term: '下', chapterId: 'chapter-2-cerulean' },
  { grade: 4, term: '上', chapterId: 'chapter-3-vermilion' },
  { grade: 4, term: '下', chapterId: 'chapter-4-celadon' },
  { grade: 5, term: '上', chapterId: 'chapter-5-fuchsia' },
  { grade: 5, term: '下', chapterId: 'chapter-6-cinnabar' },
  { grade: 6, term: '上', chapterId: 'chapter-7-indigo' },
  { grade: 6, term: '下', chapterId: 'chapter-8-champion' }
];

const PRIMARY_GRADE = new Map([
  ['三', 3],
  ['四', 4],
  ['五', 5],
  ['六', 6]
]);

const HTML_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  rsquo: '’',
  lsquo: '‘',
  rdquo: '”',
  ldquo: '“',
  hellip: '…',
  mdash: '—',
  ndash: '–',
  middot: '·'
};

const decodeHtml = (value = '') => value
  .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
  .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
  .replace(/&([a-z]+);/gi, (match, name) => HTML_ENTITIES[name.toLowerCase()] ?? match)
  .replace(/<[^>]+>/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

const cleanText = (value) => decodeHtml(typeof value === 'string' ? value : '');

const stripPosPrefix = (value) => {
  const cleaned = cleanText(value);
  const stripped = cleaned.replace(
    /^(?:(?:n|v|vt|vi|adj|adv|prep|pron|conj|num|art|int|interj|aux|det|modal|abbr|pl|phr)\.\s*(?:[&/,，]\s*(?:n|v|vt|vi|adj|adv|prep|pron|conj|num|art|int|interj|aux|det|modal|abbr|pl|phr)\.\s*)*)+/i,
    ''
  ).trim();
  return stripped || cleaned;
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

class PermanentFetchError extends Error {}

async function fetchResponse(urlPath, init = {}) {
  const url = urlPath.startsWith('http') ? urlPath : `${BASE_URL}${urlPath}`;
  let lastError;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt += 1) {
    try {
      const response = await fetch(url, {
        ...init,
        headers: {
          'User-Agent': 'StudyWordPokemon-English58-Importer/1.0',
          ...(init.headers ?? {})
        },
        signal: AbortSignal.timeout(TIMEOUT_MS)
      });
      if (response.ok) return response;
      const detail = `HTTP ${response.status} for ${url}`;
      if (response.status === 429 || response.status >= 500) {
        lastError = new Error(detail);
      } else {
        throw new PermanentFetchError(detail);
      }
    } catch (error) {
      if (error instanceof PermanentFetchError) throw error;
      lastError = error;
    }
    if (attempt < MAX_RETRIES) {
      await sleep(500 * (2 ** (attempt - 1)) + Math.floor(Math.random() * 250));
    }
  }
  throw new Error(`请求失败（${MAX_RETRIES} 次重试）：${lastError?.message ?? url}`);
}

async function fetchText(urlPath) {
  const response = await fetchResponse(urlPath);
  return response.text();
}

async function fetchJson(urlPath, init = {}) {
  const response = await fetchResponse(urlPath, init);
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(`接口返回了无效 JSON：${urlPath}（${error.message}）`);
  }
}

async function runPool(items, concurrency, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  let completed = 0;
  const workerCount = Math.min(concurrency, items.length);
  await Promise.all(Array.from({ length: workerCount }, async () => {
    while (true) {
      const index = cursor;
      cursor += 1;
      if (index >= items.length) break;
      results[index] = await worker(items[index], index);
      completed += 1;
      if (completed % 100 === 0 || completed === items.length) {
        console.log(`  进度 ${completed}/${items.length}`);
      }
    }
  }));
  return results;
}

function parseTextbookPage(series, html) {
  const name = cleanText((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) ?? [])[1] ?? '');
  const lead = cleanText((html.match(/<p class="lead">([\s\S]*?)<\/p>/i) ?? [])[1] ?? '');
  const publishedBookCount = Number((lead.match(/共\s*(\d+)\s*册/) ?? [])[1] ?? 0);
  const publishedWordCount = Number((lead.match(/(\d+)\s*词/) ?? [])[1] ?? 0);
  const books = [];
  const sectionPattern = /<div class="section-title">([\s\S]*?)<\/div>\s*<div class="decks">([\s\S]*?)<\/div>/gi;
  let sectionMatch;
  while ((sectionMatch = sectionPattern.exec(html))) {
    const label = cleanText(sectionMatch[1]);
    const units = [];
    const deckPattern = /<a class="deck" href="\/study\.php\?deck=([^"]+)">([\s\S]*?)<\/a>/gi;
    let deckMatch;
    while ((deckMatch = deckPattern.exec(sectionMatch[2]))) {
      const deck = decodeHtml(deckMatch[1]);
      const body = deckMatch[2];
      const unitLabel = cleanText((body.match(/<span class="name">([\s\S]*?)<\/span>/i) ?? [])[1] ?? '');
      const countMatch = body.match(/<span class="count"><b>(\d+)<\/b>/i) ?? body.match(/<span class="sub">(\d+)\s*词<\/span>/i);
      units.push({
        id: deck,
        label: unitLabel,
        publishedWordCount: Number(countMatch?.[1] ?? 0)
      });
    }
    if (units.length === 0) {
      throw new Error(`${series.slug} 的册「${label}」没有解析到任何单元`);
    }
    books.push({ label, units });
  }
  if (!name || books.length === 0) {
    throw new Error(`${series.slug} 的教材页解析失败`);
  }
  const slotOrderFor = (label, bookIndex) => {
    if (series.stage === '小学') {
      const match = /^([三四五六])年级([上下])册$/.exec(label);
      if (match) {
        const grade = PRIMARY_GRADE.get(match[1]);
        const index = CHAPTER_SLOTS.findIndex((slot) => slot.grade === grade && slot.term === match[2]);
        if (index >= 0) return index;
      }
    }
    if (bookIndex >= CHAPTER_SLOTS.length) {
      throw new Error(`${series.slug} 的册数超出章节槽位：${label}`);
    }
    return bookIndex;
  };
  return {
    ...series,
    name,
    lead,
    publishedBookCount,
    publishedWordCount,
    books: books.map((book, bookIndex) => {
      const slotOrder = slotOrderFor(book.label, bookIndex);
      const slot = CHAPTER_SLOTS[slotOrder];
      return {
        label: book.label,
        grade: slot.grade,
        term: slot.term,
        chapterId: slot.chapterId,
        slotOrder,
        bookOrder: bookIndex + 1,
        units: book.units
      };
    })
  };
}

function parseManifest(deck) {
  if (!deck || !deck.deck || !Array.isArray(deck.deck.rows)) {
    throw new Error(`词表返回格式错误：${deck?.id ?? 'unknown'}`);
  }
  const payload = deck.deck;
  const keys = [];
  const seen = new Set();
  let duplicateKeys = 0;
  let multiSenseRows = 0;
  for (const row of payload.rows) {
    if (!Array.isArray(row) || row.length < 2 || !Array.isArray(row[1]) || row[1].length === 0) {
      throw new Error(`词表行格式错误：${deck.id}`);
    }
    if (row[1].length > 1) multiSenseRows += 1;
    const key = `${row[0]}:${row[1][0]}`;
    if (seen.has(key)) {
      duplicateKeys += 1;
      continue;
    }
    seen.add(key);
    keys.push(key);
  }
  return {
    keys,
    manifestRows: payload.rows.length,
    declaredWords: Number(payload.words ?? payload.rows.length),
    declaredSenses: Number(payload.senses ?? payload.rows.length),
    duplicateKeys,
    multiSenseRows
  };
}

function parseSessionItem(item, deck) {
  if (!item || item.wordId === undefined || item.senseId === undefined) {
    throw new Error(`${deck} 返回了缺少 wordId/senseId 的词条`);
  }
  const key = `${item.wordId}:${item.senseId}`;
  const word = cleanText(item.word);
  const rawMeaning = Array.isArray(item.options) && Number.isInteger(item.answer)
    ? cleanText(item.options[item.answer] ?? '')
    : '';
  let meaning = stripPosPrefix(rawMeaning);
  if (!meaning && Array.isArray(item.detail?.senses)) {
    const samePos = item.detail.senses.find((sense) => sense && sense.pos === item.pos && sense.meaning);
    const firstSense = item.detail.senses.find((sense) => sense && sense.meaning);
    meaning = cleanText(samePos?.meaning ?? firstSense?.meaning ?? '');
  }
  const phonetic = cleanText(item.phonetic ?? '');
  const examples = Array.isArray(item.detail?.examples) ? item.detail.examples : [];
  const firstExample = examples.find((example) => example && typeof example.en === 'string' && example.en.trim());
  const example = firstExample ? cleanText(firstExample.en) : '';
  const exampleZh = firstExample ? cleanText(firstExample.cn ?? '') : '';
  if (!word || !meaning) {
    throw new Error(`${deck} 的词条 ${key} 缺少单词或释义：${JSON.stringify({ word, meaning })}`);
  }
  return [key, word, meaning, phonetic, example, exampleZh];
}

async function fetchTextbookPage(series) {
  const html = await fetchText(`/textbook.php?s=${encodeURIComponent(series.slug)}`);
  return parseTextbookPage(series, html);
}

async function main() {
  console.log(`English58 抓取开始：${BASE_URL}`);
  const homepage = await fetchText('/');
  const listedSlugs = new Set([...homepage.matchAll(/textbook\.php\?s=([a-z0-9]+)/gi)].map((match) => match[1]));
  if (listedSlugs.size < SERIES.length || SERIES.some((series) => !listedSlugs.has(series.slug))) {
    throw new Error(`首页教材列表与预期不一致：${[...listedSlugs].join(', ')}`);
  }

  console.log(`[1/4] 读取 ${SERIES.length} 套教材目录`);
  const textbookBasics = await runPool(SERIES, 4, fetchTextbookPage);

  const decks = [];
  for (const textbook of textbookBasics) {
    for (const book of textbook.books) {
      for (const unit of book.units) {
        if (!unit.id.startsWith(`${textbook.slug}-`)) {
          throw new Error(`单元标识与教材不匹配：${unit.id}`);
        }
        decks.push({ ...unit, textbookSlug: textbook.slug, bookLabel: book.label });
      }
    }
  }
  console.log(`  共 ${textbookBasics.reduce((sum, book) => sum + book.books.length, 0)} 册、${decks.length} 个单元`);

  console.log('[2/4] 并发读取单元词表');
  const manifests = await runPool(decks, CONCURRENCY, async (deck) => {
    const payload = await fetchJson(`/api/deck_manifest.php?deck=${encodeURIComponent(deck.id)}`);
    if (payload.deck && payload.deck !== deck.id) {
      throw new Error(`词表 deck 不匹配：请求 ${deck.id}，返回 ${payload.deck}`);
    }
    return { ...parseManifest({ id: deck.id, deck: payload }), deckId: deck.id };
  });
  const manifestByDeck = new Map(manifests.map((entry) => [entry.deckId, entry]));

  const wordKeys = [];
  const seenWordKeys = new Set();
  for (const deck of decks) {
    const manifest = manifestByDeck.get(deck.id);
    for (const key of manifest.keys) {
      if (seenWordKeys.has(key)) continue;
      seenWordKeys.add(key);
      wordKeys.push(key);
    }
  }
  console.log(`  manifest 合计 ${manifests.reduce((sum, entry) => sum + entry.manifestRows, 0)} 行，站点词条唯一键 ${wordKeys.length} 个`);

  console.log('[3/4] 并发读取词条详情（每批最多 20 个）');
  const deckNeeds = new Map();
  const fetchedKeys = new Set();
  for (const deck of decks) {
    const manifest = manifestByDeck.get(deck.id);
    const needed = manifest.keys.filter((key) => !fetchedKeys.has(key));
    if (needed.length > 0) {
      needed.forEach((key) => fetchedKeys.add(key));
      deckNeeds.set(deck.id, needed);
    }
  }
  const sessionJobs = [];
  for (const [deckId, keys] of deckNeeds) {
    for (let offset = 0; offset < keys.length; offset += BATCH_SIZE) {
      sessionJobs.push({ deckId, keys: keys.slice(offset, offset + BATCH_SIZE) });
    }
  }
  console.log(`  共 ${sessionJobs.length} 个详情批次，并发度 ${CONCURRENCY}`);

  const wordTupleMap = new Map();
  let finishedJobs = 0;
  await runPool(sessionJobs, CONCURRENCY, async (job) => {
    const payload = await fetchJson('/api/session.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deck: job.deckId, size: job.keys.length, ids: job.keys })
    });
    if (!Array.isArray(payload.items)) {
      throw new Error(`${job.deckId} 的详情接口没有返回 items`);
    }
    const itemByKey = new Map();
    for (const item of payload.items) {
      if (!item) continue;
      itemByKey.set(`${item.wordId}:${item.senseId}`, item);
    }
    const missing = job.keys.filter((key) => !itemByKey.has(key));
    if (missing.length > 0) {
      throw new Error(`${job.deckId} 缺少词条详情：${missing.slice(0, 5).join(', ')}`);
    }
    for (const key of job.keys) {
      if (!wordTupleMap.has(key)) {
        wordTupleMap.set(key, parseSessionItem(itemByKey.get(key), job.deckId));
      }
    }
    finishedJobs += 1;
    if (finishedJobs % 100 === 0 || finishedJobs === sessionJobs.length) {
      console.log(`  详情批次 ${finishedJobs}/${sessionJobs.length}`);
    }
  });

  if (wordTupleMap.size !== wordKeys.length) {
    throw new Error(`词条数量不一致：期望 ${wordKeys.length}，实际 ${wordTupleMap.size}`);
  }
  const words = wordKeys.map((key) => wordTupleMap.get(key));
  const wordByKey = new Map(words.map((tuple) => [tuple[0], tuple]));

  const textbooks = textbookBasics.map((textbook) => {
    const textbookDecks = decks.filter((deck) => deck.textbookSlug === textbook.slug);
    const textbookWordKeys = new Set();
    let manifestRowCount = 0;
    const books = textbook.books.map((book) => {
      const bookDecks = textbookDecks.filter((deck) => deck.bookLabel === book.label);
      let bookManifestRows = 0;
      const units = book.units.map((unit) => {
        const manifest = manifestByDeck.get(unit.id);
        bookManifestRows += manifest.manifestRows;
        manifestRowCount += manifest.manifestRows;
        manifest.keys.forEach((key) => textbookWordKeys.add(key));
        return {
          id: unit.id,
          label: unit.label,
          publishedWordCount: unit.publishedWordCount,
          manifestRowCount: manifest.manifestRows,
          wordKeys: manifest.keys
        };
      });
      if (bookDecks.length !== book.units.length) {
        throw new Error(`${textbook.slug} 的册「${book.label}」单元统计不一致`);
      }
      return {
        label: book.label,
        grade: book.grade,
        term: book.term,
        chapterId: book.chapterId,
        slotOrder: book.slotOrder,
        bookOrder: book.bookOrder,
        manifestRowCount: bookManifestRows,
        units
      };
    });
    const uniqueKeys = [...textbookWordKeys];
    return {
      id: textbook.id,
      slug: textbook.slug,
      name: textbook.name,
      shortName: textbook.shortName,
      stage: textbook.stage,
      stageLabel: textbook.stageLabel,
      lead: textbook.lead,
      publishedBookCount: textbook.publishedBookCount,
      publishedWordCount: textbook.publishedWordCount,
      manifestRowCount,
      uniqueWordCount: uniqueKeys.length,
      wordsWithExamples: uniqueKeys.filter((key) => Boolean(wordByKey.get(key)?.[4])).length,
      wordsWithPhonetic: uniqueKeys.filter((key) => Boolean(wordByKey.get(key)?.[3])).length,
      books
    };
  });

  const stats = {
    seriesCount: textbooks.length,
    bookCount: textbooks.reduce((sum, textbook) => sum + textbook.books.length, 0),
    deckCount: decks.length,
    manifestRowCount: manifests.reduce((sum, entry) => sum + entry.manifestRows, 0),
    uniqueWordKeyCount: words.length,
    uniqueWordIdCount: new Set(words.map((tuple) => tuple[0].split(':')[0])).size,
    publishedBookCount: textbooks.reduce((sum, textbook) => sum + textbook.publishedBookCount, 0),
    publishedWordCount: textbooks.reduce((sum, textbook) => sum + textbook.publishedWordCount, 0),
    wordsWithExamples: words.filter((tuple) => Boolean(tuple[4])).length,
    wordsWithoutPhonetic: words.filter((tuple) => !tuple[3]).length,
    manifestDeclaredWords: manifests.reduce((sum, entry) => sum + entry.declaredWords, 0),
    manifestDeclaredSenses: manifests.reduce((sum, entry) => sum + entry.declaredSenses, 0),
    multiSenseManifestRows: manifests.reduce((sum, entry) => sum + entry.multiSenseRows, 0),
    duplicateKeysWithinDecks: manifests.reduce((sum, entry) => sum + entry.duplicateKeys, 0)
  };

  console.log('[4/4] 写入数据文件与抓取报告');
  const literal = (value) => JSON.stringify(value)
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

  const lines = [];
  lines.push(`// Generated by scripts/fetch-english58-textbooks.mjs from ${BASE_URL}.`);
  lines.push('// Do not edit by hand. Re-run the script to refresh the textbook sync data.');
  lines.push("import type { Grade, Term } from '../types';");
  lines.push('');
  lines.push('export type RawEnglish58WordTuple = [key: string, word: string, meaning: string, phonetic: string, example: string, exampleZh: string];');
  lines.push('');
  lines.push('export interface RawEnglish58Unit {');
  lines.push('  id: string;');
  lines.push('  label: string;');
  lines.push('  publishedWordCount: number;');
  lines.push('  manifestRowCount: number;');
  lines.push('  wordKeys: string[];');
  lines.push('}');
  lines.push('');
  lines.push('export interface RawEnglish58Book {');
  lines.push('  label: string;');
  lines.push('  grade: Grade;');
  lines.push('  term: Term;');
  lines.push('  chapterId: string;');
  lines.push('  slotOrder: number;');
  lines.push('  bookOrder: number;');
  lines.push('  manifestRowCount: number;');
  lines.push('  units: RawEnglish58Unit[];');
  lines.push('}');
  lines.push('');
  lines.push('export interface RawEnglish58Textbook {');
  lines.push('  id: string;');
  lines.push('  slug: string;');
  lines.push('  name: string;');
  lines.push('  shortName: string;');
  lines.push("  stage: '小学' | '初中' | '高中';");
  lines.push('  stageLabel: string;');
  lines.push('  lead: string;');
  lines.push('  publishedBookCount: number;');
  lines.push('  publishedWordCount: number;');
  lines.push('  manifestRowCount: number;');
  lines.push('  uniqueWordCount: number;');
  lines.push('  wordsWithExamples: number;');
  lines.push('  wordsWithPhonetic: number;');
  lines.push('  books: RawEnglish58Book[];');
  lines.push('}');
  lines.push('');
  lines.push(`export const RAW_ENGLISH58_STATS = ${literal(stats)} as const;`);
  lines.push('');
  lines.push('export const RAW_ENGLISH58_WORDS: RawEnglish58WordTuple[] = [');
  for (const tuple of words) lines.push(`  ${literal(tuple)},`);
  lines.push('];');
  lines.push('');
  lines.push('export const RAW_ENGLISH58_TEXTBOOKS: RawEnglish58Textbook[] = [');
  for (const textbook of textbooks) {
    lines.push('  {');
    lines.push(`    id: ${literal(textbook.id)},`);
    lines.push(`    slug: ${literal(textbook.slug)},`);
    lines.push(`    name: ${literal(textbook.name)},`);
    lines.push(`    shortName: ${literal(textbook.shortName)},`);
    lines.push(`    stage: ${literal(textbook.stage)},`);
    lines.push(`    stageLabel: ${literal(textbook.stageLabel)},`);
    lines.push(`    lead: ${literal(textbook.lead)},`);
    lines.push(`    publishedBookCount: ${textbook.publishedBookCount},`);
    lines.push(`    publishedWordCount: ${textbook.publishedWordCount},`);
    lines.push(`    manifestRowCount: ${textbook.manifestRowCount},`);
    lines.push(`    uniqueWordCount: ${textbook.uniqueWordCount},`);
    lines.push(`    wordsWithExamples: ${textbook.wordsWithExamples},`);
    lines.push(`    wordsWithPhonetic: ${textbook.wordsWithPhonetic},`);
    lines.push('    books: [');
    for (const book of textbook.books) {
      lines.push('      {');
      lines.push(`        label: ${literal(book.label)},`);
      lines.push(`        grade: ${book.grade},`);
      lines.push(`        term: ${literal(book.term)},`);
      lines.push(`        chapterId: ${literal(book.chapterId)},`);
      lines.push(`        slotOrder: ${book.slotOrder},`);
      lines.push(`        bookOrder: ${book.bookOrder},`);
      lines.push(`        manifestRowCount: ${book.manifestRowCount},`);
      lines.push('        units: [');
      for (const unit of book.units) {
        lines.push(`          { id: ${literal(unit.id)}, label: ${literal(unit.label)}, publishedWordCount: ${unit.publishedWordCount}, manifestRowCount: ${unit.manifestRowCount}, wordKeys: ${literal(unit.wordKeys)} },`);
      }
      lines.push('        ]');
      lines.push('      },');
    }
    lines.push('    ]');
    lines.push('  },');
  }
  lines.push('];');
  lines.push('');

  await mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await mkdir(path.dirname(REPORT_PATH), { recursive: true });
  await writeFile(OUTPUT_PATH, `${lines.join('\n')}\n`, 'utf8');

  const report = {
    source: BASE_URL,
    crawledAt: new Date().toISOString(),
    notes: [
      '官网公布的教材词数与实际 manifest 行数、去重词条数可能不同，报告同时保留三种口径。',
      '每个 manifest 行取第一个 senseId，与站内默认取词方式一致。',
      '音标、释义和例句来自 english58.com；缺失字段保持为空。',
      '未下载站内远程音频，也不复制出版社封面。'
    ],
    stats,
    textbooks: textbooks.map((textbook) => ({
      id: textbook.id,
      slug: textbook.slug,
      name: textbook.name,
      stage: textbook.stage,
      publishedBookCount: textbook.publishedBookCount,
      publishedWordCount: textbook.publishedWordCount,
      books: textbook.books.length,
      units: textbook.books.reduce((sum, book) => sum + book.units.length, 0),
      manifestRowCount: textbook.manifestRowCount,
      uniqueWordCount: textbook.uniqueWordCount,
      wordsWithExamples: textbook.wordsWithExamples,
      wordsWithPhonetic: textbook.wordsWithPhonetic
    }))
  };
  await writeFile(REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`, 'utf8');

  console.log(`完成：${textbooks.length} 套教材、${stats.bookCount} 册、${stats.deckCount} 个单元、${words.length} 个唯一词条`);
  console.log(`已写入 ${path.relative(ROOT, OUTPUT_PATH)} 与 ${path.relative(ROOT, REPORT_PATH)}`);
  if (stats.publishedWordCount !== stats.manifestRowCount || stats.manifestRowCount !== stats.uniqueWordKeyCount) {
    console.log(`口径差异：官网公布 ${stats.publishedWordCount} 词，manifest ${stats.manifestRowCount} 行，去重后 ${stats.uniqueWordKeyCount} 个词条`);
  }
}

main().catch((error) => {
  console.error(error?.stack ?? error);
  process.exitCode = 1;
});
