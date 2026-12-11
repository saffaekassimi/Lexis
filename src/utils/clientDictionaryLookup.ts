import { ALL_WORDS } from '../data/dictionary';
import { buildContextPhotoUrl, normalizeWordKey } from './wordImage';

export interface LookupDictionaryResult {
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
  sources?: Array<{ title: string; url: string }>;
}

function inferCategory(text: string): string {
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

function stripArabicDiacritics(str: string): string {
  return str.replace(/[\u064B-\u065F\u0670]/g, '').trim();
}

function findInLocalDictionary(query: string): LookupDictionaryResult | null {
  const trimmed = query.trim();
  const isArabic = /[\u0600-\u06FF]/.test(trimmed);
  const normQuery = isArabic ? stripArabicDiacritics(trimmed) : normalizeWordKey(trimmed);

  const match = ALL_WORDS.find((w) => {
    if (isArabic) {
      return stripArabicDiacritics(w.arabic) === normQuery;
    }
    return normalizeWordKey(w.word) === normQuery;
  });

  if (!match) return null;

  return {
    word: match.word,
    partOfSpeech: match.partOfSpeech,
    phonetic: match.phonetic,
    definition: match.definition,
    example: match.example,
    examples: match.examples && match.examples.length > 0 ? match.examples : [match.example],
    arabic: match.arabic,
    arabicTransliteration: match.arabicTransliteration,
    category: match.visualTheme,
    imageUrl: match.imageUrl || buildContextPhotoUrl(match.word, match.definition) || undefined,
    sources: match.sources,
  };
}

async function translateMyMemory(text: string, reverse = false): Promise<string> {
  try {
    const pair = reverse ? 'ar|fr' : 'fr|ar';
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${pair}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return '';
    const data = (await res.json()) as { responseData?: { translatedText?: string } };
    const translated = (data.responseData?.translatedText || '').trim();
    if (
      translated &&
      !translated.toLowerCase().includes('mymemory') &&
      (reverse || /[\u0600-\u06FF]/.test(translated))
    ) {
      return translated;
    }
  } catch {
    // Ignore transient failure
  }
  return '';
}

async function fetchWiktionaryClient(lemma: string): Promise<{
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
    const url = `https://fr.wiktionary.org/w/api.php?action=parse&prop=text&format=json&redirects=1&origin=*&page=${encodeURIComponent(lemma)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return result;
    const json = (await res.json()) as { parse?: { text?: { '*'?: string } } };
    const html = json.parse?.text?.['*'] || '';
    if (!html) return result;

    const frIdx = html.search(/id="Fran(?:ç|%C3%A7)ais"/i);
    let frSection = frIdx >= 0 ? html.slice(frIdx) : html;
    const nextLang = frSection.slice(200).search(/<h2[^>]*>/i);
    if (nextLang >= 0) frSection = frSection.slice(0, 200 + nextLang);

    const posRegex =
      /id="(Nom_commun|Nom_propre|Verbe|Adjectif|Adverbe|Pr(?:é|%C3%A9)position|Conjonction|Interjection)[^"]*"/i;
    const posHit = frSection.match(posRegex);
    if (!posHit || posHit.index === undefined) return result;

    const posBody = frSection.slice(posHit.index);
    const rawPos = decodeURIComponent(posHit[1]).toLowerCase().replace(/_/g, ' ');
    let basePos = rawPos === 'nom commun' ? 'nom' : rawPos;

    if (typeof DOMParser !== 'undefined') {
      const doc = new DOMParser().parseFromString(posBody, 'text/html');
      const apiEl = doc.querySelector('.API');
      if (apiEl?.textContent) {
        const cleanedIpa = apiEl.textContent.replace(/^[\\/\s]+|[\\/\s]+$/g, '').trim();
        if (cleanedIpa) result.phonetic = `/${cleanedIpa}/`;
      }
      if (basePos === 'nom') {
        const olEl = doc.querySelector('ol');
        const beforeOlText = olEl
          ? posBody.slice(0, posBody.indexOf('<ol')).replace(/<[^>]+>/g, ' ')
          : '';
        if (/\bféminin\b/i.test(beforeOlText)) basePos = 'nom féminin';
        else if (/\bmasculin\b/i.test(beforeOlText)) basePos = 'nom masculin';
      }
      result.partOfSpeech = basePos;

      const listItems = doc.querySelectorAll('ol > li');
      listItems.forEach((li) => {
        const clone = li.cloneNode(true) as HTMLElement;
        clone.querySelectorAll('ul, ol').forEach((sub) => sub.remove());
        const defText = (clone.textContent || '').replace(/\s+/g, ' ').trim();
        const isArchaic =
          /^\((?:Vieilli|Désuet|Rare|Archaïque|Manège)\)/i.test(defText) ||
          /^(?:du|de l'|emprunté)/i.test(defText);
        if (!isArchaic && defText.length > 12 && result.definitions.length < 2) {
          result.definitions.push(defText.slice(0, 260));
        }

        li.querySelectorAll('.example').forEach((exEl) => {
          const exText = (exEl.textContent || '')
            .replace(/\s*—\s*\([^)]*\)?.*$/, '')
            .replace(/\s+/g, ' ')
            .trim();
          if (exText.length >= 10 && exText.length <= 160 && result.examples.length < 3) {
            result.examples.push(exText);
          }
        });
      });
    }
  } catch {
    // Ignore client Wiktionary parse error
  }
  return result;
}

async function fetchWikipediaSummaryClient(word: string): Promise<string> {
  try {
    const url = `https://fr.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(word)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return '';
    const json = (await res.json()) as { extract?: string; description?: string };
    const isDisambig = (json.description || '').toLowerCase().includes('homonymie');
    if (!isDisambig && json.extract) {
      return json.extract.split('. ')[0].trim() + '.';
    }
  } catch {
    // Ignore
  }
  return '';
}

