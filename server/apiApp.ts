import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import {
  buildContextPhotoUrl,
  hasObjectRemap,
  isInherentlyHumanWord,
} from '../src/utils/wordImage.ts';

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
  femme: 'امْرَأَة',
  homme: 'رَجُل',
  enfant: 'طِفْل',
};

async function translateWithGoogle(text: string, reverse = false): Promise<{
  translated: string;
  transliteration: string;
  dictAlternatives: string[];
  definitions: Array<{ pos: string; def: string; ex: string }>;
  examples: string[];
} | null> {
  try {
    const sl = reverse ? 'ar' : 'fr';
    const tl = reverse ? 'fr' : 'ar';
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sl}&tl=${tl}&dt=t&dt=rm&dt=bd&dt=md&dt=ex&q=${encodeURIComponent(text)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
    if (!res.ok) return null;
    const data = (await res.json()) as unknown[];

    const segments = Array.isArray(data[0]) ? (data[0] as unknown[][]) : [];
    const translated = segments
      .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
      .join('')
      .trim();

    let transliteration = '';
    for (const seg of segments) {
      if (Array.isArray(seg) && seg[0] === null && typeof seg[2] === 'string' && seg[2].trim()) {
        transliteration = seg[2].trim();
        break;
      }
    }

    const dictAlternatives: string[] = [];
    if (Array.isArray(data[1])) {
      for (const posGroup of data[1] as unknown[][]) {
        if (Array.isArray(posGroup) && Array.isArray(posGroup[1])) {
          for (const alt of posGroup[1] as unknown[]) {
            if (typeof alt === 'string' && alt.trim()) {
              dictAlternatives.push(alt.trim());
            }
          }
        }
      }
    }

    const definitions: Array<{ pos: string; def: string; ex: string }> = [];
    if (Array.isArray(data[12])) {
      for (const posGroup of data[12] as unknown[][]) {
        const pos = typeof posGroup?.[0] === 'string' ? posGroup[0] : '';
        const items = Array.isArray(posGroup?.[1]) ? (posGroup[1] as unknown[][]) : [];
        for (const item of items) {
          const def = typeof item?.[0] === 'string' ? item[0].trim() : '';
          const ex = typeof item?.[2] === 'string' ? item[2].trim() : '';
          if (def) {
            definitions.push({ pos, def, ex });
          }
        }
      }
    }

    const examples: string[] = [];
    if (Array.isArray(data[13]) && Array.isArray(data[13][0])) {
      for (const exItem of data[13][0] as unknown[][]) {
        const rawEx = typeof exItem?.[0] === 'string' ? exItem[0] : '';
        const cleanedEx = rawEx.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
        if (cleanedEx && cleanedEx.length > 6 && !examples.includes(cleanedEx)) {
          examples.push(cleanedEx);
        }
      }
    }

    const finalTranslated =
      segments[0]?.[4] === 11 && dictAlternatives[0] ? dictAlternatives[0] : translated;
    const finalTranslit =
      segments[0]?.[4] === 11 && dictAlternatives[0] ? '' : transliteration;

    return {
      translated: finalTranslated,
      transliteration: finalTranslit,
      dictAlternatives,
      definitions,
      examples,
    };
  } catch {
    return null;
  }
}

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

  const googleRes = await translateWithGoogle(clean, reverse);
  if (
    googleRes?.translated &&
    (reverse || /[\u0600-\u06FF]/.test(googleRes.translated))
  ) {
    if (translationCache.size >= 500) {
      const first = translationCache.keys().next().value;
      if (first) translationCache.delete(first);
    }
    translationCache.set(cacheKey, googleRes.translated);
    return googleRes.translated;
  }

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

