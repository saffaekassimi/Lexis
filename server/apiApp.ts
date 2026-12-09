import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const DATA_DIR = process.env.VERCEL
  ? '/tmp/lexis-data'
  : path.resolve(process.cwd(), 'data');
const LEADERBOARD_FILE = path.join(DATA_DIR, 'leaderboard.json');
const PROFILES_FILE = path.join(DATA_DIR, 'profiles.json');
const BOT_EPOCH_FILE = path.join(DATA_DIR, 'bots-epoch.json');

function readProfiles(): Record<string, unknown> {
  try {
    if (!fs.existsSync(PROFILES_FILE)) {
      return {};
    }
    const raw = fs.readFileSync(PROFILES_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeProfiles(profiles: Record<string, unknown>): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${PROFILES_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(profiles, null, 2), 'utf-8');
  fs.renameSync(tmpFile, PROFILES_FILE);
}

interface LeaderboardEntry {
  id: string;
  name: string;
  country?: string;
  isBot?: boolean;
  botSpeed?: string;
  xp: number;
  stars: number;
  modulesCompleted: number;
  wordsLearned: number;
  badgesCount: number;
  levelTitle: string;
  updatedAt: string;
}

interface WordCorrectionToken {
  original: string;
  corrected: string;
  status: 'correct' | 'spelling' | 'grammar' | 'style';
  explanation: string;
  arabicMeaning: string;
}

interface LanguageToolMatch {
  offset: number;
  length: number;
  message: string;
  shortMessage?: string;
  replacements: Array<{ value: string }>;
  rule?: { issueType?: string; category?: { id?: string } };
}

const ttsCache = new Map<string, string>();
const translationCache = new Map<string, string>();
let sharedAi: GoogleGenAI | null = null;
let sharedTtsAi: GoogleGenAI | null = null;

function hasGeminiKey(): boolean {
  const raw = process.env.GEMINI_API_KEY || process.env.API_KEY || '';
  const trimmed = raw.trim();
  return Boolean(trimmed && trimmed !== 'MY_GEMINI_API_KEY');
}

function resolveGeminiKey(): string {
  const raw = process.env.GEMINI_API_KEY || process.env.API_KEY || '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'MY_GEMINI_API_KEY') {
    throw new Error(
      "Clé API Gemini manquante dans l'environnement du serveur. Veuillez configurer GEMINI_API_KEY dans les variables d'environnement.",
    );
  }
  return trimmed;
}

function getAiClient(): GoogleGenAI {
  const apiKey = resolveGeminiKey();
  if (!sharedAi) {
    sharedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return sharedAi;
}

function parseGeminiJson<T>(rawText: string): T {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned) as T;
}

function getTtsAiClient(): GoogleGenAI {
  const apiKey = resolveGeminiKey();
  if (!sharedTtsAi) {
    sharedTtsAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return sharedTtsAi;
}

function readLeaderboard(): LeaderboardEntry[] {
  try {
    if (!fs.existsSync(LEADERBOARD_FILE)) {
      return [];
    }
    const raw = fs.readFileSync(LEADERBOARD_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLeaderboard(entries: LeaderboardEntry[]): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${LEADERBOARD_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(entries, null, 2), 'utf-8');
  fs.renameSync(tmpFile, LEADERBOARD_FILE);
}

interface CompetitorBotConfig {
  id: string;
  name: string;
  country: string;
  speedLabel: string;
  baseXp: number;
  xpPerHour: number;
  maxXp: number;
}

const COMPETITOR_BOTS: CompetitorBotConfig[] = [
  { id: 'bot_lina', name: 'Lina-Bot', country: 'Maroc', speedLabel: 'Très lent', baseXp: 25, xpPerHour: 12, maxXp: 380 },
  { id: 'bot_sami', name: 'Sami-Bot', country: 'Tunisie', speedLabel: 'Lent', baseXp: 65, xpPerHour: 24, maxXp: 720 },
  { id: 'bot_nora', name: 'Nora-Bot', country: 'France', speedLabel: 'Modéré', baseXp: 130, xpPerHour: 40, maxXp: 1250 },
  { id: 'bot_karim', name: 'Karim-Bot', country: 'Algérie', speedLabel: 'Modéré', baseXp: 220, xpPerHour: 60, maxXp: 1850 },
  { id: 'bot_ines', name: 'Inès-Bot', country: 'Canada', speedLabel: 'Régulier', baseXp: 350, xpPerHour: 85, maxXp: 2600 },
  { id: 'bot_amine', name: 'Amine-Bot', country: 'Sénégal', speedLabel: 'Régulier', baseXp: 520, xpPerHour: 115, maxXp: 3300 },
  { id: 'bot_yasmine', name: 'Yasmine-Bot', country: 'Belgique', speedLabel: 'Soutenu', baseXp: 760, xpPerHour: 150, maxXp: 4200 },
  { id: 'bot_rayan', name: 'Rayan-Bot', country: 'Égypte', speedLabel: 'Rapide', baseXp: 1080, xpPerHour: 200, maxXp: 5200 },
  { id: 'bot_kenza', name: 'Kenza-Bot', country: 'Suisse', speedLabel: 'Très rapide', baseXp: 1520, xpPerHour: 260, maxXp: 6200 },
  { id: 'bot_alkindi', name: 'Al-Kindi-Bot', country: 'Monde', speedLabel: 'Turbo', baseXp: 2100, xpPerHour: 340, maxXp: 7500 },
];

function getOrCreateBotEpochMs(): number {
  try {
    if (fs.existsSync(BOT_EPOCH_FILE)) {
      const raw = JSON.parse(fs.readFileSync(BOT_EPOCH_FILE, 'utf-8')) as { startedAt?: number };
      if (typeof raw.startedAt === 'number' && Number.isFinite(raw.startedAt)) {
        return raw.startedAt;
      }
    }
    const now = Date.now();
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(BOT_EPOCH_FILE, JSON.stringify({ startedAt: now }), 'utf-8');
    return now;
  } catch {
    return Date.now();
  }
}

function getBotScholarLevel(xp: number): string {
  if (xp >= 4500) return 'Grand Académicien';
  if (xp >= 2800) return 'Maître des Lettres';
  if (xp >= 1500) return "Érudit de l'Alphabet";
  if (xp >= 800) return 'Explorateur Bilingue';
  if (xp >= 300) return 'Lecteur Curieux';
  return 'Apprenti Lexicographe';
}

function buildDynamicBotEntries(): LeaderboardEntry[] {
  const epochMs = getOrCreateBotEpochMs();
  const elapsedHours = Math.max(0, (Date.now() - epochMs) / (1000 * 60 * 60));
  const nowIso = new Date().toISOString();

  return COMPETITOR_BOTS.map((bot) => {
    const xp = Math.min(bot.maxXp, Math.round(bot.baseXp + elapsedHours * bot.xpPerHour));
    const modulesCompleted = Math.min(26, Math.floor(xp / 290));
    const wordsLearned = Math.min(5000, Math.max(modulesCompleted * 190, Math.floor(xp * 0.7)));
    const badgesCount = Math.min(
      10,
      (modulesCompleted >= 1 ? 1 : 0) +
        (modulesCompleted >= 5 ? 1 : 0) +
        (modulesCompleted >= 13 ? 1 : 0) +
        (modulesCompleted >= 26 ? 1 : 0) +
        (wordsLearned >= 50 ? 1 : 0) +
        (wordsLearned >= 100 ? 1 : 0) +
        (xp >= 1000 ? 1 : 0) +
        (xp >= 3500 ? 1 : 0),
    );

    return {
      id: bot.id,
      name: bot.name,
      country: bot.country,
      isBot: true,
      botSpeed: bot.speedLabel,
      xp,
      stars: modulesCompleted,
      modulesCompleted,
      wordsLearned,
      badgesCount,
      levelTitle: getBotScholarLevel(xp),
      updatedAt: nowIso,
    };
  });
}

function mergeWithBotsSorted(humanEntries: LeaderboardEntry[]): LeaderboardEntry[] {
  const bots = buildDynamicBotEntries();
  return [...humanEntries.filter((e) => !e.id.startsWith('bot_')), ...bots].sort(
    (a, b) =>
      b.xp - a.xp ||
      b.stars - a.stars ||
      b.modulesCompleted - a.modulesCompleted ||
      a.name.localeCompare(b.name, 'fr'),
  );
}

const COMMON_FR_AR_LEXICON: Record<string, string> = {
  je: 'أَنَا',
  "j'": 'أَنَا',
  tu: 'أَنْتَ',
  il: 'هُوَ',
  elle: 'هِيَ',
  nous: 'نَحْنُ',
  vous: 'أَنْتُمْ',
  ils: 'هُمْ',
  elles: 'هُنَّ',
  le: 'الـ',
  la: 'الـ',
  les: 'الـ',
  "l'": 'الـ',
  un: 'وَاحِد',
  une: 'وَاحِدَة',
  des: 'بَعْض',
  du: 'مِنَ',
  de: 'مِنْ',
  "d'": 'مِنْ',
  et: 'وَ',
  ou: 'أَوْ',
  en: 'بِـ / فِي',
  dans: 'فِي',
  sur: 'عَلَى',
  avec: 'مَعَ',
  sans: 'بِدُون',
  pour: 'لِـ',
  par: 'بِوَاسِطَة',
  entre: 'بَيْنَ',
  est: 'يَكُونُ',
  sont: 'يَكُونُونَ',
  suis: 'أَكُونُ',
  es: 'تَكُونُ',
  être: 'كَوْن',
  avoir: 'امْتِلَاك',
  veux: 'أُرِيدُ',
  veut: 'يُرِيدُ',
  peux: 'أَسْتَطِيعُ',
  peut: 'يَسْتَطِيعُ',
  apprendre: 'تَعَلُّم',
  comprendre: 'فَهْم',
  expliquer: 'شَرْح',
  explique: 'اشْرَحْ',
  dire: 'قَوْل',
  dit: 'يُقَالُ',
  mot: 'كَلِمَة',
  mots: 'كَلِمَات',
  phrase: 'جُمْلَة',
  lettre: 'حَرْف',
  dictionnaire: 'قَامُوس',
  arabe: 'عَرَبِيّ',
  français: 'فَرَنْسِيّ',
  francais: 'فَرَنْسِيّ',
  bonjour: 'مَرْحَبًا',
  salut: 'أَهْلًا',
  merci: 'شُكْرًا',
  comment: 'كَيْفَ',
  pourquoi: 'لِمَاذَا',
  quel: 'أَيّ',
  quelle: 'أَيَّة',
  quoi: 'مَاذَا',
  qui: 'مَنْ',
  que: 'مَا / أَنْ',
  mon: 'ـي',
  ma: 'ـي',
  mes: 'ـي',
  ton: 'ـكَ',
  ta: 'ـكَ',
  son: 'ـهُ',
  sa: 'ـهَا',
  moi: 'أَنَا',
  toi: 'أَنْتَ',
  sil: 'لَوْ',
  "s'il": 'لَوْ',
  plaît: 'تَفَضَّلْ',
  plait: 'تَفَضَّلْ',
  astrolabe: 'أَسْطُرْلَاب',
  étoile: 'نَجْمَة',
  etoile: 'نَجْمَة',
  abeille: 'نَحْلَة',
  aurore: 'فَجْر',
  boussole: 'بُوصَلَة',
  calligraphie: 'خَطّ',
  bibliothèque: 'مَكْتَبَة',
  bibliotheque: 'مَكْتَبَة',
  histoire: 'تَارِيخ',
  différence: 'فَرْق',
  crépuscule: 'شَفَق',
  crepuscule: 'شَفَق',
  utiliser: 'اسْتِعْمَال',
};

async function translateTextFrAr(text: string, reverse = false): Promise<string> {
  const clean = text.trim();
  if (!clean) return '';
  const lower = clean.toLowerCase();
  if (!reverse && COMMON_FR_AR_LEXICON[lower]) {
    return COMMON_FR_AR_LEXICON[lower];
  }
  const cacheKey = `${reverse ? 'ar-fr' : 'fr-ar'}:${lower}`;
  const cached = translationCache.get(cacheKey);
  if (cached) return cached;

  try {
    const pair = reverse ? 'ar|fr' : 'fr|ar';
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(clean)}&langpair=${pair}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
    if (!res.ok) return '';
    const data = (await res.json()) as { responseData?: { translatedText?: string } };
    const translated = (data.responseData?.translatedText || '').trim();
    if (
      translated &&
      !translated.toLowerCase().includes('mymemory') &&
      (reverse || /[\u0600-\u06FF]/.test(translated))
    ) {
      if (translationCache.size >= 500) {
        const first = translationCache.keys().next().value;
        if (first) translationCache.delete(first);
      }
      translationCache.set(cacheKey, translated);
      return translated;
    }
  } catch {
    // Ignore transient translation failure
  }
  return '';
}

async function lookupOpenDictionary(rawQuery: string): Promise<{
  word: string;
  partOfSpeech: string;
  phonetic: string;
  definition: string;
  example: string;
  arabic: string;
  arabicTransliteration: string;
  category: string;
} | null> {
  const trimmed = rawQuery.trim();
  const isArabicInput = /[\u0600-\u06FF]/.test(trimmed);

  let frenchWord = trimmed;
  let arabicTranslation = '';

  if (isArabicInput) {
    arabicTranslation = trimmed;
    const fr = await translateTextFrAr(trimmed, true);
    if (fr) {
      frenchWord = fr.split(/[.,;!?]/)[0].trim();
    }
  }

  const normalizedLemma = frenchWord.toLowerCase().replace(/^['"«»\s]+|['"«»\s.,!?]+$/g, '');
  let partOfSpeech = 'nom';
  let phonetic = `/${normalizedLemma}/`;
  let definition = '';
  let example = '';

  try {
    const wiktUrl = `https://fr.wiktionary.org/w/api.php?action=query&prop=extracts&explaintext=1&exchars=1600&format=json&redirects=1&titles=${encodeURIComponent(normalizedLemma)}`;
    const wiktRes = await fetch(wiktUrl, {
      headers: { 'User-Agent': 'Lexis/1.0' },
      signal: AbortSignal.timeout(4500),
    });
    if (wiktRes.ok) {
      const wiktJson = (await wiktRes.json()) as {
        query?: { pages?: Record<string, { title?: string; extract?: string }> };
      };
      const pages = wiktJson.query?.pages ? Object.values(wiktJson.query.pages) : [];
      const extract = pages[0]?.extract || '';
      if (extract) {
        const ipaMatch = extract.match(/\\([^\\\n]{1,40})\\/);
        if (ipaMatch) {
          phonetic = `/${ipaMatch[1]}/`;
        }
        const posMatch = extract.match(
          /===\s*(Nom commun|Nom propre|Verbe|Adjectif|Adverbe|Préposition|Conjonction|Interjection)[^=]*===/i,
        );
        if (posMatch) {
          partOfSpeech = posMatch[1].toLowerCase().replace('nom commun', 'nom');
        }
        const frSectionIdx = extract.indexOf('== Français ==');
        const body = frSectionIdx >= 0 ? extract.slice(frSectionIdx) : extract;
        const lines = body
          .split('\n')
          .map((l) => l.trim())
          .filter(
            (l) =>
              l.length > 18 &&
              !l.startsWith('=') &&
              !l.includes('\\') &&
              !/^\((?:XIIe|XIIIe|XIVe|XVe|XVIe|XVIIe|XVIIIe|XIXe|XXe)/i.test(l) &&
              !/^attesté/i.test(l),
          );
        if (lines.length > 0) {
          definition = lines[0].replace(/^\([^)]+\)\s*/, '').slice(0, 260);
          if (lines.length > 1 && lines[1].length > 15 && lines[1].length < 180) {
            example = lines[1];
          }
        }
      }
    }
  } catch {
    // Continue to Wikipedia fallback
  }

  if (!definition) {
    try {
      const wikiUrl = `https://fr.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(frenchWord)}`;
      const wikiRes = await fetch(wikiUrl, {
        headers: { 'User-Agent': 'Lexis/1.0' },
        signal: AbortSignal.timeout(4000),
      });
      if (wikiRes.ok) {
        const wikiJson = (await wikiRes.json()) as { extract?: string; title?: string };
        if (wikiJson.extract) {
          definition = wikiJson.extract.split('. ')[0].trim() + '.';
        }
      }
    } catch {
      // Ignore
    }
  }

  if (!arabicTranslation) {
    arabicTranslation = await translateTextFrAr(frenchWord, false);
  }

  if (!definition && !arabicTranslation) {
    return null;
  }

  const displayWord = frenchWord.charAt(0).toUpperCase() + frenchWord.slice(1);
  return {
    word: displayWord,
    partOfSpeech,
    phonetic,
    definition:
      definition || `Mot français correspondant à « ${arabicTranslation || displayWord} ».`,
    example: example || `Le mot « ${displayWord.toLowerCase()} » s'emploie couramment en français.`,
    arabic: arabicTranslation || '—',
    arabicTransliteration: isArabicInput ? frenchWord : 'Traduction arabe directe',
    category: 'Dictionnaire ouvert',
  };
}

async function runOpenLinguisticTutor(prompt: string, focusWord?: string) {
  let matches: LanguageToolMatch[] = [];
  try {
    const ltBody = new URLSearchParams({
      language: 'fr',
      text: prompt,
    });
    const ltRes = await fetch('https://api.languagetool.org/v2/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: ltBody.toString(),
      signal: AbortSignal.timeout(5000),
    });
    if (ltRes.ok) {
      const ltData = (await ltRes.json()) as { matches?: LanguageToolMatch[] };
      matches = Array.isArray(ltData.matches) ? ltData.matches : [];
    }
  } catch {
    matches = [];
  }

  const tokenRegex = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;
  const rawTokens: Array<{ word: string; start: number; end: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = tokenRegex.exec(prompt)) !== null) {
    rawTokens.push({
      word: m[0],
      start: m.index,
      end: m.index + m[0].length,
    });
  }

  const pickBestReplacement = (match: LanguageToolMatch, originalSlice: string): string | undefined => {
    const reps = match.replacements || [];
    if (!originalSlice.includes(' ')) {
      const singleWord = reps.find((r) => r.value && !r.value.includes(' '));
      if (singleWord) return singleWord.value;
    }
    return reps[0]?.value;
  };

  let correctedPrompt = prompt;
  const sortedDesc = [...matches].sort((a, b) => b.offset - a.offset);
  for (const match of sortedDesc) {
    const slice = prompt.slice(match.offset, match.offset + match.length);
    const rep = pickBestReplacement(match, slice);
    if (rep) {
      correctedPrompt =
        correctedPrompt.slice(0, match.offset) +
        rep +
        correctedPrompt.slice(match.offset + match.length);
    }
  }

  const uniqueWordsToTranslate = Array.from(
    new Set(
      rawTokens
        .map((t) => {
          const hit = matches.find((mt) => !(t.end <= mt.offset || t.start >= mt.offset + mt.length));
          return (hit && pickBestReplacement(hit, t.word)) || t.word;
        })
        .filter((w) => w.length >= 2)
        .slice(0, 14),
    ),
  );

  await Promise.all(uniqueWordsToTranslate.map((w) => translateTextFrAr(w, false)));

  const wordByWordAnalysis: WordCorrectionToken[] = await Promise.all(
    rawTokens.map(async (tok) => {
      const hit = matches.find(
        (mt) => !(tok.end <= mt.offset || tok.start >= mt.offset + mt.length),
      );
      const suggested = hit ? pickBestReplacement(hit, tok.word) : undefined;
      let status: WordCorrectionToken['status'] = 'correct';
      let corrected = tok.word;
      let explanation = 'Mot correct.';

      if (hit && suggested && suggested !== tok.word) {
        corrected = suggested;
        const issueType = hit.rule?.issueType || '';
        const catId = hit.rule?.category?.id || '';
        if (issueType === 'misspelling' || catId === 'TYPOS') {
          status = 'spelling';
        } else if (issueType === 'style' || catId === 'STYLE') {
          status = 'style';
        } else {
          status = 'grammar';
        }
        explanation = hit.shortMessage || hit.message || 'Correction suggérée.';
      } else if (hit) {
        status = 'style';
        explanation = hit.shortMessage || hit.message || 'Vérification grammaticale.';
      }

      const arabicMeaning = (await translateTextFrAr(corrected, false)) || '—';
      return {
        original: tok.word,
        corrected,
        status,
        explanation,
        arabicMeaning,
      };
    }),
  );

  const errorCount = wordByWordAnalysis.filter((w) => w.status !== 'correct').length;
  const overallFeedback =
    errorCount === 0
      ? 'Votre phrase est grammaticalement et orthographiquement correcte en français.'
      : `${errorCount} point${errorCount > 1 ? 's' : ''} corrigé${errorCount > 1 ? 's' : ''} mot par mot ci-dessus pour rendre votre français plus précis.`;

  const stopWords = new Set([
    'bonjour', 'salut', 'merci', 'pour', 'dans', 'avec', 'sans', 'entre', 'comment',
    'explique', 'expliquer', 'veux', 'apprendre', 'aprendre', 'mot', 'mots', 'arabe',
    'francais', 'français', 'traduction', 'definition', 'définition', 'phrase', 'frase',
    'peut', 'peux', 'dire', 'signifie', 'cest', 'quoi', 'quel', 'quelle', 'histoire',
    'sil', 'plait', 'plaît', 'moi', 'mon', 'ton', 'son', 'sont', 'une', 'des', 'les',
    'que', 'qui', 'est', 'lutiliser', 'utiliser', 'difference', 'differance', 'différence',
  ]);

  const candidateKeywords = wordByWordAnalysis
    .map((t) => t.corrected.toLowerCase())
    .filter((w) => w.length >= 3 && !stopWords.has(w));

  const targetKeyword = focusWord || candidateKeywords[0] || '';
  const lookedUp = targetKeyword ? await lookupOpenDictionary(targetKeyword) : null;
  const fullArabic = await translateTextFrAr(correctedPrompt, false);

  const aiResponseParts: string[] = [];
  if (lookedUp) {
    aiResponseParts.push(
      `À propos du mot « ${lookedUp.word} » (${lookedUp.partOfSpeech}, ${lookedUp.phonetic}) :`,
      `• Définition : ${lookedUp.definition}`,
      `• Traduction en arabe : ${lookedUp.arabic}`,
      `• Exemple : « ${lookedUp.example} »`,
    );
  }
  if (fullArabic) {
    aiResponseParts.push(`Traduction arabe de votre phrase corrigée : ${fullArabic}`);
  }
  if (aiResponseParts.length === 0) {
    aiResponseParts.push(
      `Voici votre phrase corrigée : « ${correctedPrompt} ». N'hésitez pas à mentionner un mot précis du dictionnaire pour recevoir sa définition et son exemple.`,
    );
  }

  const suggestedVocab = lookedUp
    ? [
        {
          word: lookedUp.word,
          arabic: lookedUp.arabic,
          definition: lookedUp.definition,
        },
      ]
    : [];

  return {
    engine: 'open-linguistic',
    wordByWordAnalysis,
    correctedPrompt,
    overallFeedback,
    aiResponse: aiResponseParts.join('\n\n'),
    suggestedVocab,
  };
}

export function createApiApp(): express.Express {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, geminiConfigured: hasGeminiKey() });
  });

  app.post('/api/ai-tutor', async (req, res) => {
    try {
      const { prompt, history, focusWord } = req.body as {
        prompt?: string;
        history?: Array<{ role: string; text: string }>;
        focusWord?: string;
      };

      if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
        res.status(400).json({ error: 'Veuillez saisir une phrase ou une question.' });
        return;
      }

      const trimmedPrompt = prompt.trim().slice(0, 1000);

      if (!hasGeminiKey()) {
        const openResult = await runOpenLinguisticTutor(trimmedPrompt, focusWord);
        res.json(openResult);
        return;
      }

      const ai = getAiClient();
      const historyContext =
        Array.isArray(history) && history.length > 0
          ? history
              .slice(-6)
              .map(
                (m) =>
                  `${m.role === 'user' ? 'Apprenant' : 'Tuteur'}: ${String(m.text).slice(0, 300)}`,
              )
              .join('\n')
          : '';

      const systemInstruction = `Tu es un professeur expert de langue française et de traduction arabe (Lexis).
Ta mission absolue en deux étapes AVANT de répondre à l'utilisateur :
1. Analyser et corriger le prompt de l'utilisateur MOT PAR MOT dans l'ordre exact de sa phrase.
   - Découpe le prompt en mots (conserve chaque mot dans "wordByWordAnalysis").
   - Pour chaque mot, indique:
     * "original": le mot exact écrit par l'utilisateur
     * "corrected": le mot corrigé (ou identique s'il est juste)
     * "status": "correct" si parfait, "spelling" si faute d'orthographe/accent/apostrophe, "grammar" si faute d'accord/conjugaison/préposition, ou "style" si reformulation plus naturelle
     * "explanation": explication brève et claire en français (ou "Mot correct" si juste)
     * "arabicMeaning": traduction arabe concise et précise de ce mot (avec voyelles si utile)
2. Produire "correctedPrompt": la phrase complète corrigée et fluide.
3. Produire "overallFeedback": un court bilan bienveillant et précis (1 à 2 phrases) sur la qualité du français utilisé.
4. Produire "aiResponse": ta vraie réponse pédagogique et complète à la demande de l'utilisateur, en français clair, enrichie d'exemples et de traductions arabes pertinentes.
5. Produire "suggestedVocab": 2 ou 3 mots du dictionnaire français liés au sujet avec leur définition et traduction arabe.
Ne saute aucun mot du prompt dans wordByWordAnalysis.`;

      const userContent = [
        focusWord ? `Mot étudié actuellement : ${String(focusWord).slice(0, 60)}` : '',
        historyContext ? `Contexte récent de la conversation :\n${historyContext}` : '',
        `Prompt à corriger mot par mot puis auquel répondre :\n"${trimmedPrompt}"`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userContent,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              wordByWordAnalysis: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    original: { type: Type.STRING },
                    corrected: { type: Type.STRING },
                    status: {
                      type: Type.STRING,
                      enum: ['correct', 'spelling', 'grammar', 'style'],
                    },
                    explanation: { type: Type.STRING },
                    arabicMeaning: { type: Type.STRING },
                  },
                  required: ['original', 'corrected', 'status', 'explanation', 'arabicMeaning'],
                },
              },
              correctedPrompt: { type: Type.STRING },
              overallFeedback: { type: Type.STRING },
              aiResponse: { type: Type.STRING },
              suggestedVocab: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    word: { type: Type.STRING },
                    arabic: { type: Type.STRING },
                    definition: { type: Type.STRING },
                  },
                  required: ['word', 'arabic', 'definition'],
                },
              },
            },
            required: [
              'wordByWordAnalysis',
              'correctedPrompt',
              'overallFeedback',
              'aiResponse',
              'suggestedVocab',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: "Le tuteur IA n'a pas renvoyé de réponse exploitable." });
        return;
      }

      const parsed = parseGeminiJson<Record<string, unknown>>(rawText);
      res.json({ engine: 'gemini', ...parsed });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur inattendue du serveur IA.';
      console.error('AI Tutor error:', message);
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/dictionary/lookup', async (req, res) => {
    try {
      const { query } = req.body as { query?: string };
      if (!query || typeof query !== 'string' || !query.trim()) {
        res.status(400).json({ error: 'Veuillez entrer un mot à rechercher.' });
        return;
      }

      const cleanQuery = query.trim().slice(0, 80);

      if (!hasGeminiKey()) {
        const entry = await lookupOpenDictionary(cleanQuery);
        if (!entry) {
          res.status(404).json({ error: `Aucune entrée trouvée pour « ${cleanQuery} ».` });
          return;
        }
        res.json(entry);
        return;
      }

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Donne l'entrée lexicographique complète pour le mot ou l'expression : "${cleanQuery}". Si le mot est en arabe, donne son équivalent français principal comme "word".`,
        config: {
          systemInstruction:
            "Tu es un lexicographe bilingue français-arabe. Réponds uniquement en JSON valide selon le schéma demandé, avec une définition claire, un exemple naturel en français, une transcription phonétique IPA, et la traduction arabe exacte avec voyelles (tashkeel) et translittération latine.",
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              word: { type: Type.STRING },
              partOfSpeech: { type: Type.STRING },
              phonetic: { type: Type.STRING },
              definition: { type: Type.STRING },
              example: { type: Type.STRING },
              arabic: { type: Type.STRING },
              arabicTransliteration: { type: Type.STRING },
              category: { type: Type.STRING },
            },
            required: [
              'word',
              'partOfSpeech',
              'phonetic',
              'definition',
              'example',
              'arabic',
              'arabicTransliteration',
              'category',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Entrée introuvable dans le dictionnaire IA.' });
        return;
      }

      res.json(parseGeminiJson<Record<string, unknown>>(rawText));
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Erreur lors de la recherche lexicographique.';
      console.error('Dictionary lookup error:', message);
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/tts', async (req, res) => {
    try {
      const { text, lang } = req.body as { text?: string; lang?: string };
      if (!text || typeof text !== 'string' || !text.trim()) {
        res.status(400).json({ error: 'Texte manquant pour la lecture audio.' });
        return;
      }

      const cleanText = text.trim().slice(0, 180);
      const targetLang = lang === 'ar-SA' ? 'ar-SA' : 'fr-FR';
      const cacheKey = `${targetLang}:${cleanText}`;
      const cached = ttsCache.get(cacheKey);
      if (cached) {
        const [mimeType, audioBase64] = cached.includes('|')
          ? cached.split('|', 2)
          : ['audio/mpeg', cached];
        res.json({ audioBase64, mimeType });
        return;
      }

      if (hasGeminiKey()) {
        try {
          const ttsAi = getTtsAiClient();
          const stylePrompt =
            targetLang === 'ar-SA'
              ? 'Clear, articulate Modern Standard Arabic pronunciation of this vocabulary word'
              : 'Clear, articulate French dictionary pronunciation of this vocabulary word';

          const response = await ttsAi.models.generateContent({
            model: 'gemini-3.8-flash-lite-tts',
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: cleanText,
                    speechMetadata: {
                      style: stylePrompt,
                    },
                  },
                ],
              },
            ],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: 'Kore' },
                },
              },
            },
          });

          const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
          if (base64Audio) {
            if (ttsCache.size >= 300) {
              const firstKey = ttsCache.keys().next().value;
              if (firstKey) ttsCache.delete(firstKey);
            }
            ttsCache.set(cacheKey, `audio/wav|${base64Audio}`);
            res.json({ audioBase64: base64Audio, mimeType: 'audio/wav' });
            return;
          }
        } catch {
          // Fall through cleanly to open multilingual TTS
        }
      }

      const tl = targetLang === 'ar-SA' ? 'ar' : 'fr';
      const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(cleanText)}&tl=${tl}&client=tw-ob`;
      const audioRes = await fetch(ttsUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          Referer: 'https://translate.google.com/',
        },
        signal: AbortSignal.timeout(5000),
      });

      if (!audioRes.ok) {
        res.status(502).json({ error: 'Service audio temporairement indisponible.' });
        return;
      }

      const arrayBuf = await audioRes.arrayBuffer();
      const base64Audio = Buffer.from(arrayBuf).toString('base64');
      if (!base64Audio) {
        res.status(502).json({ error: 'Audio vide.' });
        return;
      }

      if (ttsCache.size >= 300) {
        const firstKey = ttsCache.keys().next().value;
        if (firstKey) ttsCache.delete(firstKey);
      }
      ttsCache.set(cacheKey, `audio/mpeg|${base64Audio}`);
      res.json({ audioBase64: base64Audio, mimeType: 'audio/mpeg' });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur audio TTS.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/leaderboard', (_req, res) => {
    const humanEntries = readLeaderboard();
    res.json({ entries: mergeWithBotsSorted(humanEntries) });
  });

  app.post('/api/leaderboard', (req, res) => {
    try {
      const body = req.body as Partial<LeaderboardEntry>;
      const id = typeof body.id === 'string' ? body.id.trim().slice(0, 64) : '';
      const name = typeof body.name === 'string' ? body.name.trim().slice(0, 40) : '';

      if (!id || !/^[a-zA-Z0-9_-]+$/.test(id) || id.startsWith('bot_') || !name) {
        res.status(400).json({ error: 'Identifiant ou nom d’utilisateur invalide.' });
        return;
      }

      const entry: LeaderboardEntry = {
        id,
        name,
        country:
          typeof body.country === 'string' && body.country.trim().length > 0
            ? body.country.trim().slice(0, 40)
            : 'Monde',
        xp: Math.max(0, Math.min(1_000_000, Math.floor(Number(body.xp) || 0))),
        stars: Math.max(0, Math.min(26, Math.floor(Number(body.stars) || 0))),
        modulesCompleted: Math.max(0, Math.min(26, Math.floor(Number(body.modulesCompleted) || 0))),
        wordsLearned: Math.max(0, Math.min(10_000, Math.floor(Number(body.wordsLearned) || 0))),
        badgesCount: Math.max(0, Math.min(50, Math.floor(Number(body.badgesCount) || 0))),
        levelTitle:
          typeof body.levelTitle === 'string' ? body.levelTitle.trim().slice(0, 40) : 'Apprenti',
        updatedAt: new Date().toISOString(),
      };

      const entries = readLeaderboard().filter((item) => !item.id.startsWith('bot_'));
      const idx = entries.findIndex((item) => item.id === entry.id);
      if (idx >= 0) {
        entries[idx] = entry;
      } else {
        entries.push(entry);
      }

      const sortedHumans = entries
        .sort(
          (a, b) =>
            b.xp - a.xp ||
            b.stars - a.stars ||
            b.modulesCompleted - a.modulesCompleted ||
            a.name.localeCompare(b.name, 'fr'),
        )
        .slice(0, 5000);

      writeLeaderboard(sortedHumans);
      res.json({ entries: mergeWithBotsSorted(sortedHumans) });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Erreur lors de la sauvegarde du classement.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/profile/lookup', (req, res) => {
    try {
      const { name } = req.body as { name?: string };
      if (!name || typeof name !== 'string' || !name.trim()) {
        res.status(400).json({ found: false });
        return;
      }
      const key = name.trim().toLowerCase();
      const profiles = readProfiles();
      const profile = profiles[key];
      if (profile) {
        res.json({ found: true, progress: profile });
      } else {
        res.json({ found: false });
      }
    } catch {
      res.status(500).json({ found: false });
    }
  });

  app.post('/api/profile/sync', (req, res) => {
    try {
      const progress = req.body as { playerName?: string };
      const name = typeof progress?.playerName === 'string' ? progress.playerName.trim() : '';
      if (!name || name.length < 2) {
        res.status(400).json({ error: 'Nom d’utilisateur invalide.' });
        return;
      }
      const key = name.toLowerCase();
      const profiles = readProfiles();
      profiles[key] = progress;
      writeProfiles(profiles);
      res.json({ ok: true });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Erreur de sauvegarde profil.' });
    }
  });

  return app;
}