async function clientFallbackLookup(rawQuery: string): Promise<LookupDictionaryResult> {
  const localHit = findInLocalDictionary(rawQuery);
  if (localHit) {
    return localHit;
  }

  const trimmed = rawQuery.trim().slice(0, 80);
  const isArabicInput = /[\u0600-\u06FF]/.test(trimmed);

  let frenchWord = trimmed;
  let arabicTranslation = '';

  if (isArabicInput) {
    arabicTranslation = trimmed;
    const fr = await translateMyMemory(trimmed, true);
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

  // Check local dictionary again after stripping article or translating Arabic -> French
  const localAfterStrip = findInLocalDictionary(normalizedLemma);
  if (localAfterStrip) {
    return localAfterStrip;
  }

  const [wiktData, wikiDef, translatedAr] = await Promise.all([
    fetchWiktionaryClient(normalizedLemma),
    fetchWikipediaSummaryClient(effectiveFrench),
    arabicTranslation ? Promise.resolve(arabicTranslation) : translateMyMemory(effectiveFrench, false),
  ]);

  const finalArabic = arabicTranslation || translatedAr;
  const definition = wiktData.definitions[0] || wikiDef;

  if (!definition && !finalArabic) {
    throw new Error(`Impossible de trouver le mot « ${trimmed} ». Vérifiez l'orthographe.`);
  }

  const displayWord = effectiveFrench.charAt(0).toUpperCase() + effectiveFrench.slice(1);
  const finalDef =
    definition || `Mot français correspondant à « ${finalArabic || displayWord} ».`;
  const finalExamples =
    wiktData.examples.length > 0
      ? wiktData.examples
      : [`Voici un exemple simple avec le mot « ${displayWord.toLowerCase()} » en français.`];

  const imageUrl = buildContextPhotoUrl(normalizedLemma, finalDef) ?? undefined;

  return {
    word: displayWord,
    partOfSpeech: wiktData.partOfSpeech || 'nom',
    phonetic: wiktData.phonetic || `/${normalizedLemma}/`,
    definition: finalDef,
    example: finalExamples[0],
    examples: finalExamples,
    arabic: finalArabic || '—',
    arabicTransliteration: isArabicInput ? effectiveFrench : displayWord,
    category: inferCategory(`${displayWord} ${finalDef}`),
    imageUrl,
  };
}

export async function lookupDictionaryWord(rawQuery: string): Promise<LookupDictionaryResult> {
  const cleanQuery = rawQuery.trim();
  if (!cleanQuery) {
    throw new Error('Veuillez saisir un mot.');
  }

  try {
    const response = await fetch('/api/dictionary/lookup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: cleanQuery }),
      signal: AbortSignal.timeout(15000),
    });

    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = (await response.json()) as Partial<LookupDictionaryResult> & { error?: string };
      if (response.ok && data && data.word && data.definition && data.arabic) {
        const examples = Array.isArray(data.examples)
          ? data.examples.map(String).filter(Boolean)
          : data.example
          ? [String(data.example)]
          : [];
        return {
          word: String(data.word),
          partOfSpeech: String(data.partOfSpeech || 'nom'),
          phonetic: String(data.phonetic || `/${String(data.word).toLowerCase()}/`),
          definition: String(data.definition),
          example: examples[0] || String(data.example || ''),
          examples,
          arabic: String(data.arabic),
          arabicTransliteration: String(data.arabicTransliteration || data.word),
          category: String(data.category || 'literature'),
          imageUrl: typeof data.imageUrl === 'string' && data.imageUrl ? data.imageUrl : undefined,
          sources: Array.isArray(data.sources) ? data.sources : undefined,
        };
      }
      // If server returned 404 for unknown word, still try client fallback just in case
      if (response.status >= 400 && response.status < 500 && response.status !== 404 && data.error) {
        throw new Error(data.error);
      }
    }
  } catch (err) {
    // Only rethrow explicit 400 validation errors from server
    if (err instanceof Error && err.message.startsWith('Veuillez')) {
      throw err;
    }
  }

  return clientFallbackLookup(cleanQuery);
}
