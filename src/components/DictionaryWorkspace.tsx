import { useEffect, useState, type FormEvent } from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Lock,
  MessageSquare,
  Search,
  Star,
  Volume2,
} from 'lucide-react';
import { ALPHABET_MODULES, ALL_WORDS } from '../data/dictionary';
import { countCompletedModules, countStars, getScholarLevel } from '../data/badges';
import type { DictionaryWord, UserProgress } from '../types';
import { isSpeechSupported, speakText } from '../utils/speech';
import { ModuleQuiz } from './ModuleQuiz';
import { WordIllustration } from './WordIllustration';

interface DictionaryWorkspaceProps {
  progress: UserProgress;
  selectedLetter: string;
  onSelectLetter: (letter: string) => void;
  onToggleLearnWord: (word: DictionaryWord) => void;
  onAddCustomWord: (word: DictionaryWord) => void;
  onQuizComplete: (
    letter: string,
    result: { score: number; total: number; passed: boolean; xpEarned: number },
  ) => void;
  onOpenAiWithWord: (word: string) => void;
}

function getGreetingPrefix(): string {
  const hour = new Date().getHours();
  if (hour >= 18 || hour < 5) {
    return 'Bonsoir';
  }
  return 'Bonjour';
}

const PAGE_SIZE = 24;

