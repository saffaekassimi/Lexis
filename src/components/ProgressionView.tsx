import { useMemo, useState, type FormEvent } from 'react';
import {
  Award,
  BarChart3,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Lock,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import { ALPHABET_MODULES } from '../data/dictionary';
import {
  SCHOLAR_LEVELS,
  SPECIAL_BADGES,
  countCompletedModules,
  countStars,
  getScholarLevel,
} from '../data/badges';
import type { UserProgress } from '../types';

interface ProgressionViewProps {
  progress: UserProgress;
  onOpenModule: (letter: string) => void;
  onAddAgendaTask: (date: string, title: string, moduleLetter?: string) => void;
  onToggleAgendaTask: (taskId: string) => void;
  onDeleteAgendaTask: (taskId: string) => void;
}

const WEEKDAYS_FR = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

function getLast7Days(): Array<{ iso: string; label: string }> {
  const result: Array<{ iso: string; label: string }> = [];
  const base = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' });
    result.push({ iso, label });
  }
  return result;
}

export function ProgressionView({
  progress,
  onOpenModule,
  onAddAgendaTask,
  onToggleAgendaTask,
  onDeleteAgendaTask,
}: ProgressionViewProps) {
  const [moduleFilter, setModuleFilter] = useState<'all' | 'completed' | 'available' | 'locked'>(
    'all',
  );
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskLetter, setNewTaskLetter] = useState('');

  const completedCount = countCompletedModules(progress);
  const starsCount = countStars(progress);
  const level = getScholarLevel(progress.xp);
  const totalBaseWords = ALPHABET_MODULES.reduce((acc, m) => acc + m.words.length, 0);
  const masteryPct = Math.round((completedCount / ALPHABET_MODULES.length) * 100);

  const xpNextProgress =
    level.nextMinXp !== null
      ? Math.min(
          100,
          Math.round(((progress.xp - level.minXp) / (level.nextMinXp - level.minXp)) * 100),
        )
      : 100;

  // 7-day chart dataset
  const last7Days = useMemo(() => {
    return getLast7Days().map((day) => {
      const rec = progress.dailyActivity?.[day.iso];
      return {
        ...day,
        xp: rec?.xpEarned ?? 0,
        words: rec?.wordsLearned ?? 0,
        quizzes: rec?.quizzesCompleted ?? 0,
      };
    });
  }, [progress.dailyActivity]);

  const maxDailyXp = Math.max(50, ...last7Days.map((d) => d.xp));

  // Calendar grid days
  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDayOfMonth = new Date(year, month, 1);
    // Monday=0 .. Sunday=6
    const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: Array<{ iso: string | null; dayNumber: number | null }> = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ iso: null, dayNumber: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(month + 1).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      cells.push({ iso: `${year}-${mm}-${dd}`, dayNumber: d });
    }
    return cells;
  }, [calendarMonth]);

  const filteredModules = useMemo(() => {
    return ALPHABET_MODULES.map((mod, idx) => {
      const modProg = progress.moduleProgress[mod.letter];
      const prevCompleted =
        idx === 0 ||
        progress.freeExploreUnlocked ||
        Boolean(progress.moduleProgress[ALPHABET_MODULES[idx - 1].letter]?.completed);
      const status: 'completed' | 'available' | 'locked' = modProg?.completed
        ? 'completed'
        : prevCompleted
        ? 'available'
        : 'locked';
      return { mod, modProg, prevCompleted, status };
    }).filter((item) => (moduleFilter === 'all' ? true : item.status === moduleFilter));
  }, [moduleFilter, progress.freeExploreUnlocked, progress.moduleProgress]);

  const tasksForSelectedDate = progress.agendaTasks.filter((t) => t.date === selectedDate);

  const handleCreateTask = (e: FormEvent) => {
    e.preventDefault();
    const clean = newTaskTitle.trim();
    if (!clean) return;
    onAddAgendaTask(selectedDate, clean, newTaskLetter || undefined);
    setNewTaskTitle('');
    setNewTaskLetter('');
  };

  return (
    <div className="space-y-10">
      <header className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="text-xs font-semibold text-violet-700 dark:text-violet-300">
          Bonjour {progress.playerName} · Tableau de bord Lexis
        </p>
        <h1 className="font-display mt-1 text-3xl font-semibold text-slate-900 dark:text-white">
          Progression, Graphiques, Tableaux & Agenda
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
          Visualisez votre évolution par lettre sur les graphiques, consultez vos tableaux détaillés
          et planifiez vos séances d’apprentissage dans votre agenda mensuel.
        </p>
      </header>

      {/* Level & Global Progress Summary */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-indigo-100 bg-white p-6 dark:border-slate-800 dark:bg-[#11182E] lg:col-span-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Rang académique</p>
              <h2 className="font-display mt-1 text-2xl font-semibold text-slate-900 dark:text-white">
                {level.title}
              </h2>
            </div>
            <span className="font-mono flex items-center gap-1.5 text-lg font-semibold text-amber-600 tabular-nums dark:text-amber-400">
              <Star className="h-5 w-5 fill-amber-400 text-amber-500" />
              <span>{starsCount} / 26</span>
            </span>
          </div>

          <div className="mt-5">
            <div className="mb-1.5 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
              <span>Progression XP vers le rang suivant</span>
              <span className="font-mono tabular-nums">
                {level.nextMinXp !== null ? `${progress.xp} / ${level.nextMinXp} XP` : 'Rang maximal'}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-600 to-violet-600 transition-transform duration-300"
                style={{ width: `${xpNextProgress}%` }}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:col-span-6">
          <div className="rounded-2xl border border-indigo-100 bg-white p-4 dark:border-slate-800 dark:bg-[#11182E]">
            <p className="text-xs text-slate-500 dark:text-slate-400">Alphabet validé</p>
            <p className="font-mono mt-1 text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
              {masteryPct}%
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
              {completedCount} / 26 modules
            </p>
          </div>

          <div className="rounded-2xl border border-indigo-100 bg-white p-4 dark:border-slate-800 dark:bg-[#11182E]">
            <p className="text-xs text-slate-500 dark:text-slate-400">Expérience</p>
            <p className="font-mono mt-1 text-2xl font-semibold text-blue-700 tabular-nums dark:text-blue-400">
              {progress.xp}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">XP cumulés</p>
          </div>

          <div className="rounded-2xl border border-indigo-100 bg-white p-4 dark:border-slate-800 dark:bg-[#11182E]">
            <p className="text-xs text-slate-500 dark:text-slate-400">Mots appris</p>
            <p className="font-mono mt-1 text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
              {progress.learnedWordIds.length}
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
              base {totalBaseWords} mots
            </p>
          </div>

          <div className="rounded-2xl border border-indigo-100 bg-white p-4 dark:border-slate-800 dark:bg-[#11182E]">
            <p className="text-xs text-slate-500 dark:text-slate-400">Séances IA</p>
            <p className="font-mono mt-1 text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
              {progress.aiSessionsCount}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {progress.streakDays} j. de série
            </p>
          </div>
        </div>
      </section>

      {/* Section: Charts (Graphiques) */}
      <section aria-label="Graphiques de progression" className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Chart 1: 7-day XP & Activity Bar Chart */}
        <div className="rounded-2xl border border-indigo-100 bg-white p-6 dark:border-slate-800 dark:bg-[#11182E] lg:col-span-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Activité des 7 derniers jours
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Points XP gagnés chaque jour
              </p>
            </div>
            <BarChart3 className="h-5 w-5 text-blue-600 dark:text-violet-400" />
          </div>

          <div className="mt-6 flex h-44 items-end justify-between gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
            {last7Days.map((day) => {
              const pct = Math.max(4, Math.round((day.xp / maxDailyXp) * 100));
              return (
                <div key={day.iso} className="flex flex-1 flex-col items-center gap-1.5">
                  <span className="font-mono text-[10px] font-medium text-slate-600 tabular-nums dark:text-slate-300">
                    {day.xp > 0 ? day.xp : '0'}
                  </span>
                  <div className="flex h-32 w-full items-end justify-center">
                    <div
                      title={`${day.label} : ${day.xp} XP · ${day.words} mots · ${day.quizzes} quiz`}
                      className={`w-full max-w-8 rounded-t-md transition-all ${
                        day.xp > 0
                          ? 'bg-gradient-to-t from-blue-600 to-violet-500'
                          : 'bg-slate-200 dark:bg-slate-800'
                      }`}
                      style={{ height: `${day.xp > 0 ? pct : 6}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex items-center justify-between gap-2 text-center">
            {last7Days.map((day) => (
              <span
                key={day.iso}
                className="flex-1 truncate text-[10px] text-slate-500 dark:text-slate-400"
              >
                {day.label}
              </span>
            ))}
          </div>
        </div>

        {/* Chart 2: 26 Modules A-Z Mastery & Quiz Score Bar Chart */}
        <div className="rounded-2xl border border-indigo-100 bg-white p-6 dark:border-slate-800 dark:bg-[#11182E] lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Graphique de maîtrise par module (A – Z)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Mots appris (bleu) et score au quiz (violet) sur 5 par lettre
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-xs bg-blue-600" />
                Mots appris
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-xs bg-violet-600" />
                Score quiz
              </span>
            </div>
          </div>

          <div className="mt-4 flex h-44 items-end gap-1 overflow-x-auto border-b border-slate-200 pb-2 dark:border-slate-800">
            {ALPHABET_MODULES.map((mod) => {
              const learned = mod.words.filter((w) =>
                progress.learnedWordIds.includes(w.id),
              ).length;
              const quizScore = progress.moduleProgress[mod.letter]?.bestScore ?? 0;
              const learnedPct = Math.round((learned / mod.words.length) * 100);
              const quizPct = Math.round((quizScore / mod.words.length) * 100);

              return (
                <button
                  key={mod.letter}
                  type="button"
                  onClick={() => onOpenModule(mod.letter)}
                  title={`Module ${mod.letter} : ${learned}/5 mots · Quiz ${quizScore}/5`}
                  className="group flex min-w-5 flex-1 flex-col items-center gap-1 focus:outline-none"
                >
                  <div className="flex h-36 w-full items-end justify-center gap-0.5">
                    <div
                      className="w-1/2 rounded-t-xs bg-blue-600/90 transition-opacity group-hover:opacity-80"
                      style={{ height: `${Math.max(4, learnedPct)}%` }}
                    />
                    <div
                      className="w-1/2 rounded-t-xs bg-violet-600/90 transition-opacity group-hover:opacity-80"
                      style={{ height: `${Math.max(4, quizPct)}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex gap-1 overflow-x-auto text-center">
            {ALPHABET_MODULES.map((mod) => (
              <span
                key={mod.letter}
                className="min-w-5 flex-1 font-mono text-[10px] font-semibold text-slate-600 dark:text-slate-300"
              >
                {mod.letter}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Section: Interactive Study Agenda & Monthly Calendar */}
      <section
        aria-label="Agenda d'apprentissage"
        className="rounded-2xl border border-indigo-100 bg-white p-6 dark:border-slate-800 dark:bg-[#11182E]"
      >
        <div className="mb-6 flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <Calendar className="h-5 w-5 text-blue-600 dark:text-violet-400" />
            <div>
              <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
                Agenda & Calendrier d’étude
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Consultez vos jours d’activité et planifiez vos prochains modules ou révisions
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setCalendarMonth(
                  (d) => new Date(d.getFullYear(), d.getMonth() - 1, 1),
                )
              }
              aria-label="Mois précédent"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-36 text-center text-sm font-semibold capitalize text-slate-900 dark:text-white">
              {calendarMonth.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
            </span>
            <button
              type="button"
              onClick={() =>
                setCalendarMonth(
                  (d) => new Date(d.getFullYear(), d.getMonth() + 1, 1),
                )
              }
              aria-label="Mois suivant"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Calendar Grid */}
          <div className="lg:col-span-7">
            <div className="mb-2 grid grid-cols-7 gap-1.5 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
              {WEEKDAYS_FR.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {calendarDays.map((cell, i) => {
                if (!cell.iso || cell.dayNumber === null) {
                  return <div key={`empty-${i}`} className="h-12" />;
                }
                const dayActivity = progress.dailyActivity?.[cell.iso];
                const hasTasks = progress.agendaTasks.some((t) => t.date === cell.iso);
                const isSelected = selectedDate === cell.iso;
                const hasXp = Boolean(dayActivity && dayActivity.xpEarned > 0);

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => setSelectedDate(cell.iso!)}
                    className={`flex h-12 flex-col items-center justify-center rounded-xl border text-xs font-medium transition-colors ${
                      isSelected
                        ? 'border-violet-600 bg-gradient-to-br from-blue-600 to-violet-600 text-white'
                        : hasXp
                        ? 'border-blue-200 bg-blue-50/70 text-blue-900 hover:bg-blue-100/70 dark:border-blue-800/70 dark:bg-blue-950/40 dark:text-blue-200'
                        : 'border-slate-200/80 bg-slate-50/50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="font-mono tabular-nums">{cell.dayNumber}</span>
                    {(hasXp || hasTasks) && (
                      <span
                        className={`mt-0.5 text-[9px] font-mono ${
                          isSelected
                            ? 'text-amber-200'
                            : hasXp
                            ? 'text-blue-700 dark:text-violet-300'
                            : 'text-slate-400'
                        }`}
                      >
                        {hasXp ? `+${dayActivity!.xpEarned}` : 'Plan'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Day Agenda Planner */}
          <div className="flex flex-col justify-between rounded-xl border border-indigo-100 bg-slate-50/60 p-5 dark:border-slate-800 dark:bg-slate-900/50 lg:col-span-5">
            <div>
              <p className="text-xs font-semibold text-violet-700 dark:text-violet-300">
                Programme du{' '}
                {new Date(`${selectedDate}T12:00:00`).toLocaleDateString('fr-FR', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                })}
              </p>

              {progress.dailyActivity?.[selectedDate] && (
                <p className="mt-1 font-mono text-xs text-slate-600 tabular-nums dark:text-slate-300">
                  Bilan du jour : {progress.dailyActivity[selectedDate].xpEarned} XP ·{' '}
                  {progress.dailyActivity[selectedDate].wordsLearned} mots ·{' '}
                  {progress.dailyActivity[selectedDate].quizzesCompleted} quiz
                </p>
              )}

              <div className="mt-4 space-y-2.5">
                {tasksForSelectedDate.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    Aucune séance planifiée pour cette date. Ajoutez un objectif ci-dessous.
                  </p>
                ) : (
                  tasksForSelectedDate.map((task) => (
                    <div
                      key={task.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-indigo-100 bg-white p-3 dark:border-slate-800 dark:bg-[#11182E]"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleAgendaTask(task.id)}
                        className="flex flex-1 items-center gap-2.5 text-left"
                      >
                        <CheckCircle2
                          className={`h-4 w-4 shrink-0 ${
                            task.completed
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-slate-300 dark:text-slate-600'
                          }`}
                        />
                        <span
                          className={`text-xs font-medium ${
                            task.completed
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          {task.moduleLetter ? `[Module ${task.moduleLetter}] ` : ''}
                          {task.title}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteAgendaTask(task.id)}
                        aria-label="Supprimer cette tâche de l'agenda"
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            <form onSubmit={handleCreateTask} className="mt-5 space-y-2.5 border-t border-slate-200 pt-4 dark:border-slate-800">
              <div className="flex gap-2">
                <select
                  aria-label="Module associé"
                  value={newTaskLetter}
                  onChange={(e) => setNewTaskLetter(e.target.value)}
                  className="min-h-10 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <option value="">Module</option>
                  {ALPHABET_MODULES.map((m) => (
                    <option key={m.letter} value={m.letter}>
                      {m.letter}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Ex. : Réviser la lettre B + quiz..."
                  className="min-h-10 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <button
                type="submit"
                disabled={!newTaskTitle.trim()}
                className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-xs font-semibold text-white hover:from-blue-700 hover:to-violet-700 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Ajouter à l’agenda</span>
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Special Badges Collection */}
      <section aria-label="Badges spéciaux">
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
            Badges Spéciaux ({progress.unlockedBadges.length} / {SPECIAL_BADGES.length})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Débloquez-les grâce à vos étoiles, XP et séances avec le Tuteur IA
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SPECIAL_BADGES.map((badge) => {
            const unlocked = progress.unlockedBadges.includes(badge.id);
            const pct = unlocked ? 100 : badge.getProgressPercent(progress);

            return (
              <div
                key={badge.id}
                className={`rounded-2xl border p-5 transition-colors ${
                  unlocked
                    ? 'border-violet-300 bg-violet-50/40 dark:border-violet-700/60 dark:bg-violet-950/20'
                    : 'border-indigo-100 bg-white dark:border-slate-800 dark:bg-[#11182E]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                        unlocked
                          ? 'bg-violet-100 text-violet-700 dark:bg-violet-900/50 dark:text-violet-300'
                          : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'
                      }`}
                    >
                      {unlocked ? <Award className="h-5 w-5" /> : <Lock className="h-4 w-4" />}
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                        {badge.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {badge.xpRequirementHint}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      unlocked
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {unlocked ? 'Débloqué' : `${pct}%`}
                  </span>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {badge.description}
                </p>

                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full ${
                      unlocked
                        ? 'bg-gradient-to-r from-blue-600 to-violet-600'
                        : 'bg-blue-600 dark:bg-violet-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Detailed 26-Module Table + Filter */}
      <section aria-label="Détail des 26 modules">
        <div className="mb-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
            Tableau détaillé par module (A – Z)
          </h2>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            {(
              [
                { id: 'all', label: 'Tous' },
                { id: 'completed', label: 'Validés' },
                { id: 'available', label: 'Disponibles' },
                { id: 'locked', label: 'Verrouillés' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setModuleFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  moduleFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-[#11182E] dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-indigo-100 bg-white dark:border-slate-800 dark:bg-[#11182E]">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="px-5 py-3.5 font-medium">Module</th>
                <th className="px-5 py-3.5 font-medium">Thème</th>
                <th className="px-5 py-3.5 font-medium">Mots appris</th>
                <th className="px-5 py-3.5 font-medium">Meilleur quiz</th>
                <th className="px-5 py-3.5 font-medium">Tentatives</th>
                <th className="px-5 py-3.5 font-medium">Statut</th>
                <th className="px-5 py-3.5 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredModules.map(({ mod, modProg, prevCompleted, status }) => {
                const learnedCount = mod.words.filter((w) =>
                  progress.learnedWordIds.includes(w.id),
                ).length;

                return (
                  <tr
                    key={mod.letter}
                    className="transition-colors hover:bg-indigo-50/40 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-5 py-3.5 font-display text-base font-semibold text-slate-900 dark:text-white">
                      {mod.letter}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700 dark:text-slate-200">{mod.title}</td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-600 tabular-nums dark:text-slate-300">
                      {learnedCount} / {mod.words.length}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-600 tabular-nums dark:text-slate-300">
                      {modProg ? `${modProg.bestScore} / ${modProg.totalQuestions}` : '—'}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-600 tabular-nums dark:text-slate-300">
                      {modProg ? modProg.attempts : 0}
                    </td>
                    <td className="px-5 py-3.5">
                      {status === 'completed' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Validé · ★</span>
                        </span>
                      ) : status === 'available' ? (
                        <span className="text-xs font-medium text-blue-700 dark:text-violet-300">
                          Disponible
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-slate-400 dark:text-slate-500">
                          <Lock className="h-3 w-3" />
                          <span>Verrouillé</span>
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        disabled={!prevCompleted && !modProg?.completed}
                        onClick={() => onOpenModule(mod.letter)}
                        className="rounded-lg border border-indigo-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        Ouvrir
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Scholar Ranks Reference Table */}
      <section aria-label="Tableau des rangs académiques">
        <h2 className="font-display mb-4 text-2xl font-semibold text-slate-900 dark:text-white">
          Tableau des rangs et paliers XP
        </h2>
        <div className="overflow-x-auto rounded-2xl border border-indigo-100 bg-white dark:border-slate-800 dark:bg-[#11182E]">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="px-5 py-3.5 font-medium">Rang</th>
                <th className="px-5 py-3.5 font-medium">Seuil XP</th>
                <th className="px-5 py-3.5 font-medium">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {SCHOLAR_LEVELS.map((lvl) => {
                const reached = progress.xp >= lvl.minXp;
                const isCurrent = level.title === lvl.title;
                return (
                  <tr
                    key={lvl.title}
                    className={isCurrent ? 'bg-indigo-50/70 dark:bg-indigo-950/30' : ''}
                  >
                    <td className="px-5 py-3 font-medium text-slate-900 dark:text-white">
                      {lvl.title}
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-slate-600 tabular-nums dark:text-slate-300">
                      {lvl.minXp.toLocaleString('fr-FR')} XP
                    </td>
                    <td className="px-5 py-3 text-xs font-semibold">
                      {isCurrent ? (
                        <span className="text-blue-700 dark:text-violet-300">Rang actuel</span>
                      ) : reached ? (
                        <span className="text-emerald-700 dark:text-emerald-300">Atteint</span>
                      ) : (
                        <span className="text-slate-400 dark:text-slate-500">À débloquer</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Personal AI-searched Dictionary Words */}
      {progress.customWords.length > 0 && (
        <section aria-label="Mots ajoutés via la recherche dictionnaire">
          <h2 className="font-display mb-4 text-2xl font-semibold text-slate-900 dark:text-white">
            Votre dictionnaire personnel ({progress.customWords.length})
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {progress.customWords.map((w) => (
              <div
                key={w.id}
                className="rounded-xl border border-indigo-100 bg-white p-4 dark:border-slate-800 dark:bg-[#11182E]"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                    {w.word}
                  </h3>
                  <span
                    className="arabic-script text-lg font-bold text-indigo-700 dark:text-violet-300"
                    dir="rtl"
                  >
                    {w.arabic}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {w.partOfSpeech} · {w.phonetic} · {w.arabicTransliteration}
                </p>
                <p className="mt-2 text-sm text-slate-700 dark:text-slate-200">{w.definition}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
