import { useEffect, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { ALPHABET_MODULES } from './data/dictionary';
import { SPECIAL_BADGES } from './data/badges';
import type { AudioSettings, DictionaryWord, ThemeVariant, UserProgress } from './types';
import {
  createInitialProgress,
  evaluateBadges,
  loadAudioSettings,
  loadProgress,
  loadTheme,
  loadThemeVariant,
  saveAudioSettings,
  saveProgress,
  saveTheme,
  saveThemeVariant,
  syncLeaderboard,
  withDailyActivityDelta,
} from './utils/storage';
import { setActiveAudioSettings } from './utils/speech';
import { AboutView } from './components/AboutView';
import { AiTutorView } from './components/AiTutorView';
import { DictionaryWorkspace } from './components/DictionaryWorkspace';
import { FireworksCanvas } from './components/FireworksCanvas';
import { LeaderboardView } from './components/LeaderboardView';
import { ProgressionView } from './components/ProgressionView';
import { SettingsModal } from './components/SettingsModal';
import { WelcomeGate } from './components/WelcomeGate';

type NavTab = 'modules' | 'progression' | 'tuteur' | 'classement' | 'apropos';

const NAV_ITEMS: Array<{ id: NavTab; label: string }> = [
  { id: 'modules', label: 'Modules' },
  { id: 'progression', label: 'Progression' },
  { id: 'tuteur', label: 'Tuteur IA' },
  { id: 'classement', label: 'Classement' },
  { id: 'apropos', label: 'À propos' },
];

function getVariantSurfaceClasses(variant: ThemeVariant): string {
  switch (variant) {
    case 'ocean':
      return 'bg-sky-50/50 text-slate-900 dark:bg-[#071124] dark:text-slate-100';
    case 'royal':
      return 'bg-violet-50/40 text-slate-900 dark:bg-[#0D0A1E] dark:text-slate-100';
    case 'sapphire':
    default:
      return 'bg-slate-50 text-slate-900 dark:bg-[#090D1A] dark:text-slate-100';
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('modules');
  const [selectedLetter, setSelectedLetter] = useState<string>('A');
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());
  const [themeVariant, setThemeVariant] = useState<ThemeVariant>(() => loadThemeVariant());
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => loadAudioSettings());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aiFocusWord, setAiFocusWord] = useState<string | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);

  const [celebration, setCelebration] = useState<{
    active: boolean;
    moduleLetter: string;
    moduleTitle: string;
    xpEarned: number;
    score: number;
    totalQuestions: number;
    newlyUnlockedBadgeIds: string[];
  } | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveThemeVariant(themeVariant);
  }, [themeVariant]);

  useEffect(() => {
    saveAudioSettings(audioSettings);
    setActiveAudioSettings(audioSettings);
  }, [audioSettings]);

  useEffect(() => {
    if (!toastText) return;
    const timer = setTimeout(() => setToastText(null), 3500);
    return () => clearTimeout(timer);
  }, [toastText]);

  const commitProgress = (updater: (prev: UserProgress) => UserProgress, sync = true) => {
    setProgress((prev) => {
      const updated = updater(prev);
      const { nextProgress, newlyUnlocked } = evaluateBadges(updated);
      saveProgress(nextProgress);
      if (newlyUnlocked.length > 0) {
        const firstBadge = SPECIAL_BADGES.find((b) => b.id === newlyUnlocked[0]);
        if (firstBadge) {
          setToastText(`Badge débloqué : ${firstBadge.title}`);
        }
      }
      if (sync && nextProgress.hasSetUsername) {
        void syncLeaderboard(nextProgress);
      }
      return nextProgress;
    });
  };

  const handleCompleteOnboarding = async (username: string, country: string) => {
    const updated: UserProgress = {
      ...progress,
      playerName: username,
      country: country || 'Monde',
      hasSetUsername: true,
    };
    saveProgress(updated);
    setProgress(updated);
    await syncLeaderboard(updated);
  };

  const handleSwitchUser = async () => {
    if (progress.hasSetUsername) {
      await syncLeaderboard(progress);
    }
    const fresh = createInitialProgress();
    saveProgress(fresh);
    setProgress(fresh);
    setSettingsOpen(false);
    setSelectedLetter('A');
    setActiveTab('modules');
  };

  const handleToggleLearnWord = (word: DictionaryWord) => {
    const alreadyLearned = progress.learnedWordIds.includes(word.id);
    commitProgress((prev) => {
      if (prev.learnedWordIds.includes(word.id)) {
        return {
          ...prev,
          learnedWordIds: prev.learnedWordIds.filter((id) => id !== word.id),
        };
      }
      const next = withDailyActivityDelta(
        {
          ...prev,
          xp: prev.xp + 15,
          learnedWordIds: [...prev.learnedWordIds, word.id],
        },
        { xpEarned: 15, wordsLearned: 1 },
      );
      return next;
    });
    if (!alreadyLearned) {
      setToastText(`« ${word.word} » maîtrisé · +15 XP`);
    }
  };

  const handleAddCustomWord = (word: DictionaryWord) => {
    const alreadySaved = progress.customWords.some((w) => w.id === word.id);
    commitProgress((prev) => {
      const existsCustom = prev.customWords.some((w) => w.id === word.id);
      const existsLearned = prev.learnedWordIds.includes(word.id);
      const xpGain = existsLearned ? 0 : 15;
      return withDailyActivityDelta(
        {
          ...prev,
          xp: prev.xp + xpGain,
          learnedWordIds: existsLearned ? prev.learnedWordIds : [...prev.learnedWordIds, word.id],
          customWords: existsCustom ? prev.customWords : [word, ...prev.customWords],
        },
        { xpEarned: xpGain, wordsLearned: existsLearned ? 0 : 1 },
      );
    });
    setToastText(
      alreadySaved
        ? `« ${word.word} » est déjà dans votre dictionnaire.`
        : `« ${word.word} » ajouté · +15 XP`,
    );
  };

  const handleQuizComplete = (
    letter: string,
    result: { score: number; total: number; passed: boolean; xpEarned: number },
  ) => {
    const mod = ALPHABET_MODULES.find((m) => m.letter === letter);
    let unlockedBadgeIds: string[] = [];

    setProgress((prev) => {
      const prevMod = prev.moduleProgress[letter];
      const bestScore = Math.max(prevMod?.bestScore ?? 0, result.score);
      const completed = Boolean(prevMod?.completed || result.passed);
      const starEarned = Boolean(prevMod?.starEarned || result.passed);
      const isPerfect = result.passed && result.score === result.total;

      const updated = withDailyActivityDelta(
        {
          ...prev,
          xp: prev.xp + result.xpEarned,
          perfectQuizCount: isPerfect ? prev.perfectQuizCount + 1 : prev.perfectQuizCount,
          moduleProgress: {
            ...prev.moduleProgress,
            [letter]: {
              completed,
              starEarned,
              bestScore,
              totalQuestions: result.total,
              attempts: (prevMod?.attempts ?? 0) + 1,
              completedAt: completed
                ? prevMod?.completedAt ?? new Date().toISOString()
                : undefined,
            },
          },
        },
        { xpEarned: result.xpEarned, quizzesCompleted: 1 },
      );

      const { nextProgress, newlyUnlocked } = evaluateBadges(updated);
      unlockedBadgeIds = newlyUnlocked;
      saveProgress(nextProgress);
      void syncLeaderboard(nextProgress);

      if (result.passed && mod) {
        setCelebration({
          active: true,
          moduleLetter: letter,
          moduleTitle: mod.title,
          xpEarned: result.xpEarned,
          score: result.score,
          totalQuestions: result.total,
          newlyUnlockedBadgeIds: unlockedBadgeIds,
        });
      } else {
        setToastText(`Quiz terminé · +${result.xpEarned} XP`);
      }

      return nextProgress;
    });
  };

  const handleAiTurnComplete = () => {
    commitProgress((prev) =>
      withDailyActivityDelta(
        {
          ...prev,
          xp: prev.xp + 20,
          aiSessionsCount: prev.aiSessionsCount + 1,
        },
        { xpEarned: 20 },
      ),
    );
  };

  const handleToggleFreeExplore = () => {
    commitProgress(
      (prev) => ({
        ...prev,
        freeExploreUnlocked: !prev.freeExploreUnlocked,
      }),
      false,
    );
    setToastText(
      progress.freeExploreUnlocked
        ? 'Accès progressif A–Z rétabli.'
        : 'Accès libre A–Z déverrouillé !',
    );
  };

  const handleUpdatePlayerName = (name: string) => {
    commitProgress(
      (prev) => ({
        ...prev,
        playerName: name,
        hasSetUsername: true,
      }),
      false,
    );
  };

  const handleAddAgendaTask = (date: string, title: string, moduleLetter?: string) => {
    commitProgress(
      (prev) => ({
        ...prev,
        agendaTasks: [
          ...prev.agendaTasks,
          {
            id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            date,
            title,
            moduleLetter,
            completed: false,
          },
        ],
      }),
      false,
    );
    setToastText('Séance ajoutée à votre agenda.');
  };

  const handleToggleAgendaTask = (taskId: string) => {
    commitProgress(
      (prev) => ({
        ...prev,
        agendaTasks: prev.agendaTasks.map((t) =>
          t.id === taskId ? { ...t, completed: !t.completed } : t,
        ),
      }),
      false,
    );
  };

  const handleDeleteAgendaTask = (taskId: string) => {
    commitProgress(
      (prev) => ({
        ...prev,
        agendaTasks: prev.agendaTasks.filter((t) => t.id !== taskId),
      }),
      false,
    );
  };

  if (!progress.hasSetUsername) {
    return (
      <WelcomeGate
        initialName={progress.playerName}
        initialCountry={progress.country}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onSubmitUsername={handleCompleteOnboarding}
      />
    );
  }

  const currentModIdx = ALPHABET_MODULES.findIndex((m) => m.letter === selectedLetter);
  const nextModule =
    currentModIdx >= 0 && currentModIdx + 1 < ALPHABET_MODULES.length
      ? ALPHABET_MODULES[currentModIdx + 1]
      : null;

  return (
    <div className={`min-h-screen transition-colors ${getVariantSurfaceClasses(themeVariant)}`}>
      {/* Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className="border-b border-indigo-100 bg-white dark:border-slate-800 dark:bg-[#11182E]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-4 sm:px-6">
          {/* Zone 1: Single-line Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('modules')}
            className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 dark:text-white"
          >
            Lexis
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav
            aria-label="Navigation principale"
            className="hidden items-center gap-6 text-sm font-medium md:flex"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-blue-600 text-blue-700 dark:border-violet-400 dark:text-violet-300'
                      : 'border-transparent text-slate-600 hover:border-indigo-200 hover:text-slate-900 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action (Paramètres) */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-indigo-100 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-indigo-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <SlidersHorizontal className="h-4 w-4 text-blue-600 dark:text-violet-400" />
              <span>Paramètres</span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Strip */}
        <nav
          aria-label="Navigation mobile"
          className="flex items-center gap-4 overflow-x-auto border-t border-slate-100 px-4 py-2.5 text-xs font-medium md:hidden dark:border-slate-800"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`border-b-2 py-1 whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'border-blue-600 text-blue-700 dark:border-violet-400 dark:text-violet-300'
                    : 'border-transparent text-slate-600 dark:text-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {activeTab === 'modules' && (
          <DictionaryWorkspace
            progress={progress}
            selectedLetter={selectedLetter}
            onSelectLetter={setSelectedLetter}
            onToggleLearnWord={handleToggleLearnWord}
            onAddCustomWord={handleAddCustomWord}
            onQuizComplete={handleQuizComplete}
            onOpenAiWithWord={(word) => {
              setAiFocusWord(word);
              setActiveTab('tuteur');
            }}
          />
        )}

        {activeTab === 'progression' && (
          <ProgressionView
            progress={progress}
            onOpenModule={(letter) => {
              setSelectedLetter(letter);
              setActiveTab('modules');
            }}
            onAddAgendaTask={handleAddAgendaTask}
            onToggleAgendaTask={handleToggleAgendaTask}
            onDeleteAgendaTask={handleDeleteAgendaTask}
          />
        )}

        {activeTab === 'tuteur' && (
          <AiTutorView
            initialFocusWord={aiFocusWord}
            onAiTurnComplete={handleAiTurnComplete}
          />
        )}

        {activeTab === 'classement' && (
          <LeaderboardView
            progress={progress}
            onUpdatePlayerName={handleUpdatePlayerName}
            onSwitchUser={() => void handleSwitchUser()}
          />
        )}

        {activeTab === 'apropos' && <AboutView />}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="mt-16 border-t border-indigo-100 bg-white py-6 dark:border-slate-800 dark:bg-[#11182E]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 dark:text-slate-400">
          <p>
            Lexis — Dictionnaire bilingue français-arabe en 26 modules · Réalisé par Abderrahmane
          </p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setActiveTab('modules')}
              className="hover:text-slate-900 dark:hover:text-white"
            >
              Modules A–Z
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="hover:text-slate-900 dark:hover:text-white"
            >
              Paramètres
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('apropos')}
              className="hover:text-slate-900 dark:hover:text-white"
            >
              À propos
            </button>
          </div>
        </div>
      </footer>

      {/* Settings Modal */}
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        progress={progress}
        theme={theme}
        themeVariant={themeVariant}
        audioSettings={audioSettings}
        onChangeTheme={setTheme}
        onChangeThemeVariant={setThemeVariant}
        onChangeAudioSettings={setAudioSettings}
        onToggleFreeExplore={handleToggleFreeExplore}
        onLogout={() => void handleSwitchUser()}
      />

      {/* Toast Feedback */}
      {toastText && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-40 rounded-xl border border-indigo-200 bg-white px-4 py-3 text-sm font-medium text-slate-900 shadow-lg dark:border-slate-700 dark:bg-[#11182E] dark:text-white"
        >
          {toastText}
        </div>
      )}

      {/* Module Completion Fireworks Celebration */}
      {celebration && (
        <FireworksCanvas
          active={celebration.active}
          moduleLetter={celebration.moduleLetter}
          moduleTitle={celebration.moduleTitle}
          xpEarned={celebration.xpEarned}
          score={celebration.score}
          totalQuestions={celebration.totalQuestions}
          newlyUnlockedBadgeIds={celebration.newlyUnlockedBadgeIds}
          hasNextModule={Boolean(nextModule)}
          onNextModule={() => {
            if (nextModule) {
              setSelectedLetter(nextModule.letter);
            }
            setCelebration(null);
          }}
          onClose={() => setCelebration(null)}
        />
      )}
    </div>
  );
}
