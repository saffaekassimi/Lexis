import lexiconRaw from './lexicon5000.json';
import type { DictionaryWord, VisualTheme } from '../types';

interface PackedLexicon {
  themes: string[];
  motifs: string[];
  letters: string[];
  rows: Array<[number, string, string, string, string, string, string, string, number, number]>;
}

const PACKED = lexiconRaw as PackedLexicon;

function slugify(word: string): string {
  return word
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const EXTRA_LEXICON_5000: Record<string, DictionaryWord[]> = (() => {
  const map: Record<string, DictionaryWord[]> = {};
  for (const letter of PACKED.letters) {
    map[letter] = [];
  }

  for (const [lIdx, word, partOfSpeech, phonetic, definition, example, arabic, arabicTransliteration, tIdx, mIdx] of PACKED.rows) {
    const letter = PACKED.letters[lIdx] || 'A';
    const lower = letter.toLowerCase();
    const theme = (PACKED.themes[tIdx] || 'literature') as VisualTheme;
    const motif = PACKED.motifs[mIdx] || 'books';

    map[letter].push({
      id: `${lower}-${slugify(word)}`,
      letter,
      word,
      partOfSpeech,
      phonetic,
      definition,
      example,
      arabic,
      arabicTransliteration,
      visualTheme: theme,
      motif,
    });
  }

  return map;
})();
