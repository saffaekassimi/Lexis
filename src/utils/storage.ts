import { SPECIAL_BADGES, countCompletedModules, countStars, getScholarLevel } from '../data/badges';
import type { AudioSettings, LeaderboardEntry, ThemeVariant, UserProgress } from '../types';

const PROGRESS_KEY = 'lexis_progress_v1';
const LEGACY_PROGRESS_KEY = 'lexiarabe_progress_v1';
const THEME_KEY = 'lexis_theme_v1';
const LEGACY_THEME_KEY = 'lexiarabe_theme_v1';
const THEME_VARIANT_KEY = 'lexis_theme_variant_v1';
const AUDIO_SETTINGS_KEY = 'lexis_audio_settings_v1';

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  volume: 1.0,
  boost: 2.3,
  rate: 0.95,
  muted: false,
};

function generatePlayerId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `scholar_${Date.now().toString(36)}_${rand}`;
}

export function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function createInitialProgress(): UserProgress {
  const today = getTodayIsoDate();
  return {
    playerId: generatePlayerId(),
    playerName: '',
    country: 'Monde',
    hasSetUsername: false,
    xp: 0,
    learnedWordIds: [],
    favoriteWordIds: [],
    customWords: [],
    wordOverrides: {},
    deletedWordIds: [],
    moduleProgress: {},
    unlockedBadges: [],
    aiSessionsCount: 0,
    perfectQuizCount: 0,
    freeExploreUnlocked: false,
    streakDays: 1,
    lastActiveDate: today,
    dailyActivity: {
      [today]: {
        date: today,
        xpEarned: 0,
        wordsLearned: 0,
        quizzesCompleted: 0,
      },
    },
    agendaTasks: [
      {
        id: 'task_init_1',
        date: today,
        title: 'Découvrir les 5 mots du Module A et passer le quiz',
        moduleLetter: 'A',
        completed: false,
      },
    ],
  };
}

