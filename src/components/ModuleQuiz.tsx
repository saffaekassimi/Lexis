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

interface QuizQuestion {
  id: string;
  word: DictionaryWord;
  promptLabel: string;
  promptMain: string;
  promptSub?: string;
  isArabicPrompt: boolean;
  options: Array<{
    id: string;
    label: string;
    subLabel?: string;
  }>;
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

function pickDistractors(target: DictionaryWord, count: number, seedOffset: number): DictionaryWord[] {
  const pool = ALL_WORDS.filter((w) => w.id !== target.id);
  const selected: DictionaryWord[] = [];
  let cursor = (target.word.charCodeAt(0) * 7 + seedOffset * 13) % pool.length;
  const used = new Set<string>();

  while (selected.length < count && used.size < pool.length) {
    const candidate = pool[cursor % pool.length];
    if (!used.has(candidate.id)) {
      used.add(candidate.id);
      selected.push(candidate);
    }
    cursor += 11;
  }
  return selected;
}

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

// Covers EVERY word of the module, asking for its French translation / French meaning!
function buildQuizQuestions(module: AlphabetModule, attemptSeed: number): QuizQuestion[] {
  return module.words.map((word, index) => {
    const distractors = pickDistractors(word, 3, index + attemptSeed);
    const useFrenchDefinitionCue = (index + attemptSeed) % 2 === 1;

    const rawOptions = [
      {
        id: word.id,
        label: word.word,
        subLabel: `${word.partOfSpeech} · ${word.definition}`,
      },
      ...distractors.map((d) => ({
        id: d.id,
        label: d.word,
        subLabel: `${d.partOfSpeech} · ${d.definition}`,
      })),
    ];

    return {
      id: `${word.id}-fr-${attemptSeed}`,
      word,
      promptLabel: useFrenchDefinitionCue
        ? 'Traduction en français et sens exact'
        : 'Traduction en français du mot arabe',
      promptMain: word.arabic,
      promptSub: useFrenchDefinitionCue
        ? `${word.arabicTransliteration} — Indice : « ${word.example.replace(new RegExp(word.word, 'gi'), '____')} »`
        : `Translittération : ${word.arabicTransliteration}`,
      isArabicPrompt: true,
      options: deterministicShuffle(rawOptions, index + attemptSeed + 7),
      correctOptionId: word.id,
      explanation: `${word.arabic} (${word.arabicTransliteration}) se traduit en français par « ${word.word} » : ${word.definition}`,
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
      <div className="mx-auto max-w-2xl rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#11182E] sm:p-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-violet-700 dark:text-violet-300">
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
          <div className="flex items-center gap-1" aria-label={`${heartsRemaining} cœurs restants sur 3`}>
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
            : 'Vous avez atteint la limite de 3 fautes. Recommencez avec 3 nouveaux cœurs pour valider ce module et passer au suivant.'}
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Recommencer (3 cœurs)</span>
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:from-blue-700 hover:to-violet-700 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Retour au module</span>
          </button>
        </div>
      </div>
    );
  }

  const progressPct = Math.round(((currentIndex + (hasAnswered ? 1 : 0)) / questions.length) * 100);

  return (
    <div className="mx-auto max-w-2xl rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#11182E] sm:p-8">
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
            Mot {currentIndex + 1} / {questions.length}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono font-medium text-blue-700 tabular-nums dark:text-violet-300">
            Score {correctCount}
          </span>
        </div>
      </div>

      <div className="mb-6 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-blue-600 to-violet-600 transition-transform duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="mb-6">
        <p className="mb-1 text-xs font-medium text-slate-500 dark:text-slate-400">
          Module {module.letter} · {currentQuestion.promptLabel} (3 fautes max)
        </p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            className="arabic-script text-4xl font-bold text-slate-900 dark:text-white"
            dir="rtl"
          >
            {currentQuestion.promptMain}
          </h2>
          <button
            type="button"
            onClick={() =>
              speakText(
                currentQuestion.word.arabic,
                'ar-SA',
                currentQuestion.word.arabicTransliteration,
              )
            }
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-indigo-200 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-50 dark:border-slate-700 dark:text-violet-300 dark:hover:bg-slate-800"
          >
            <Volume2 className="h-3.5 w-3.5" />
            <span>Écouter le mot</span>
          </button>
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
              key={opt.id}
              type="button"
              disabled={hasAnswered}
              onClick={() => handleSelectOption(opt.id)}
              className={`flex min-h-12 w-full items-center justify-between gap-4 rounded-xl border p-4 text-left transition-colors ${cardClass}`}
            >
              <div className="flex items-start gap-3">
                <span className="font-mono mt-0.5 text-xs font-semibold text-slate-400 tabular-nums dark:text-slate-500">
                  0{idx + 1}
                </span>
                <div>
                  <span className="font-display block text-base font-semibold">{opt.label}</span>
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
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:from-blue-700 hover:to-violet-700 whitespace-nowrap shrink-0"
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