function inferVisualTheme(text: string): string {
  const lower = text.toLowerCase();
  if (/\b(vaisselle|aliment|aliments|cuisine|repas|fruit|légume|boisson|pain|gâteau|soupe|assiette|manger|boire|table)\b/i.test(lower)) return 'food';
  if (/\b(métal|alliage|chimie|physique|atome|science|fer|carbone|acier|énergie|biologie|math|outil|machine)\b/i.test(lower)) return 'science';
  if (/\b(étoile|soleil|lune|astre|planète|ciel|espace|univers|galaxie)\b/i.test(lower)) return 'astronomy';
  if (/\b(maison|bâtiment|habitation|immeuble|logement|palais|pont|porte|fenêtre|ville|architecture|mur|château|école)\b/i.test(lower)) return 'architecture';
  if (/\b(mer|océan|plage|vague|navire|bateau|poisson|lac|eau)\b/i.test(lower)) return 'ocean';
  if (/\b(arbre|fleur|forêt|plante|animal|oiseau|jardin|montagne|nature|rivière|pluie|neige)\b/i.test(lower)) return 'nature';
  if (/\b(musique|chanson|instrument|guitare|piano|violon|rythme|mélodie)\b/i.test(lower)) return 'music';
  if (/\b(peinture|dessin|sculpture|tableau|art|couleur|couleurs|musée|pinceau)\b/i.test(lower)) return 'art';
  if (/\b(voyage|route|chemin|train|avion|voiture|carte|boussole|pays)\b/i.test(lower)) return 'travel';
  if (/\b(lumière|flamme|feu|éclair|lampe|briller)\b/i.test(lower)) return 'light';
  if (/\b(courage|joie|amour|tristesse|peur|colère|esprit|sentiment|bonheur|paix)\b/i.test(lower)) return 'emotion';
  return 'literature';
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'");
}

