import { MODULES_A_TO_M } from './dictionaryAtoM';
import { MODULES_N_TO_Z } from './dictionaryNtoZ';
import type { AlphabetModule, DictionaryWord } from '../types';

export const ALPHABET_MODULES: AlphabetModule[] = [
  ...MODULES_A_TO_M,
  ...MODULES_N_TO_Z,
];

export const ALL_WORDS: DictionaryWord[] = ALPHABET_MODULES.flatMap((m) => m.words);

export function getModuleByLetter(letter: string): AlphabetModule | undefined {
  return ALPHABET_MODULES.find((m) => m.letter === letter.toUpperCase());
}
