import { MODULES_A_TO_M } from './dictionaryAtoM';
import { MODULES_N_TO_Z } from './dictionaryNtoZ';
import { EXTRA_WORDS_A_TO_G } from './extraWordsAtoG';
import { EXTRA_WORDS_H_TO_M } from './extraWordsHtoM';
import { EXTRA_WORDS_N_TO_T } from './extraWordsNtoT';
import { EXTRA_WORDS_U_TO_Z } from './extraWordsUtoZ';
import { EXTRA_LEXICON_5000 } from './extraLexicon5000';
import type { AlphabetModule, DictionaryWord } from '../types';

const EXTRA_BY_LETTER: Record<string, DictionaryWord[]> = {
  ...EXTRA_WORDS_A_TO_G,
  ...EXTRA_WORDS_H_TO_M,
  ...EXTRA_WORDS_N_TO_T,
  ...EXTRA_WORDS_U_TO_Z,
};

function mergeModuleWords(
  baseWords: DictionaryWord[],
  curatedWords: DictionaryWord[],
  extendedWords: DictionaryWord[],
): DictionaryWord[] {
  const seenIds = new Set<string>();
  const seenNormalizedWords = new Set<string>();
  const merged: DictionaryWord[] = [];

  for (const w of [...baseWords, ...curatedWords, ...extendedWords]) {
    const normalized = w.word
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
    if (seenIds.has(w.id) || seenNormalizedWords.has(normalized)) {
      continue;
    }
    seenIds.add(w.id);
    seenNormalizedWords.add(normalized);
    merged.push(w);
  }

  return merged;
}

export const ALPHABET_MODULES: AlphabetModule[] = [
  ...MODULES_A_TO_M,
  ...MODULES_N_TO_Z,
].map((mod) => ({
  ...mod,
  words: mergeModuleWords(
    mod.words,
    EXTRA_BY_LETTER[mod.letter] || [],
    EXTRA_LEXICON_5000[mod.letter] || [],
  ),
}));

export const ALL_WORDS: DictionaryWord[] = ALPHABET_MODULES.flatMap((m) => m.words);

export function getModuleByLetter(letter: string): AlphabetModule | undefined {
  return ALPHABET_MODULES.find((m) => m.letter === letter.toUpperCase());
}
