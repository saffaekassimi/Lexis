export type VisualTheme =
  | 'nature'
  | 'astronomy'
  | 'science'
  | 'architecture'
  | 'art'
  | 'ocean'
  | 'music'
  | 'literature'
  | 'travel'
  | 'light'
  | 'food'
  | 'emotion';

export type ThemeVariant =
  | 'sapphire'
  | 'ocean'
  | 'royal'
  | 'emerald'
  | 'sunset'
  | 'candy'
  | 'galaxy'
  | 'gold'
  | 'volcano'
  | 'mint'
  | 'lavender'
  | 'cyber';

export interface AudioSettings {
  volume: number; // 0.1 - 1.0
  boost: number; // 1.0 - 3.0 (WebAudio amplification)
  rate: number; // 0.7 - 1.3
  muted: boolean;
}

export interface DailyActivityRecord {
  date: string;
  xpEarned: number;
  wordsLearned: number;
  quizzesCompleted: number;
}

export interface AgendaTask {
  id: string;
  date: string;
  title: string;
  moduleLetter?: string;
  completed: boolean;
}

export interface DictionaryWord {
  id: string;
  letter: string;
  word: string;
  partOfSpeech: string;
  phonetic: string;
  definition: string;
  example: string;
  examples?: string[];
  arabic: string;
  arabicTransliteration: string;
  visualTheme: VisualTheme;
  motif: string;
  imageUrl?: string;
  sources?: Array<{ title: string; url: string }>;
  difficulty?: 'facile' | 'moyen' | 'difficile' | 'expert';
}

export interface AlphabetModule {
  letter: string;
  index: number;
  title: string;
  subtitle: string;
  words: DictionaryWord[];
}

export interface ModuleProgress {
  completed: boolean;
  starEarned: boolean;
  bestScore: number;
  totalQuestions: number;
  attempts: number;
  completedAt?: string;
}

export interface UserProgress {
  playerId: string;
  playerName: string;
  country: string;
  hasSetUsername: boolean;
  xp: number;
  learnedWordIds: string[];
  favoriteWordIds: string[];
  customWords: DictionaryWord[];
  wordOverrides?: Record<string, DictionaryWord>;
  deletedWordIds?: string[];
  moduleProgress: Record<string, ModuleProgress>;
  unlockedBadges: string[];
  aiSessionsCount: number;
  perfectQuizCount: number;
  freeExploreUnlocked: boolean;
  streakDays: number;
  lastActiveDate: string;
  dailyActivity: Record<string, DailyActivityRecord>;
  agendaTasks: AgendaTask[];
}

export interface WordCorrectionToken {
  original: string;
  corrected: string;
  status: 'correct' | 'spelling' | 'grammar' | 'style';
  explanation: string;
  arabicMeaning: string;
}

export interface AiTutorResponse {
  engine?: 'gemini' | 'open-linguistic';
  wordByWordAnalysis: WordCorrectionToken[];
  correctedPrompt: string;
  overallFeedback: string;
  aiResponse: string;
  suggestedVocab: Array<{
    word: string;
    arabic: string;
    definition: string;
  }>;
}

export interface ChatTurn {
  id: string;
  userPrompt: string;
  result: AiTutorResponse;
  createdAt: string;
  xpAwarded: number;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  country?: string;
  isBot?: boolean;
  botSpeed?: string;
  xp: number;
  stars: number;
  modulesCompleted: number;
  wordsLearned: number;
  badgesCount: number;
  levelTitle: string;
  updatedAt: string;
}

export interface SpecialBadge {
  id: string;
  title: string;
  description: string;
  category: 'modules' | 'vocabulaire' | 'excellence' | 'ia';
  xpRequirementHint: string;
  checkUnlocked: (progress: UserProgress) => boolean;
  getProgressPercent: (progress: UserProgress) => number;
}
