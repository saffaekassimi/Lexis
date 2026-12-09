import type { DictionaryWord, VisualTheme } from '../types';

export type WordTuple = [
  word: string,
  partOfSpeech: string,
  phonetic: string,
  definition: string,
  example: string,
  arabic: string,
  arabicTransliteration: string,
  visualTheme: VisualTheme,
  motif: string,
];

function slugify(word: string): string {
  return word
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function buildWordsForLetter(letter: string, tuples: WordTuple[]): DictionaryWord[] {
  const upper = letter.toUpperCase();
  const lower = upper.toLowerCase();
  return tuples.map(
    ([
      word,
      partOfSpeech,
      phonetic,
      definition,
      example,
      arabic,
      arabicTransliteration,
      visualTheme,
      motif,
    ]) => {
      const len = word.length;
      const difficulty: 'facile' | 'moyen' | 'difficile' | 'expert' =
        len <= 5 ? 'facile' : len <= 8 ? 'moyen' : len <= 11 ? 'difficile' : 'expert';
      return {
        id: `${lower}-${slugify(word)}`,
        letter: upper,
        word,
        partOfSpeech,
        phonetic,
        definition,
        example,
        arabic,
        arabicTransliteration,
        visualTheme,
        motif,
        difficulty,
      };
    },
  );
}
