import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Heart,
  RotateCcw,
  Star,
  Volume2,
  XCircle,
} from 'lucide-react';
import { ALL_WORDS } from '../data/dictionary';
import type { AlphabetModule, DictionaryWord } from '../types';
import { speakText } from '../utils/speech';

type QuestionKind = 'ar-to-fr' | 'fr-to-ar' | 'fr-to-def' | 'def-to-fr';

interface QuizOption {
  id: string;
  label: string;
  subLabel?: string;
  isArabicOption?: boolean;
}

interface QuizQuestion {
  id: string;
  kind: QuestionKind;
  word: DictionaryWord;
  promptLabel: string;
  promptMain: string;
  promptSub?: string;
  isArabicPrompt: boolean;
  canSpeakPrompt: boolean;
  speakTextValue: string;
  speakLang: 'fr-FR' | 'ar-SA';
  options: QuizOption[];
  correctOptionId: string;
  explanation: string;
}

interface ModuleQuizProps {
  module: AlphabetModule;
  alreadyCompleted: boolean;
  onCancel: () => void;
  onComplete: (result: {
    score: number;
    total: number;
    passed: boolean;
    xpEarned: number;
  }) => void;
}

const MAX_HEARTS = 3;
const QUESTIONS_PER_QUIZ = 16; // 4 questions x 4 question types