export function loadProgress(): UserProgress {
  try {
    const raw =
      localStorage.getItem(PROGRESS_KEY) || localStorage.getItem(LEGACY_PROGRESS_KEY);
    if (!raw) {
      const initial = createInitialProgress();
      saveProgress(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    const base = createInitialProgress();
    const hasCustomName =
      typeof parsed.playerName === 'string' &&
      parsed.playerName.trim().length > 0 &&
      parsed.playerName !== 'Apprenti Lexicographe';
    const merged: UserProgress = {
      ...base,
      ...parsed,
      country:
        typeof parsed.country === 'string' && parsed.country.trim().length > 0
          ? parsed.country
          : 'Monde',
      hasSetUsername: parsed.hasSetUsername === true || hasCustomName,
      learnedWordIds: Array.isArray(parsed.learnedWordIds) ? parsed.learnedWordIds : [],
      favoriteWordIds: Array.isArray(parsed.favoriteWordIds) ? parsed.favoriteWordIds : [],
      customWords: Array.isArray(parsed.customWords) ? parsed.customWords : [],
      wordOverrides:
        parsed.wordOverrides && typeof parsed.wordOverrides === 'object'
          ? parsed.wordOverrides
          : {},
      deletedWordIds: Array.isArray(parsed.deletedWordIds) ? parsed.deletedWordIds : [],
      moduleProgress:
        parsed.moduleProgress && typeof parsed.moduleProgress === 'object'
          ? parsed.moduleProgress
          : {},
      unlockedBadges: Array.isArray(parsed.unlockedBadges) ? parsed.unlockedBadges : [],
      dailyActivity:
        parsed.dailyActivity && typeof parsed.dailyActivity === 'object'
          ? parsed.dailyActivity
          : base.dailyActivity,
      agendaTasks: Array.isArray(parsed.agendaTasks) ? parsed.agendaTasks : base.agendaTasks,
    };
    return updateStreak(merged);
  } catch {
    return createInitialProgress();
  }
}

export function updateStreak(progress: UserProgress): UserProgress {
  const today = getTodayIsoDate();
  const existingDay = progress.dailyActivity[today] ?? {
    date: today,
    xpEarned: 0,
    wordsLearned: 0,
    quizzesCompleted: 0,
  };

  if (progress.lastActiveDate === today) {
    if (progress.dailyActivity[today]) {
      return progress;
    }
    return {
      ...progress,
      dailyActivity: {
        ...progress.dailyActivity,
        [today]: existingDay,
      },
    };
  }

  const prev = new Date(progress.lastActiveDate);
  const curr = new Date(today);
  const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
  const nextStreak = diffDays === 1 ? progress.streakDays + 1 : 1;
  return {
    ...progress,
    streakDays: nextStreak,
    lastActiveDate: today,
    dailyActivity: {
      ...progress.dailyActivity,
      [today]: existingDay,
    },
  };
}

export function withDailyActivityDelta(
  progress: UserProgress,
  delta: { xpEarned?: number; wordsLearned?: number; quizzesCompleted?: number },
): UserProgress {
  const today = getTodayIsoDate();
  const current = progress.dailyActivity[today] ?? {
    date: today,
    xpEarned: 0,
    wordsLearned: 0,
    quizzesCompleted: 0,
  };

  return {
    ...progress,
    dailyActivity: {
      ...progress.dailyActivity,
      [today]: {
        date: today,
        xpEarned: Math.max(0, current.xpEarned + (delta.xpEarned ?? 0)),
        wordsLearned: Math.max(0, current.wordsLearned + (delta.wordsLearned ?? 0)),
        quizzesCompleted: Math.max(0, current.quizzesCompleted + (delta.quizzesCompleted ?? 0)),
      },
    },
  };
}

export function saveProgress(progress: UserProgress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function evaluateBadges(progress: UserProgress): {
  nextProgress: UserProgress;
  newlyUnlocked: string[];
} {
  const newlyUnlocked: string[] = [];
  const nextUnlocked = new Set(progress.unlockedBadges);

  for (const badge of SPECIAL_BADGES) {
    if (!nextUnlocked.has(badge.id) && badge.checkUnlocked(progress)) {
      nextUnlocked.add(badge.id);
      newlyUnlocked.push(badge.id);
    }
  }

  if (newlyUnlocked.length === 0) {
    return { nextProgress: progress, newlyUnlocked: [] };
  }

  return {
    nextProgress: {
      ...progress,
      unlockedBadges: Array.from(nextUnlocked),
    },
    newlyUnlocked,
  };
}

export function loadTheme(): 'light' | 'dark' {
  try {
    const stored =
      localStorage.getItem(THEME_KEY) || localStorage.getItem(LEGACY_THEME_KEY);
    if (stored === 'dark' || stored === 'light') {
      return stored;
    }
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // Ignore
  }
  return 'light';
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore
  }
}

const VALID_THEME_VARIANTS: ReadonlySet<string> = new Set([
  'sapphire',
  'ocean',
  'royal',
  'emerald',
  'sunset',
  'candy',
  'galaxy',
  'gold',
  'volcano',
  'mint',
  'lavender',
  'cyber',
]);

export function loadThemeVariant(): ThemeVariant {
  try {
    const stored = localStorage.getItem(THEME_VARIANT_KEY);
    if (stored && VALID_THEME_VARIANTS.has(stored)) {
      return stored as ThemeVariant;
    }
  } catch {
    // Ignore
  }
  return 'sapphire';
}

export function saveThemeVariant(variant: ThemeVariant): void {
  try {
    localStorage.setItem(THEME_VARIANT_KEY, variant);
  } catch {
    // Ignore
  }
}

export function loadAudioSettings(): AudioSettings {
  try {
    const raw = localStorage.getItem(AUDIO_SETTINGS_KEY);
    if (!raw) return DEFAULT_AUDIO_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AudioSettings>;
    return {
      volume:
        typeof parsed.volume === 'number'
          ? Math.min(1, Math.max(0.1, parsed.volume))
          : DEFAULT_AUDIO_SETTINGS.volume,
      boost:
        typeof parsed.boost === 'number'
          ? Math.min(3, Math.max(1, parsed.boost))
          : DEFAULT_AUDIO_SETTINGS.boost,
      rate:
        typeof parsed.rate === 'number'
          ? Math.min(1.3, Math.max(0.7, parsed.rate))
          : DEFAULT_AUDIO_SETTINGS.rate,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return DEFAULT_AUDIO_SETTINGS;
  }
}

export function saveAudioSettings(settings: AudioSettings): void {
  try {
    localStorage.setItem(AUDIO_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

export async function syncLeaderboard(progress: UserProgress): Promise<LeaderboardEntry[] | null> {
  try {
    const level = getScholarLevel(progress.xp);
    void syncCloudProfile(progress);
    const response = await fetch('/api/leaderboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: progress.playerId,
        name: progress.playerName.trim() || 'Apprenti Lexicographe',
        country: progress.country?.trim() || 'Monde',
        xp: progress.xp,
        stars: countStars(progress),
        modulesCompleted: countCompletedModules(progress),
        wordsLearned: progress.learnedWordIds.length,
        badgesCount: progress.unlockedBadges.length,
        levelTitle: level.title,
      }),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { entries?: LeaderboardEntry[] };
    return Array.isArray(data.entries) ? data.entries : null;
  } catch {
    return null;
  }
}

export async function lookupCloudProfile(name: string): Promise<UserProgress | null> {
  try {
    const res = await fetch('/api/profile/lookup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { found?: boolean; progress?: UserProgress };
    if (data.found && data.progress && typeof data.progress === 'object') {
      return data.progress;
    }
  } catch {
    // Ignore
  }
  return null;
}

export async function syncCloudProfile(progress: UserProgress): Promise<void> {
  try {
    if (!progress.playerName || progress.playerName.trim().length < 2) return;
    await fetch('/api/profile/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(progress),
    });
  } catch {
    // Ignore
  }
}