async function fetchWiktionaryFrenchData(normalizedLemma: string): Promise<{
  partOfSpeech?: string;
  phonetic?: string;
  definitions: string[];
  examples: string[];
}> {
  const result: {
    partOfSpeech?: string;
    phonetic?: string;
    definitions: string[];
    examples: string[];
  } = { definitions: [], examples: [] };

  try {
    const wiktUrl = `https://fr.wiktionary.org/w/api.php?action=parse&prop=text&format=json&redirects=1&page=${encodeURIComponent(normalizedLemma)}`;
    const wiktRes = await fetch(wiktUrl, {
      headers: { 'User-Agent': 'LexisFrenchArabicDictionary/1.0 (https://lexis.app)' },
      signal: AbortSignal.timeout(5000),
    });
    if (!wiktRes.ok) return result;

    const wiktJson = (await wiktRes.json()) as { parse?: { text?: { '*'?: string } } };
    const fullHtml = wiktJson.parse?.text?.['*'] || '';
    if (!fullHtml) return result;

    // Restrict strictly to the French section (id="Français")
    const frIdx = fullHtml.search(/id="Fran(?:ç|%C3%A7)ais"/i);
    let frSection = frIdx >= 0 ? fullHtml.slice(frIdx) : fullHtml;
    const nextLangMatch = frSection.slice(200).search(/<h2[^>]*>/i);
    if (nextLangMatch >= 0) {
      frSection = frSection.slice(0, 200 + nextLangMatch);
    }

    // Find first grammatical POS section (skipping Étymologie!)
    const posRegex =
      /id="(Nom_commun|Nom_propre|Verbe|Adjectif|Adverbe|Pr(?:é|%C3%A9)position|Conjonction|Interjection)[^"]*"/i;
    const posHit = frSection.match(posRegex);
    if (posHit && posHit.index !== undefined) {
      const posBody = frSection.slice(posHit.index);
      const rawPos = posHit[1].toLowerCase().replace(/_/g, ' ');
      let basePos = rawPos === 'nom commun' ? 'nom' : decodeURIComponent(rawPos);

      // Extract IPA
      const apiMatch = posBody.match(/class="API"[^>]*>\\([^<\\]+)\\</i);
      if (apiMatch) {
        result.phonetic = `/${decodeHtmlEntities(apiMatch[1]).trim()}/`;
      }

      // Extract gender for nouns
      const lineBeforeOl = posBody.slice(0, Math.max(0, posBody.indexOf('<ol'))).replace(/<[^>]+>/g, ' ');
      if (basePos === 'nom') {
        if (/\bféminin\b/i.test(lineBeforeOl)) basePos = 'nom féminin';
        else if (/\bmasculin\b/i.test(lineBeforeOl)) basePos = 'nom masculin';
      }
      result.partOfSpeech = basePos;

      // Extract top-level <li> elements inside <ol> using tag depth tracking
      const olMatch = posBody.match(/<ol[^>]*>([\s\S]*?)<\/ol>/i);
      if (olMatch) {
        const olHtml = olMatch[1];
        const tagRe = /<\/?(?:ol|ul|li)\b[^>]*>/gi;
        const topChunks: string[] = [];
        let depth = 0;
        let currentStart = -1;
        let tm: RegExpExecArray | null;
        while ((tm = tagRe.exec(olHtml)) !== null) {
          const tag = tm[0].toLowerCase();
          const isClose = tag.startsWith('</');
          const isLi = /^<\/?li\b/.test(tag);
          if (!isClose) {
            if (isLi && depth === 0) {
              currentStart = tm.index + tm[0].length;
            }
            depth++;
          } else {
            depth = Math.max(0, depth - 1);
            if (isLi && depth === 0 && currentStart >= 0) {
              topChunks.push(olHtml.slice(currentStart, tm.index));
              currentStart = -1;
            }
          }
        }
        if (topChunks.length === 0) {
          topChunks.push(...olHtml.split(/<\/ul>\s*<\/li>/i));
        }

        for (const chunk of topChunks) {
          const defOnlyHtml = chunk.split(/<ul>/i)[0] || chunk;
          const cleanDef = decodeHtmlEntities(defOnlyHtml.replace(/<[^>]+>/g, ' '))
            .replace(/\s+/g, ' ')
            .trim();

          const isArchaic =
            /^\((?:Vieilli|Désuet|Rare|Archaïque|Manège)\)/i.test(cleanDef) ||
            /^(?:du|de l'|emprunté)/i.test(cleanDef);

          if (!isArchaic && cleanDef.length > 12) {
            result.definitions.push(cleanDef.slice(0, 280));
            const exMatches = [...chunk.matchAll(/<span class="example">([\s\S]*?)<\/span>/gi)];
            for (const em of exMatches) {
              const rawEx = decodeHtmlEntities(em[1].replace(/<[^>]+>/g, ' '))
                .replace(/\s*—\s*\([^)]*\)?.*$/, '')
                .replace(/\s+/g, ' ')
                .trim();
              if (rawEx.length >= 10 && rawEx.length <= 160 && result.examples.length < 3) {
                result.examples.push(rawEx);
              }
            }
          }
        }
      }
    }
  } catch {
    // Ignore Wiktionary parse errors
  }

  return result;
}

const WIKI_BAD_DESC_RE =
  /(prénom|patronyme|nom de famille|groupe de|chanson|album|film de|film sorti|série télévisée|commune française|commune belge|commune suisse|entreprise|marque|actrice|acteur|chanteur|chanteuse|footballeur|écrivain|peintre|bande dessinée|jeu vidéo|hélicoptère|navire|localité|homonymie|personne|homme|femme|métier|profession)/i;
const WIKI_BAD_FILE_RE =
  /(\.svg|\.gif|\.ogv|\.ogg|\.webm|\.pdf|\.tif|\.tiff|flag|blason|armoiries|map|carte|location|locator|logo|icon|diagram|chart|graph|symbol|emblem|question|disambig|commons-logo|no_image|placeholder|portrait|man|woman|people|person|child|boy|girl|face|selfie|soldier|king|queen|president|actor|actress|homme|femme|enfant|visage)/i;