export function DictionaryWorkspace({
  progress,
  selectedLetter,
  onSelectLetter,
  onToggleLearnWord,
  onAddCustomWord,
  onQuizComplete,
  onOpenAiWithWord,
}: DictionaryWorkspaceProps) {
  const [quizActive, setQuizActive] = useState(false);
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupResult, setLookupResult] = useState<DictionaryWord | null>(null);
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [moduleFilter, setModuleFilter] = useState<'all' | 'unlearned' | 'learned'>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | 'facile' | 'moyen' | 'difficile' | 'expert'>('all');
  const [moduleSearch, setModuleSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedLetter, moduleFilter, difficultyFilter, moduleSearch]);

  const activeModule =
    ALPHABET_MODULES.find((m) => m.letter === selectedLetter) || ALPHABET_MODULES[0];

  const isLetterUnlocked = (index: number, letter: string): boolean => {
    if (progress.freeExploreUnlocked || index === 0) return true;
    const prevLetter = ALPHABET_MODULES[index - 1]?.letter;
    return Boolean(
      (prevLetter && progress.moduleProgress[prevLetter]?.completed) ||
        progress.moduleProgress[letter]?.completed,
    );
  };

  const completedCount = countCompletedModules(progress);
  const starsCount = countStars(progress);
  const level = getScholarLevel(progress.xp);
  const speechAvailable = isSpeechSupported();
  const greetingPrefix = getGreetingPrefix();

  const handlePlayAudio = async (
    key: string,
    text: string,
    lang: 'fr-FR' | 'ar-SA',
    fallbackTransliteration?: string,
  ) => {
    setPlayingAudioId(key);
    try {
      await speakText(text, lang, fallbackTransliteration);
    } finally {
      setPlayingAudioId((curr) => (curr === key ? null : curr));
    }
  };

  const handleLookupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!lookupQuery.trim() || lookupLoading) return;
    setLookupLoading(true);
    setLookupError(null);
    setLookupResult(null);

    try {
      const response = await fetch('/api/dictionary/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: lookupQuery.trim() }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Recherche impossible pour le moment.');
      }
      const firstLetter = String(data.word || 'A')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .charAt(0)
        .toUpperCase();

      const wordObj: DictionaryWord = {
        id: `custom-${String(data.word || lookupQuery).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        letter: /[A-Z]/.test(firstLetter) ? firstLetter : 'A',
        word: data.word,
        partOfSpeech: data.partOfSpeech,
        phonetic: data.phonetic,
        definition: data.definition,
        example: data.example,
        arabic: data.arabic,
        arabicTransliteration: data.arabicTransliteration,
        visualTheme: 'literature',
        motif: 'dictionary',
      };
      setLookupResult(wordObj);
    } catch (err) {
      setLookupError(
        err instanceof Error ? err.message : 'Erreur lors de la consultation du dictionnaire.',
      );
    } finally {
      setLookupLoading(false);
    }
  };

  const activeModuleStatus = progress.moduleProgress[activeModule.letter];
  const learnedInModule = activeModule.words.filter((w) =>
    progress.learnedWordIds.includes(w.id),
  ).length;
  const unlearnedInModule = activeModule.words.length - learnedInModule;

  const normalizedSearch = moduleSearch
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  const visibleWords = activeModule.words.filter((w) => {
    const isLearned = progress.learnedWordIds.includes(w.id);
    if (moduleFilter === 'learned' && !isLearned) return false;
    if (moduleFilter === 'unlearned' && isLearned) return false;
    if (difficultyFilter !== 'all' && (w.difficulty || 'moyen') !== difficultyFilter) return false;
    if (!normalizedSearch) return true;
    const normWord = w.word
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    const normDef = w.definition
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    const normTranslit = w.arabicTransliteration.toLowerCase();
    return (
      normWord.includes(normalizedSearch) ||
      normDef.includes(normalizedSearch) ||
      normTranslit.includes(normalizedSearch) ||
      w.arabic.includes(moduleSearch.trim())
    );
  });

  const totalPages = Math.max(1, Math.ceil(visibleWords.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const paginatedWords = visibleWords.slice(pageStart, pageStart + PAGE_SIZE);

  return (
    <div className="space-y-10">
      {/* Hero Split */}
      <section className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
        <div className="lexis-surface flex flex-col justify-between rounded-2xl border p-6 sm:p-8 lg:col-span-7">
          <div>
            <p className="lexis-accent-text mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span>
                {greetingPrefix}, {progress.playerName} !
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                <span className="font-mono tabular-nums">{starsCount} / 26 étoiles</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>26 modules de A à Z</span>
            </p>
            <h1 className="font-display text-balance text-3xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              Maîtrisez le dictionnaire français et sa traduction arabe sur Lexis
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
              Explorez {ALL_WORDS.length.toLocaleString('fr-FR')} mots classés de A à Z avec définitions
              précises, phonétique, prononciation audio et écriture arabe. Validez chaque module avec
              vos 3 cœurs de vie au quiz pour décrocher une étoile et débloquer la lettre suivante.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setQuizActive(true)}
              className="lexis-gradient inline-flex min-h-11 items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95 whitespace-nowrap shrink-0"
            >
              <GraduationCap className="h-4 w-4" />
              <span>Passer le quiz du Module {activeModule.letter}</span>
            </button>
          </div>
        </div>

        <div className="lexis-surface overflow-hidden rounded-2xl border lg:col-span-5">
          <img
            src="/src/assets/images/hero_lexicon_atelier_1796823676187.jpg"
            alt="Atelier de lexicographie franco-arabe Lexis avec dictionnaire manuscrit et astrolabe"
            referrerPolicy="no-referrer"
            className="h-64 w-full object-cover lg:h-full"
          />
        </div>
      </section>

      {/* 4-column KPI strip below hero split (Stars first in the top spot!) */}
      <section
        aria-label="Indicateurs de progression"
        className="grid grid-cols-2 gap-4 lg:grid-cols-4"
      >
        <div className="lexis-surface rounded-xl border border-amber-200/80 p-4 dark:border-amber-700/40">
          <p className="text-xs text-slate-500 dark:text-slate-400">Étoiles obtenues</p>
          <p className="font-mono mt-1 flex items-center gap-2 text-2xl font-semibold text-amber-600 tabular-nums dark:text-amber-400">
            <Star className="h-5 w-5 fill-amber-400 text-amber-500" />
            <span>{starsCount} / 26</span>
          </p>
          <p className="lexis-accent-text mt-1 text-xs">{level.title}</p>
        </div>

        <div className="lexis-surface rounded-xl border p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Expérience totale</p>
          <p className="lexis-accent-text font-mono mt-1 text-2xl font-semibold tabular-nums">
            {progress.xp.toLocaleString('fr-FR')} XP
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {progress.streakDays} jour{progress.streakDays > 1 ? 's' : ''} de série
          </p>
        </div>

        <div className="lexis-surface rounded-xl border p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Mots maîtrisés</p>
          <p className="font-mono mt-1 text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
            {progress.learnedWordIds.length.toLocaleString('fr-FR')}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {ALL_WORDS.length.toLocaleString('fr-FR')} mots de base + recherches
          </p>
        </div>

        <div className="lexis-surface rounded-xl border p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Modules terminés</p>
          <p className="font-mono mt-1 text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
            {completedCount} / 26
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {progress.unlockedBadges.length} badges débloqués
          </p>
        </div>
      </section>

      {/* Universal Dictionary AI Search */}
      <section className="lexis-surface rounded-2xl border p-6">
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              Explorer n’importe quel mot du dictionnaire
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Saisissez un mot français ou arabe pour obtenir immédiatement sa définition, sa
              phonétique et sa traduction.
            </p>
          </div>
        </div>

        <form onSubmit={handleLookupSubmit} className="flex flex-col gap-3 sm:flex-row">
          <label htmlFor="dictionary-lookup-input" className="sr-only">
            Mot à rechercher dans le dictionnaire
          </label>
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-indigo-400" />
            <input
              id="dictionary-lookup-input"
              type="text"
              value={lookupQuery}
              onChange={(e) => setLookupQuery(e.target.value)}
              placeholder="Ex. : Éphémère, Plume, Méridien, سَلَام..."
              className="min-h-11 w-full rounded-lg border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-violet-400"
            />
          </div>
          <button
            type="submit"
            disabled={lookupLoading || !lookupQuery.trim()}
            className="lexis-gradient inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <BookOpen className="h-4 w-4" />
            <span>{lookupLoading ? 'Recherche...' : 'Consulter le dictionnaire'}</span>
          </button>
        </form>

        {lookupError && (
          <p className="mt-3 text-sm font-medium text-rose-700 dark:text-rose-400">
            {lookupError}
          </p>
        )}

        {lookupResult && (
          <div className="mt-5 grid grid-cols-1 gap-6 border-t border-slate-200 pt-5 dark:border-slate-800 md:grid-cols-12">
            <div className="md:col-span-7">
              <div className="flex flex-wrap items-baseline gap-2">
                <h3 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
                  {lookupResult.word}
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {lookupResult.partOfSpeech} · {lookupResult.phonetic}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                {lookupResult.definition}
              </p>
              <p className="mt-2 text-sm italic text-slate-500 dark:text-slate-400">
                « {lookupResult.example} »
              </p>
            </div>
            <div className="flex flex-col justify-between gap-4 md:col-span-5 md:border-l md:border-slate-200 md:pl-6 dark:md:border-slate-800">
              <div dir="rtl" className="text-right">
                <p className="text-xs text-slate-500 dark:text-slate-400" dir="ltr">
                  Traduction arabe
                </p>
                <p className="lexis-accent-text arabic-script mt-1 text-2xl font-bold">
                  {lookupResult.arabic}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400" dir="ltr">
                  {lookupResult.arabicTransliteration}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {speechAvailable && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        handlePlayAudio(`lookup-fr-${lookupResult.id}`, lookupResult.word, 'fr-FR')
                      }
                      className="lexis-surface inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium text-slate-700 hover:opacity-85 whitespace-nowrap shrink-0 dark:text-slate-200"
                    >
                      <Volume2 className="lexis-accent-text h-3.5 w-3.5" />
                      <span>
                        {playingAudioId === `lookup-fr-${lookupResult.id}` ? 'Lecture...' : 'FR'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handlePlayAudio(
                          `lookup-ar-${lookupResult.id}`,
                          lookupResult.arabic,
                          'ar-SA',
                          lookupResult.arabicTransliteration,
                        )
                      }
                      className="lexis-surface inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium text-slate-700 hover:opacity-85 whitespace-nowrap shrink-0 dark:text-slate-200"
                    >
                      <Volume2 className="lexis-accent-text h-3.5 w-3.5" />
                      <span>
                        {playingAudioId === `lookup-ar-${lookupResult.id}` ? 'Lecture...' : 'AR'}
                      </span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => onAddCustomWord(lookupResult)}
                  className="lexis-gradient inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-95 whitespace-nowrap shrink-0"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Enregistrer (+15 XP)</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 26 Alphabet Modules Selector */}
      <section aria-label="Les 26 modules de l'alphabet">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
              Les 26 Modules de l’Alphabet (A – Z)
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Sélectionnez une lettre débloquée pour étudier ses mots et passer son quiz à 3 cœurs.
            </p>
          </div>
          <p className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
            Module actif : {activeModule.letter} ({activeModule.index} / 26)
          </p>
        </div>

        <div className="grid grid-cols-6 gap-2 sm:grid-cols-9 md:grid-cols-13">
          {ALPHABET_MODULES.map((mod, idx) => {
            const unlocked = isLetterUnlocked(idx, mod.letter);
            const modState = progress.moduleProgress[mod.letter];
            const isSelected = mod.letter === activeModule.letter;

            return (
              <button
                key={mod.letter}
                type="button"
                disabled={!unlocked}
                onClick={() => {
                  onSelectLetter(mod.letter);
                  setQuizActive(false);
                }}
                aria-label={`Module ${mod.letter} : ${mod.title}${
                  modState?.completed ? ' (terminé)' : unlocked ? ' (disponible)' : ' (verrouillé)'
                }`}
                className={`relative flex h-14 flex-col items-center justify-center rounded-xl border text-sm font-semibold transition-colors ${
                  isSelected
                    ? 'lexis-gradient-br lexis-accent-border text-white shadow-sm'
                    : unlocked
                    ? 'lexis-surface text-slate-800 hover:opacity-90 dark:text-slate-100'
                    : 'cursor-not-allowed border-slate-200/70 bg-slate-100/70 text-slate-400 dark:border-slate-800/70 dark:bg-slate-900/40 dark:text-slate-600'
                }`}
              >
                <span className="font-display text-base">{mod.letter}</span>
                <span className="mt-0.5 flex items-center gap-0.5 text-[10px]">
                  {modState?.starEarned ? (
                    <Star
                      className={`h-3 w-3 ${
                        isSelected ? 'fill-amber-300 text-amber-200' : 'fill-amber-400 text-amber-500'
                      }`}
                    />
                  ) : !unlocked ? (
                    <Lock className="h-2.5 w-2.5" />
                  ) : (
                    <span className="font-mono opacity-65 tabular-nums">{mod.index}</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Module Content or Quiz */}
      <section className="space-y-6">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 md:flex-row md:items-end">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Module {activeModule.letter}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {learnedInModule} / {activeModule.words.length} mots maîtrisés
              </span>
              {activeModuleStatus?.starEarned && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-amber-600 dark:text-amber-400">
                    Étoile acquise ({activeModuleStatus.bestScore}/{activeModuleStatus.totalQuestions})
                  </span>
                </>
              )}
            </div>
            <h2 className="font-display mt-1 text-2xl font-semibold text-slate-900 dark:text-white sm:text-3xl">
              {activeModule.letter}. {activeModule.title}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {activeModule.subtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setQuizActive((v) => !v)}
            className="lexis-gradient inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95 whitespace-nowrap shrink-0"
          >
            <GraduationCap className="h-4 w-4" />
            <span>
              {quizActive ? 'Revoir les fiches du module' : `Quiz du Module ${activeModule.letter}`}
            </span>
          </button>
        </div>

        {quizActive ? (
          <ModuleQuiz
            module={activeModule}
            alreadyCompleted={Boolean(activeModuleStatus?.completed)}
            onCancel={() => setQuizActive(false)}
            onComplete={(result) => {
              onQuizComplete(activeModule.letter, result);
            }}
          />
        ) : (
          <div className="space-y-5">
            <div className="lexis-surface flex flex-col gap-3 rounded-xl border p-3.5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1 sm:max-w-xs">
                  <Search className="lexis-accent-text pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-75" />
                  <input
                    type="text"
                    value={moduleSearch}
                    onChange={(e) => setModuleSearch(e.target.value)}
                    aria-label={`Filtrer les mots du module ${activeModule.letter}`}
                    placeholder={`Filtrer dans le module ${activeModule.letter}...`}
                    className="min-h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-violet-400"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'all', label: `Tous (${activeModule.words.length})` },
                      { id: 'unlearned', label: `À apprendre (${unlearnedInModule})` },
                      { id: 'learned', label: `Maîtrisés (${learnedInModule})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setModuleFilter(tab.id)}
                      className={`min-h-9 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        moduleFilter === tab.id
                          ? 'lexis-gradient text-white'
                          : 'lexis-subtle-bg text-slate-700 hover:opacity-85 dark:text-slate-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Difficulty filter pills */}
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mr-1">Difficulté :</span>
                {(
                  [
                    { id: 'all', label: 'Toutes' },
                    { id: 'facile', label: 'Facile (CP-CE1)' },
                    { id: 'moyen', label: 'Moyen (CE2-CM1)' },
                    { id: 'difficile', label: 'Difficile (CM2)' },
                    { id: 'expert', label: 'Expert (6e)' },
                  ] as const
                ).map((diff) => (
                  <button
                    key={diff.id}
                    type="button"
                    onClick={() => setDifficultyFilter(diff.id)}
                    className={`min-h-8 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                      difficultyFilter === diff.id
                        ? 'lexis-gradient text-white'
                        : 'lexis-subtle-bg text-slate-600 hover:opacity-85 dark:text-slate-300'
                    }`}
                  >
                    {diff.label}
                  </button>
                ))}
              </div>
            </div>

            {visibleWords.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono tabular-nums">
                  Affichage {pageStart + 1}–{Math.min(pageStart + PAGE_SIZE, visibleWords.length)} sur{' '}
                  {visibleWords.length} mots
                </span>
                {totalPages > 1 && (
                  <span className="font-mono tabular-nums">
                    Page {safePage} / {totalPages}
                  </span>
                )}
              </div>
            )}

            {visibleWords.length === 0 ? (
              <div className="lexis-surface rounded-2xl border p-8 text-center">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Aucun mot ne correspond à votre filtre dans le module {activeModule.letter}.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setModuleFilter('all');
                    setModuleSearch('');
                  }}
                  className="lexis-gradient mt-3 inline-flex min-h-9 items-center rounded-lg px-4 py-1.5 text-xs font-semibold text-white hover:opacity-95"
                >
                  Réinitialiser les filtres
                </button>
              </div>
            ) : (
              <>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {paginatedWords.map((word) => {
                  const isLearned = progress.learnedWordIds.includes(word.id);
                  const frAudioKey = `${word.id}-fr`;
                  const arAudioKey = `${word.id}-ar`;

              return (
                <article
                  key={word.id}
                  className="lexis-surface group flex flex-col overflow-hidden rounded-2xl border transition-colors"
                >
                  <WordIllustration word={word} className="aspect-4/3 w-full" />

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
                              {word.word}
                            </h3>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider ${
                              (word.difficulty || 'moyen') === 'facile' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' :
                              (word.difficulty || 'moyen') === 'moyen' ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300' :
                              (word.difficulty || 'moyen') === 'difficile' ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' :
                              'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300'
                            }`}>
                              {word.difficulty || 'moyen'}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {word.partOfSpeech} <span aria-hidden="true">·</span>{' '}
                            <span className="font-mono">{word.phonetic}</span>
                          </p>
                        </div>

                        {speechAvailable && (
                          <button
                            type="button"
                            onClick={() => handlePlayAudio(frAudioKey, word.word, 'fr-FR')}
                            aria-label={`Écouter la prononciation française de ${word.word}`}
                            className={`inline-flex h-10 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors shrink-0 ${
                              playingAudioId === frAudioKey
                                ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-400 dark:bg-blue-950/60 dark:text-blue-300'
                                : 'border-indigo-100 text-slate-600 hover:bg-indigo-50 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                            }`}
                          >
                            <Volume2 className="h-4 w-4" />
                            <span>{playingAudioId === frAudioKey ? '...' : 'FR'}</span>
                          </button>
                        )}
                      </div>

                      <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                        {word.definition}
                      </p>
                      <p className="mt-2 text-xs italic leading-relaxed text-slate-500 dark:text-slate-400">
                        « {word.example} »
                      </p>

                      {/* Arabic Translation Block */}
                      <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                        {speechAvailable && (
                          <button
                            type="button"
                            onClick={() =>
                              handlePlayAudio(
                                arAudioKey,
                                word.arabic,
                                'ar-SA',
                                word.arabicTransliteration,
                              )
                            }
                            aria-label={`Écouter la prononciation arabe de ${word.word}`}
                            className={`inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                              playingAudioId === arAudioKey
                                ? 'border-violet-600 bg-violet-50 text-violet-700 dark:border-violet-400 dark:bg-violet-950/60 dark:text-violet-300'
                                : 'border-indigo-100 text-slate-600 hover:bg-indigo-50 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                            }`}
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                            <span>{playingAudioId === arAudioKey ? '...' : 'AR'}</span>
                          </button>
                        )}
                        <div className="ml-auto text-right">
                          <p
                            className="lexis-accent-text arabic-script text-2xl font-bold"
                            dir="rtl"
                          >
                            {word.arabic}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {word.arabicTransliteration}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => onToggleLearnWord(word)}
                        className={`inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                          isLearned
                            ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-950'
                            : 'lexis-gradient text-white hover:opacity-95'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>{isLearned ? 'Mot maîtrisé' : 'Marquer appris (+15 XP)'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenAiWithWord(word.word)}
                        aria-label={`Pratiquer le mot ${word.word} avec le Tuteur IA`}
                        title="Pratiquer avec le Tuteur IA"
                        className="lexis-surface lexis-accent-text inline-flex h-10 w-10 items-center justify-center rounded-lg border transition-opacity hover:opacity-80 shrink-0"
                      >
                        <MessageSquare className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
              </div>

              {totalPages > 1 && (
                <nav
                  aria-label="Pagination du module"
                  className="lexis-surface flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3"
                >
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => {
                      setCurrentPage((p) => Math.max(1, p - 1));
                      window.scrollTo({ top: 320, behavior: 'smooth' });
                    }}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Précédent</span>
                  </button>

                  <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums dark:text-slate-200">
                    Page {safePage} sur {totalPages} · {visibleWords.length} fiches
                  </span>

                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => {
                      setCurrentPage((p) => Math.min(totalPages, p + 1));
                      window.scrollTo({ top: 320, behavior: 'smooth' });
                    }}
                    className="lexis-gradient inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <span>Suivant</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </nav>
              )}
              </>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