function deterministicShuffle<T>(items: T[], seed: number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = (seed * (i + 3) + i * 7) % (i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function pickSameLetterDistractors(
  moduleWords: DictionaryWord[],
  target: DictionaryWord,
  count: number,
  seed: number,
): DictionaryWord[] {
  const pool = moduleWords.filter((w) => w.id !== target.id && w.word !== target.word);
  if (pool.length <= count) return pool;
  const selected: DictionaryWord[] = [];
  const usedIds = new Set<string>([target.id]);
  let cursor = (seed * 17 + target.word.charCodeAt(0) * 5) % pool.length;
  const step = Math.max(1, (seed % 7) + 3);

  let guard = 0;
  while (selected.length < count && guard < pool.length * 3) {
    const cand = pool[cursor % pool.length];
    if (!usedIds.has(cand.id)) {
      usedIds.add(cand.id);
      selected.push(cand);
    }
    cursor += step;
    guard++;
  }
  return selected;
}

function pickGlobalDistractors(
  target: DictionaryWord,
  count: number,
  seed: number,
  requireDistinctArabic = false,
): DictionaryWord[] {
  const pool = ALL_WORDS;
  const selected: DictionaryWord[] = [];
  const usedIds = new Set<string>([target.id]);
  const usedArabic = new Set<string>([target.arabic.trim()]);
  const usedDefs = new Set<string>([target.definition.trim()]);

  let cursor = (seed * 97 + target.word.charCodeAt(0) * 19) % pool.length;
  const step = 131 + (seed % 29);

  let guard = 0;
  while (selected.length < count && guard < pool.length) {
    const cand = pool[cursor % pool.length];
    const okAr = !requireDistinctArabic || !usedArabic.has(cand.arabic.trim());
    const okDef = !usedDefs.has(cand.definition.trim());
    if (!usedIds.has(cand.id) && okAr && okDef && cand.word !== target.word) {
      usedIds.add(cand.id);
      usedArabic.add(cand.arabic.trim());
      usedDefs.add(cand.definition.trim());
      selected.push(cand);
    }
    cursor += step;
    guard++;
  }
  return selected;
}

function buildQuizQuestions(module: AlphabetModule, attemptSeed: number): QuizQuestion[] {
  const totalWords = module.words.length;
  const questionCount = Math.min(QUESTIONS_PER_QUIZ, totalWords);

  // Pick a spread of words across the module that rotates with attemptSeed
  const shuffledModuleWords = deterministicShuffle(module.words, attemptSeed * 13 + module.index);
  const chosenWords = shuffledModuleWords.slice(0, questionCount);

  const kinds: QuestionKind[] = ['ar-to-fr', 'fr-to-ar', 'fr-to-def', 'def-to-fr'];

  return chosenWords.map((word, index) => {
    const kind = kinds[index % kinds.length];
    const seed = attemptSeed * 31 + index * 11 + module.index;

    if (kind === 'ar-to-fr') {
      // Type 1: Arabic word -> 3 French words starting with the SAME letter
      const distractors = pickSameLetterDistractors(module.words, word, 2, seed);
      const rawOptions: QuizOption[] = [
        {
          id: word.id,
          label: word.word,
          subLabel: word.partOfSpeech,
        },
        ...distractors.map((d) => ({
          id: d.id,
          label: d.word,
          subLabel: d.partOfSpeech,
        })),
      ];
      return {
        id: `${word.id}-t1-${attemptSeed}`,
        kind,
        word,
        promptLabel: `Question 1/4 · Mot arabe → 3 mots français en « ${module.letter} »`,
        promptMain: word.arabic,
        promptSub: `Translittération : ${word.arabicTransliteration}`,
        isArabicPrompt: true,
        canSpeakPrompt: true,
        speakTextValue: word.arabic,
        speakLang: 'ar-SA',
        options: deterministicShuffle(rawOptions, seed + 3),
        correctOptionId: word.id,
        explanation: `${word.arabic} (${word.arabicTransliteration}) correspond au mot français « ${word.word} » : ${word.definition}`,
      };
    }

    if (kind === 'fr-to-ar') {
      // Type 2: French word -> 3 Arabic words
      const distractors = pickGlobalDistractors(word, 2, seed, true);
      const rawOptions: QuizOption[] = [
        {
          id: word.id,
          label: word.arabic,
          subLabel: word.arabicTransliteration,
          isArabicOption: true,
        },
        ...distractors.map((d) => ({
          id: d.id,
          label: d.arabic,
          subLabel: d.arabicTransliteration,
          isArabicOption: true,
        })),
      ];
      return {
        id: `${word.id}-t2-${attemptSeed}`,
        kind,
        word,
        promptLabel: 'Question 2/4 · Mot français → 3 traductions arabes',
        promptMain: word.word,
        promptSub: `${word.partOfSpeech} · ${word.phonetic}`,
        isArabicPrompt: false,
        canSpeakPrompt: true,
        speakTextValue: word.word,
        speakLang: 'fr-FR',
        options: deterministicShuffle(rawOptions, seed + 5),
        correctOptionId: word.id,
        explanation: `« ${word.word} » se traduit en arabe par ${word.arabic} (${word.arabicTransliteration}).`,
      };
    }

    if (kind === 'fr-to-def') {
      // Type 3: French word -> 3 distinct definition sentences of 3 different words
      const distractors = pickGlobalDistractors(word, 2, seed, false);
      const rawOptions: QuizOption[] = [
        {
          id: word.id,
          label: word.definition,
        },
        ...distractors.map((d) => ({
          id: d.id,
          label: d.definition,
        })),
      ];
      return {
        id: `${word.id}-t3-${attemptSeed}`,
        kind,
        word,
        promptLabel: 'Question 3/4 · Mot français → 3 phrases de sens différents',
        promptMain: word.word,
        promptSub: `${word.partOfSpeech} · ${word.phonetic}`,
        isArabicPrompt: false,
        canSpeakPrompt: true,
        speakTextValue: word.word,
        speakLang: 'fr-FR',
        options: deterministicShuffle(rawOptions, seed + 7),
        correctOptionId: word.id,
        explanation: `Le sens exact de « ${word.word} » est : ${word.definition} (en arabe : ${word.arabic}).`,
      };
    }

    // Type 4: French definition / meaning -> 3 French words starting with the SAME letter
    const distractors = pickSameLetterDistractors(module.words, word, 2, seed + 9);
    const rawOptions: QuizOption[] = [
      {
        id: word.id,
        label: word.word,
        subLabel: `${word.partOfSpeech} · ${word.phonetic}`,
      },
      ...distractors.map((d) => ({
        id: d.id,
        label: d.word,
        subLabel: `${d.partOfSpeech} · ${d.phonetic}`,
      })),
    ];
    return {
      id: `${word.id}-t4-${attemptSeed}`,
      kind,
      word,
      promptLabel: `Question 4/4 · Définition → 3 mots français en « ${module.letter} »`,
      promptMain: word.definition,
      promptSub: `Classe grammaticale : ${word.partOfSpeech}`,
      isArabicPrompt: false,
      canSpeakPrompt: false,
      speakTextValue: word.word,
      speakLang: 'fr-FR',
      options: deterministicShuffle(rawOptions, seed + 11),
      correctOptionId: word.id,
      explanation: `Cette définition décrit « ${word.word} » (${word.arabic}).`,
    };
  });
}

export function ModuleQuiz({ module, alreadyCompleted, onCancel, onComplete }: ModuleQuizProps) {
  const [attemptSeed, setAttemptSeed] = useState(1);
  const questions = useMemo(() => buildQuizQuestions(module, attemptSeed), [module, attemptSeed]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [finished, setFinished] = useState(false);

  const currentQuestion = questions[currentIndex];
  const hasAnswered = selectedOptionId !== null;
  const isCorrect = hasAnswered && selectedOptionId === currentQuestion.correctOptionId;
  const heartsRemaining = Math.max(0, MAX_HEARTS - mistakes);
  const heartsDepleted = mistakes >= MAX_HEARTS;

  const handleSelectOption = (optionId: string) => {
    if (hasAnswered) return;
    setSelectedOptionId(optionId);
    if (optionId === currentQuestion.correctOptionId) {
      setCorrectCount((c) => c + 1);
    } else {
      setMistakes((m) => m + 1);
    }
  };

  const handleNext = () => {
    if (!hasAnswered) return;

    if (heartsDepleted || currentIndex + 1 >= questions.length) {
      const finalScore = correctCount;
      const passed = !heartsDepleted && finalScore >= Math.max(1, questions.length - 2);
      const questionXp = finalScore * 25;
      const completionBonus = passed ? (alreadyCompleted ? 40 : 150) : 10;
      const perfectBonus = passed && mistakes === 0 ? 50 : 0;
      const xpEarned = questionXp + completionBonus + perfectBonus;

      setFinished(true);
      onComplete({
        score: finalScore,
        total: questions.length,
        passed,
        xpEarned,
      });
    } else {
      setCurrentIndex((i) => i + 1);
      setSelectedOptionId(null);
    }
  };

  const handleRetry = () => {
    setAttemptSeed((s) => s + 1);
    setCurrentIndex(0);
    setSelectedOptionId(null);
    setCorrectCount(0);
    setMistakes(0);
    setFinished(false);
  };

  if (finished) {
    const passed = !heartsDepleted && correctCount >= Math.max(1, questions.length - 2);
    return (
      <div className="lexis-surface mx-auto max-w-2xl rounded-2xl border p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <p className="lexis-accent-text text-xs font-medium">
              Bilan du quiz · Module {module.letter}
            </p>
            <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
              {passed
                ? 'Module validé avec succès'
                : heartsDepleted
                ? '3 cœurs de vie épuisés'
                : 'Poursuivez votre entraînement'}
            </h2>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800">
            {passed ? (
              <Star className="h-6 w-6 fill-amber-400 text-amber-500" />
            ) : (
              <Heart className="h-6 w-6 text-rose-500" />
            )}
          </div>
        </div>

        <div className="mb-5 flex items-center gap-2">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Cœurs restants :
          </span>
          <div
            className="flex items-center gap-1"
            aria-label={`${heartsRemaining} cœurs restants sur 3`}
          >
            {Array.from({ length: MAX_HEARTS }).map((_, idx) => (
              <Heart
                key={idx}
                className={`h-4 w-4 ${
                  idx < heartsRemaining
                    ? 'fill-rose-500 text-rose-500'
                    : 'text-slate-300 dark:text-slate-700'
                }`}
              />
            ))}
          </div>
          <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
            ({heartsRemaining} / {MAX_HEARTS})
          </span>
        </div>

        <p className="mb-6 text-base text-slate-600 dark:text-slate-300">
          Vous avez obtenu{' '}
          <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
            {correctCount} / {questions.length}
          </span>{' '}
          bonnes réponses ({mistakes} faute{mistakes > 1 ? 's' : ''}).{' '}
          {passed
            ? 'Vous avez conservé vos cœurs : le module suivant est désormais ouvert et votre étoile a été ajoutée.'
            : 'Vous avez atteint la limite de 3 fautes. Recommencez avec 3 nouveaux cœurs et une nouvelle série de mots pour valider ce module.'}
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Nouvelle série (3 cœurs)</span>
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="lexis-gradient inline-flex min-h-10 items-center gap-2 rounded-lg px-5 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-95 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Retour au module</span>
          </button>
        </div>
      </div>
    );
  }

  const progressPct = Math.round(
    ((currentIndex + (hasAnswered ? 1 : 0)) / questions.length) * 100,
  );

  return (
    <div className="lexis-surface mx-auto max-w-2xl rounded-2xl border p-6 shadow-sm sm:p-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap shrink-0 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Quitter le quiz</span>
        </button>

        {/* 3 Hearts Life Counter */}
        <div
          className="flex items-center gap-2 rounded-lg border border-rose-100 bg-rose-50/70 px-3 py-1.5 dark:border-rose-900/50 dark:bg-rose-950/30"
          aria-label={`Vies restantes : ${heartsRemaining} cœurs sur ${MAX_HEARTS}`}
        >
          <div className="flex items-center gap-1">
            {Array.from({ length: MAX_HEARTS }).map((_, idx) => {
              const alive = idx < heartsRemaining;
              return (
                <Heart
                  key={idx}
                  className={`h-4 w-4 transition-transform ${
                    alive
                      ? 'fill-rose-500 text-rose-500'
                      : 'scale-90 text-slate-300 dark:text-slate-700'
                  }`}
                />
              );
            })}
          </div>
          <span className="font-mono text-xs font-semibold text-rose-700 tabular-nums dark:text-rose-300">
            {heartsRemaining}/{MAX_HEARTS} cœurs
          </span>
        </div>

        <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
          <span className="font-mono tabular-nums">
            Question {currentIndex + 1} / {questions.length}
          </span>
          <span aria-hidden="true">·</span>
          <span className="lexis-accent-text font-mono font-medium tabular-nums">
            Score {correctCount}
          </span>
        </div>
      </div>

      <div className="mb-6 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          className="lexis-gradient h-full rounded-full transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="mb-6">
        <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
          Module {module.letter} · {currentQuestion.promptLabel} (3 choix · 3 cœurs)
        </p>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {currentQuestion.isArabicPrompt ? (
            <h2
              className="arabic-script text-4xl font-bold text-slate-900 dark:text-white"
              dir="rtl"
            >
              {currentQuestion.promptMain}
            </h2>
          ) : currentQuestion.kind === 'def-to-fr' ? (
            <h2 className="text-lg font-medium leading-relaxed text-slate-900 dark:text-white">
              « {currentQuestion.promptMain} »
            </h2>
          ) : (
            <h2 className="font-display text-3xl font-semibold text-slate-900 dark:text-white">
              {currentQuestion.promptMain}
            </h2>
          )}

          {currentQuestion.canSpeakPrompt && (
            <button
              type="button"
              onClick={() =>
                speakText(
                  currentQuestion.speakTextValue,
                  currentQuestion.speakLang,
                  currentQuestion.word.arabicTransliteration,
                )
              }
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-indigo-200 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:text-violet-300 dark:hover:bg-slate-800"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>Écouter le mot</span>
            </button>
          )}
        </div>

        {currentQuestion.promptSub && (
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            {currentQuestion.promptSub}
          </p>
        )}
      </div>

      <div className="space-y-3">
        {currentQuestion.options.map((opt, idx) => {
          const isSelected = selectedOptionId === opt.id;
          const isOptionCorrect = opt.id === currentQuestion.correctOptionId;

          let cardClass =
            'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-blue-500 hover:bg-indigo-50/50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-100 dark:hover:border-violet-400';

          if (hasAnswered) {
            if (isOptionCorrect) {
              cardClass =
                'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-500/70 dark:bg-emerald-950/50 dark:text-emerald-100';
            } else if (isSelected) {
              cardClass =
                'border-rose-500 bg-rose-50 text-rose-950 dark:border-rose-500/70 dark:bg-rose-950/50 dark:text-rose-100';
            } else {
              cardClass =
                'border-slate-200 bg-slate-50/40 text-slate-400 opacity-70 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500';
            }
          }

          return (
            <button
              key={`${opt.id}-${idx}`}
              type="button"
              disabled={hasAnswered}
              onClick={() => handleSelectOption(opt.id)}
              className={`flex min-h-12 w-full items-center justify-between gap-4 rounded-xl border p-4 text-left transition-colors ${cardClass}`}
            >
              <div className="flex flex-1 items-start gap-3">
                <span className="font-mono mt-0.5 text-xs font-semibold text-slate-400 tabular-nums dark:text-slate-500">
                  0{idx + 1}
                </span>
                <div className={opt.isArabicOption ? 'flex-1 text-right' : 'flex-1'}>
                  <span
                    dir={opt.isArabicOption ? 'rtl' : 'ltr'}
                    className={
                      opt.isArabicOption
                        ? 'arabic-script block text-2xl font-bold'
                        : currentQuestion.kind === 'fr-to-def'
                        ? 'block text-sm font-medium leading-relaxed'
                        : 'font-display block text-lg font-semibold'
                    }
                  >
                    {opt.label}
                  </span>
                  {opt.subLabel && (
                    <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
                      {opt.subLabel}
                    </span>
                  )}
                </div>
              </div>

              {hasAnswered && isOptionCorrect && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap shrink-0 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Correct</span>
                </span>
              )}
              {hasAnswered && isSelected && !isOptionCorrect && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 whitespace-nowrap shrink-0 dark:text-rose-300">
                  <XCircle className="h-4 w-4" />
                  <span>-1 cœur</span>
                </span>
              )}
            </button>
          );
        })}
      </div>

      {hasAnswered && (
        <div className="mt-6 flex flex-col gap-4 border-t border-slate-200 pt-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm text-slate-700 dark:text-slate-200">
            <span className="font-semibold">
              {isCorrect
                ? 'Exact ! '
                : heartsDepleted
                ? '3 fautes atteintes (0 cœur restant) : '
                : `1 cœur perdu (${heartsRemaining} restant${heartsRemaining > 1 ? 's' : ''}) : `}
            </span>
            {currentQuestion.explanation}
          </div>

          <button
            type="button"
            onClick={handleNext}
            className="lexis-gradient inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-5 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-95 whitespace-nowrap shrink-0"
          >
            <span>
              {heartsDepleted
                ? 'Voir le bilan'
                : currentIndex + 1 < questions.length
                ? 'Question suivante'
                : 'Terminer le quiz'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