const COMMONS_HUMAN_CAT_RE =
  /\b(men|man|women|woman|male|males|female|females|person|people|persons|human|humans|child|children|boy|boys|girl|girls|baby|babies|toddler|portrait|portraits|face|faces|headshot|selfie|king|queen|prince|princess|emperor|soldier|soldiers|warrior|warriors|farmer|farmers|worker|workers|doctor|doctors|nurse|teacher|teachers|student|students|musician|musicians|singer|singers|dancer|dancers|actor|actors|actress|actresses|president|politician|politicians|couple|couples|wedding|bride|groom|family|families|crowd|crowds|athlete|athletes|player|players|runner|runners|swimmer|cyclist|driver|pilot|pilots|chef|chefs|police|officer|officers|monk|monks|priest|priests|bishop|pope|lady|ladies|gentleman|nude|hand|hands|foot|feet|finger|fingers|eye|eyes|mouth|hair|beard|mustache|statue|statues|painting|paintings|bust|busts|sculpture|sculptures|fresco|pedestrian|pedestrians|spectator|spectators|visitor|visitors|tourist|tourists|smiling|standing|sitting|walking|holding|peasant|peasants|beggar|beggars|friends|friendship|adult|adults|audience|barefoot|hommes|femmes|enfants|fille|filles|garcon|garcons|visage|gens|personne|personnes|foule|famille|mariage|soldat|soldats|agriculteur|paysan|ami|amis|adulte|portrait|mme|monsieur|madame|anthropology|ethnology|clothing|fashion|costume|dress|dresses|anatomy)\b/i;

async function commonsFileHasHumans(thumbUrl: string): Promise<boolean> {
  try {
    const cleanUrl = thumbUrl.split('?')[0];
    const parts = cleanUrl.split('/');
    const rawName = cleanUrl.includes('/thumb/')
      ? parts[parts.length - 2]
      : parts[parts.length - 1];
    if (!rawName) return false;
    const fileTitle = `File:${decodeURIComponent(rawName).replace(/_/g, ' ')}`;
    const u = `https://commons.wikimedia.org/w/api.php?action=query&prop=categories&cllimit=200&format=json&titles=${encodeURIComponent(fileTitle)}`;
    const r = await fetch(u, {
      headers: { 'User-Agent': 'LexisFrenchArabicDictionary/1.0 (https://lexis.app)' },
      signal: AbortSignal.timeout(2500),
    });
    if (!r.ok) return false;
    const j = (await r.json()) as {
      query?: { pages?: Record<string, { categories?: Array<{ title?: string }> }> };
    };
    const pages = Object.values(j.query?.pages || {});
    for (const p of pages) {
      const cats = (p.categories || [])
        .map((c) => String(c.title || '').replace(/^Category:/, ''))
        .join(' | ');
      const cleaned = (fileTitle + ' | ' + cats)
        .replace(
          /\b(male|female)\s+(bird|duck|mallard|lion|deer|stag|cat|dog|horse|frog|spider|beetle|butterfly|bee|ant|fish|shark|turtle|lizard|snake|eagle|owl|fox|wolf|bear|monkey|ape|insect|chameleon|flower|plant|cone|blossom|part|connector|plug|jack|screw)\b/gi,
          '',
        )
        .replace(/\beye\s+of\s+(a\s+)?(storm|cyclone|hurricane|needle)\b/gi, '');
      if (COMMONS_HUMAN_CAT_RE.test(cleaned)) {
        return true;
      }
    }
  } catch {
    // Ignore transient Commons check failure
  }
  return false;
}

async function resolveWordImageUrl(
  frenchWord: string,
  definitionHint?: string,
): Promise<string | undefined> {
  const clean = frenchWord.trim();
  if (!clean) return undefined;

  if (hasObjectRemap(clean)) {
    return buildContextPhotoUrl(clean, definitionHint) ?? undefined;
  }
  if (isInherentlyHumanWord(clean, definitionHint)) {
    return undefined;
  }

  try {
    const wikiUrl = `https://fr.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(clean)}`;
    const wikiRes = await fetch(wikiUrl, {
      headers: { 'User-Agent': 'LexisFrenchArabicDictionary/1.0 (https://lexis.app)' },
      signal: AbortSignal.timeout(3500),
    });
    if (wikiRes.ok) {
      const wikiJson = (await wikiRes.json()) as {
        type?: string;
        description?: string;
        thumbnail?: { source?: string };
        originalimage?: { source?: string };
      };
      const thumb = wikiJson.thumbnail?.source || wikiJson.originalimage?.source;
      const desc = wikiJson.description || '';
      const filename = thumb ? thumb.split('?')[0].split('/').pop() || '' : '';
      const isDisambig =
        wikiJson.type === 'disambiguation' || WIKI_BAD_DESC_RE.test(desc);
      if (thumb && !isDisambig && !WIKI_BAD_FILE_RE.test(filename)) {
        const hasHumans = await commonsFileHasHumans(thumb);
        if (!hasHumans) {
          return thumb;
        }
      }
    }
  } catch {
    // Fallback to context-disambiguated human-free photo URL
  }

  return buildContextPhotoUrl(clean, definitionHint) ?? undefined;
}

function mapGooglePosToFrench(pos: string): string {
  const lower = pos.toLowerCase();
  if (lower === 'noun') return 'nom';
  if (lower === 'verb') return 'verbe';
  if (lower === 'adjective') return 'adjectif';
  if (lower === 'adverb') return 'adverbe';
  if (lower === 'preposition') return 'préposition';
  if (lower === 'conjunction') return 'conjonction';
  if (lower === 'pronoun') return 'pronom';
  if (lower === 'interjection') return 'interjection';
  return pos || 'nom';
}

async function fetchFrenchSentenceExamples(frenchWord: string): Promise<string[]> {
  try {
    const url = `https://tatoeba.org/en/api_v0/search?from=fra&query=${encodeURIComponent(frenchWord)}&sort=relevance`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'LexisFrenchArabicDictionary/1.0' },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return [];
    const json = (await res.json()) as { results?: Array<{ text?: string }> };
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of json.results || []) {
      const txt = (item.text || '').replace(/\s+/g, ' ').trim();
      const norm = txt.toLowerCase().replace(/[^a-zàâäéèêëîïôöùûüç0-9]/g, '');
      if (txt.length >= 10 && txt.length <= 120 && norm && !seen.has(norm)) {
        seen.add(norm);
        out.push(txt);
        if (out.length >= 3) break;
      }
    }
    return out;
  } catch {
    return [];
  }
}

async function lookupOpenDictionary(rawQuery: string): Promise<{
  word: string;
  partOfSpeech: string;
  phonetic: string;
  definition: string;
  example: string;
  examples: string[];
  arabic: string;
  arabicTransliteration: string;
  category: string;
  imageUrl?: string;
} | null> {
  const trimmed = rawQuery.trim();
  const isArabicInput = /[\u0600-\u06FF]/.test(trimmed);

  let frenchWord = trimmed;
  let arabicTranslation = '';
  let arabicTransliteration = '';

  if (isArabicInput) {
    arabicTranslation = trimmed;
    const fr = await translateTextFrAr(trimmed, true);
    if (fr) {
      frenchWord = fr.split(/[.,;!?]/)[0].trim();
    }
  }

  const strippedFrench = frenchWord
    .replace(/^(?:l['’]|le\s+|la\s+|les\s+|un\s+|une\s+|des\s+)/i, '')
    .trim();
  const effectiveFrench = strippedFrench || frenchWord;
  const normalizedLemma = effectiveFrench
    .toLowerCase()
    .replace(/^['"«»\s]+|['"«»\s.,!?]+$/g, '');

  const [googleData, wiktData, tatoebaExamples] = await Promise.all([
    translateWithGoogle(normalizedLemma, false),
    fetchWiktionaryFrenchData(normalizedLemma),
    fetchFrenchSentenceExamples(normalizedLemma),
  ]);

  if (!arabicTranslation && googleData?.translated) {
    arabicTranslation = googleData.translated;
  }
  if (!arabicTranslation) {
    arabicTranslation = await translateTextFrAr(effectiveFrench, false);
  }
  if (googleData?.transliteration) {
    arabicTransliteration = googleData.transliteration;
  }

  // Pick best modern French definition:
  // 1. Prefer Google Dictionary definition that has an everyday example (avoids rare/archaic #1 entries like equestrian 'assiette')
  // 2. Otherwise if Wiktionary has a rich modern definition and Google has no example or only a short/POS-mismatched gloss (like 'ordinateur' -> 'Ordinant.'), prefer Wiktionary
  // 3. Otherwise Google's first definition
  let partOfSpeech = wiktData.partOfSpeech || 'nom';
  const phonetic = wiktData.phonetic || `/${normalizedLemma}/`;
  let definition = '';
  const collectedExamples: string[] = [];

  const gDefs = googleData?.definitions || [];
  const primaryGDef = gDefs[0];
  const gDefWithRichEx = gDefs.find(
    (d) =>
      d.ex &&
      d.def.length > 28 &&
      !/^(?:de la couleur|en apposition)/i.test(d.def),
  );
  const primaryLooksSpecializedOrWeak =
    !primaryGDef ||
    (!primaryGDef.ex && primaryGDef.def.length < 32) ||
    (primaryGDef.pos === 'adjective' && gDefWithRichEx?.pos === 'noun') ||
    /\b(cavalier|selle|héraldique|blason|vénerie|fauconnerie|chasse|marine|escrime|manège)\b/i.test(
      primaryGDef.def,
    );

  const chosenGDef =
    primaryLooksSpecializedOrWeak && gDefWithRichEx
      ? gDefWithRichEx
      : primaryGDef || gDefWithRichEx;

  const preferWiktOverWeakGoogle =
    !chosenGDef ||
    (!chosenGDef.ex &&
      wiktData.definitions.length > 0 &&
      (chosenGDef.def.length < 25 ||
        (chosenGDef.pos === 'adjective' && Boolean(wiktData.partOfSpeech?.startsWith('nom')))));

  if (preferWiktOverWeakGoogle && wiktData.definitions.length > 0) {
    definition = wiktData.definitions[0];
  } else if (chosenGDef) {
    definition = chosenGDef.def;
    if (chosenGDef.ex) {
      collectedExamples.push(chosenGDef.ex);
    }
    if (chosenGDef.pos) {
      const mappedGooglePos = mapGooglePosToFrench(chosenGDef.pos);
      if (!wiktData.partOfSpeech || !wiktData.partOfSpeech.startsWith(mappedGooglePos)) {
        partOfSpeech = mappedGooglePos;
      }
    }
  } else if (wiktData.definitions.length > 0) {
    definition = wiktData.definitions[0];
  }

  if (!definition) {
    try {
      const wikiUrl = `https://fr.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(effectiveFrench)}`;
      const wikiRes = await fetch(wikiUrl, {
        headers: { 'User-Agent': 'LexisFrenchArabicDictionary/1.0' },
        signal: AbortSignal.timeout(3500),
      });
      if (wikiRes.ok) {
        const wikiJson = (await wikiRes.json()) as { extract?: string; description?: string };
        const isDisambig = (wikiJson.description || '').toLowerCase().includes('homonymie');
        if (!isDisambig && wikiJson.extract) {
          definition = wikiJson.extract.split('. ')[0].trim() + '.';
        }
      }
    } catch {
      // Ignore
    }
  }

  // Prefer natural full-sentence examples from Google Examples + Tatoeba, then Wiktionary
  const pushExample = (ex: string) => {
    if (collectedExamples.length >= 3) return;
    const norm = ex.toLowerCase().replace(/[^a-zàâäéèêëîïôöùûüç0-9]/g, '');
    const exists = collectedExamples.some(
      (c) => c.toLowerCase().replace(/[^a-zàâäéèêëîïôöùûüç0-9]/g, '') === norm,
    );
    if (!exists) collectedExamples.push(ex);
  };

  for (const ex of googleData?.examples || []) pushExample(ex);
  for (const ex of tatoebaExamples) pushExample(ex);
  for (const ex of wiktData.examples || []) pushExample(ex);

  if (!definition && !arabicTranslation) {
    return null;
  }

  const displayWord = effectiveFrench.charAt(0).toUpperCase() + effectiveFrench.slice(1);
  const finalDef =
    definition || `Mot français correspondant à « ${arabicTranslation || displayWord} ».`;
  const finalExamples =
    collectedExamples.length > 0
      ? collectedExamples
      : [`Voici un exemple simple avec le mot « ${displayWord.toLowerCase()} » en français.`];
  const resolvedImage = await resolveWordImageUrl(normalizedLemma, finalDef);

  return {
    word: displayWord,
    partOfSpeech,
    phonetic,
    definition: finalDef,
    example: finalExamples[0],
    examples: finalExamples,
    arabic: arabicTranslation || '—',
    arabicTransliteration: arabicTransliteration || (isArabicInput ? effectiveFrench : displayWord),
    category: inferVisualTheme(`${displayWord} ${finalDef}`),
    imageUrl: resolvedImage,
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

      if (hasGeminiKey()) {
        try {
          const ai = getAiClient();
          const response = await ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: `Utilise Google Search pour vérifier et fournir l'entrée lexicographique exacte en français et en arabe pour le mot : "${cleanQuery}".
Réponds UNIQUEMENT par un objet JSON valide (sans texte autour) avec les clés exactes :
{
  "word": "Mot français avec majuscule",
  "partOfSpeech": "nom masculin / nom féminin / verbe / adjectif...",
  "phonetic": "/transcription IPA/",
  "definition": "Définition claire, moderne et exacte en français (JAMAIS l'étymologie latine)",
  "example": "Une phrase d'exemple claire en français",
  "examples": ["Exemple 1 en français", "Exemple 2 en français"],
  "arabic": "Traduction arabe exacte avec tashkeel",
  "arabicTransliteration": "Translittération latine",
  "category": "Une seule valeur parmi: nature, astronomy, science, architecture, art, ocean, music, literature, travel, light, food, emotion"
}`,
            config: {
              tools: [{ googleSearch: {} }],
              systemInstruction:
                "Tu es un lexicographe expert bilingue français-arabe. Cherche sur Google pour vérifier la définition française moderne exacte (ex: pour assiette -> Récipient plat ou creux servant à contenir et à servir les aliments ; pour acier -> Alliage métallique très résistant composé de fer et de carbone), des phrases d'exemples naturelles, la nature grammaticale exacte et la traduction arabe exacte avec tashkeel (ex: assiette -> طَبَق ou صَحْن, acier -> فُولَاذ). Ne donne JAMAIS l'étymologie latine dans la définition.",
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            },
          });

          const rawText = (response.text ?? '').trim();
          const jsonMatch = rawText.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const parsed = parseGeminiJson<Record<string, unknown>>(jsonMatch[0]);
            if (parsed && parsed.word && parsed.definition && parsed.arabic) {
              const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
              const sources = Array.isArray(chunks)
                ? chunks
                    .map((c: { web?: { uri?: string; title?: string } }) =>
                      c.web?.uri
                        ? { title: c.web.title || 'Google Search', url: c.web.uri }
                        : null,
                    )
                    .filter((s): s is { title: string; url: string } => Boolean(s))
                    .slice(0, 3)
                : [];

              const resolvedImage = await resolveWordImageUrl(
                String(parsed.word),
                String(parsed.definition || ''),
              );
              const exList = Array.isArray(parsed.examples)
                ? parsed.examples.map(String).filter(Boolean)
                : parsed.example
                ? [String(parsed.example)]
                : [];

              res.json({
                ...parsed,
                example: exList[0] || String(parsed.example || ''),
                examples: exList,
                imageUrl: resolvedImage,
                sources,
              });
              return;
            }
          }
        } catch (geminiErr) {
          console.warn('Gemini Google Search lookup fallback to open dict:', geminiErr);
        }
      }

      const entry = await lookupOpenDictionary(cleanQuery);
      if (!entry) {
        res.status(404).json({ error: `Aucune entrée trouvée pour « ${cleanQuery} ».` });
        return;
      }
      res.json(entry);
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
