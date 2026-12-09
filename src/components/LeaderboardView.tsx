import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Bot,
  Globe,
  RefreshCw,
  Save,
  Search,
  Star,
  Target,
  Trophy,
  UserPlus,
} from 'lucide-react';
import { countCompletedModules, countStars, getScholarLevel } from '../data/badges';
import type { LeaderboardEntry, UserProgress } from '../types';
import { syncLeaderboard } from '../utils/storage';

interface LeaderboardViewProps {
  progress: UserProgress;
  onUpdatePlayerName: (name: string) => void;
  onSwitchUser: () => void;
}

export function LeaderboardView({
  progress,
  onUpdatePlayerName,
  onSwitchUser,
}: LeaderboardViewProps) {
  const [nameInput, setNameInput] = useState(progress.playerName);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'humans' | 'bots'>('all');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    setNameInput(progress.playerName);
  }, [progress.playerName]);

  const fetchBoard = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/leaderboard');
      if (!response.ok) {
        throw new Error('Impossible de charger le classement mondial.');
      }
      const data = (await response.json()) as { entries?: LeaderboardEntry[] };
      setEntries(Array.isArray(data.entries) ? data.entries : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de chargement du classement.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    syncLeaderboard(progress).then((synced) => {
      if (synced) {
        setEntries(synced);
        setLoading(false);
      } else {
        fetchBoard();
      }
    });

    const refreshInterval = setInterval(() => {
      void fetch('/api/leaderboard')
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { entries?: LeaderboardEntry[] } | null) => {
          if (data && Array.isArray(data.entries)) {
            setEntries(data.entries);
          }
        })
        .catch(() => {
          // Ignore background refresh error
        });
    }, 30000);

    return () => clearInterval(refreshInterval);
  }, [progress]);

  const handleSaveName = async (e: FormEvent) => {
    e.preventDefault();
    const clean = nameInput.trim();
    if (clean.length < 2 || saving) return;

    setSaving(true);
    setStatusMessage(null);
    setError(null);
    onUpdatePlayerName(clean);

    const updated = { ...progress, playerName: clean };
    const synced = await syncLeaderboard(updated);
    if (synced) {
      setEntries(synced);
      setStatusMessage(
        "Votre nom d'utilisateur et votre score ont été mis à jour dans le classement mondial.",
      );
    } else {
      setError('Erreur lors de la mise à jour du classement.');
    }
    setSaving(false);
  };

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      if (typeFilter === 'humans' && entry.isBot) return false;
      if (typeFilter === 'bots' && !entry.isBot) return false;
      if (!q) return true;
      return (
        entry.name.toLowerCase().includes(q) ||
        (entry.country || 'Monde').toLowerCase().includes(q) ||
        (entry.botSpeed || '').toLowerCase().includes(q)
      );
    });
  }, [entries, searchQuery, typeFilter]);

  const level = getScholarLevel(progress.xp);
  const myIndex = entries.findIndex((e) => e.id === progress.playerId);
  const myRank = myIndex + 1;
  const rivalAbove = myIndex > 0 ? entries[myIndex - 1] : null;
  const xpToOvertake = rivalAbove ? Math.max(1, rivalAbove.xp - progress.xp + 1) : 0;
  const botCount = entries.filter((e) => e.isBot).length;
  const humanCount = entries.length - botCount;

  return (
    <div className="space-y-8">
      <header className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800 sm:flex-row sm:items-end">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold text-violet-700 dark:text-violet-300">
            <Globe className="h-3.5 w-3.5" />
            <span>
              Classement mondial Lexis · {humanCount} joueur{humanCount > 1 ? 's' : ''} et{' '}
              {botCount} robots actifs
            </span>
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-slate-900 dark:text-white">
            Classement Global & Défi des Robots
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
            Affrontez les apprenants du monde entier et 10 robots aux rythmes variés (du très lent
            au turbo) pour décrocher la 1re place du classement.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onSwitchUser}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-indigo-200 px-4 py-2 text-sm font-medium text-indigo-700 transition-colors hover:bg-indigo-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:text-violet-300 dark:hover:bg-slate-800"
          >
            <UserPlus className="h-4 w-4" />
            <span>Changer d’utilisateur</span>
          </button>

          <button
            type="button"
            onClick={fetchBoard}
            disabled={loading}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualiser</span>
          </button>
        </div>
      </header>

      {/* Challenge Target Callout */}
      {myRank > 0 && (
        <section className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-blue-50/80 to-violet-50/80 p-5 dark:border-indigo-900/60 dark:from-[#111936] dark:to-[#191538]">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              {myRank === 1 ? (
                <Trophy className="mt-0.5 h-5 w-5 text-amber-500 shrink-0" />
              ) : (
                <Target className="mt-0.5 h-5 w-5 text-blue-600 dark:text-violet-400 shrink-0" />
              )}
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {myRank === 1
                    ? `Bravo ${progress.playerName} ! Vous êtes actuellement 1er du classement mondial !`
                    : `Prochain objectif : dépasser ${rivalAbove?.name} (rang #${myRank - 1})`}
                </p>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  {myRank === 1
                    ? 'Continuez les quiz et vos révisions pour conserver votre avance devant les robots les plus rapides.'
                    : `Gagnez encore ${xpToOvertake.toLocaleString('fr-FR')} XP avec les mots, quiz ou le Tuteur IA pour prendre sa place.`}
                </p>
              </div>
            </div>
            <span className="font-mono text-sm font-semibold text-blue-700 tabular-nums whitespace-nowrap dark:text-violet-300">
              Rang #{myRank} / {entries.length}
            </span>
          </div>
        </section>
      )}

      {/* Profile Sync Card */}
      <section className="rounded-2xl border border-indigo-100 bg-white p-6 dark:border-slate-800 dark:bg-[#11182E]">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Bonjour {progress.playerName} · Votre fiche mondiale ({progress.country || 'Monde'})
            </p>
            <h2 className="font-display mt-1 text-xl font-semibold text-slate-900 dark:text-white">
              {progress.playerName}
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              {level.title} ·{' '}
              <span className="font-mono font-semibold text-amber-600 tabular-nums dark:text-amber-400">
                {countStars(progress)} ★
              </span>{' '}
              · <span className="font-mono tabular-nums">{progress.xp} XP</span> ·{' '}
              <span className="font-mono tabular-nums">
                {countCompletedModules(progress)}/26 modules
              </span>
            </p>
          </div>

          <form onSubmit={handleSaveName} className="flex flex-col gap-3 sm:flex-row lg:col-span-7">
            <label htmlFor="leaderboard-name-input" className="sr-only">
              Modifier votre nom d’utilisateur
            </label>
            <input
              id="leaderboard-name-input"
              type="text"
              minLength={2}
              maxLength={40}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Votre nom d'utilisateur..."
              className="min-h-11 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-violet-400"
            />
            <button
              type="submit"
              disabled={saving || nameInput.trim().length < 2}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:from-blue-700 hover:to-violet-700 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'Mise à jour...' : 'Mettre à jour mon nom'}</span>
            </button>
          </form>
        </div>

        {statusMessage && (
          <p className="mt-3 text-xs font-medium text-emerald-700 dark:text-emerald-300">
            {statusMessage}
          </p>
        )}
        {error && (
          <p className="mt-3 text-xs font-medium text-rose-700 dark:text-rose-400">{error}</p>
        )}
      </section>

      {/* Search + Segmented Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-indigo-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher un joueur, un robot ou un pays..."
            className="min-h-11 w-full rounded-xl border border-indigo-100 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-800 dark:bg-[#11182E] dark:text-white dark:focus:border-violet-400"
          />
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800 shrink-0">
          {(
            [
              { id: 'all', label: 'Tous' },
              { id: 'humans', label: 'Joueurs' },
              { id: 'bots', label: 'Robots' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTypeFilter(tab.id)}
              className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                typeFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#11182E] dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Rankings Table */}
      <section className="overflow-x-auto rounded-2xl border border-indigo-100 bg-white dark:border-slate-800 dark:bg-[#11182E]">
        {loading && entries.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            Chargement du classement mondial...
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="p-10 text-center">
            <Trophy className="mx-auto h-7 w-7 text-amber-500" />
            <p className="mt-3 text-sm font-medium text-slate-800 dark:text-slate-200">
              Aucun participant trouvé pour cette recherche.
            </p>
          </div>
        ) : (
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="px-5 py-3.5 font-medium">Rang</th>
                <th className="px-5 py-3.5 font-medium">Participant</th>
                <th className="px-5 py-3.5 font-medium">Pays</th>
                <th className="px-5 py-3.5 font-medium">Niveau / Rythme</th>
                <th className="px-5 py-3.5 text-right font-medium">Modules</th>
                <th className="px-5 py-3.5 text-right font-medium">Étoiles</th>
                <th className="px-5 py-3.5 text-right font-medium">Badges</th>
                <th className="px-5 py-3.5 text-right font-medium">XP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredEntries.map((entry) => {
                const realRank = entries.findIndex((x) => x.id === entry.id) + 1;
                const isMe = entry.id === progress.playerId;
                return (
                  <tr
                    key={entry.id}
                    className={
                      isMe
                        ? 'bg-indigo-50/80 dark:bg-indigo-950/35'
                        : 'hover:bg-indigo-50/40 dark:hover:bg-slate-800/40'
                    }
                  >
                    <td className="px-5 py-3.5 font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-white">
                      #{realRank}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-slate-900 dark:text-white">
                      <span className="inline-flex items-center gap-2">
                        {entry.isBot && (
                          <Bot
                            className="h-4 w-4 text-violet-600 dark:text-violet-400 shrink-0"
                            aria-label="Robot"
                          />
                        )}
                        <span>{entry.name}</span>
                        {isMe && (
                          <span className="text-xs font-semibold text-blue-700 dark:text-violet-300">
                            (Vous)
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                      {entry.country || 'Monde'}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                      {entry.isBot
                        ? `${entry.levelTitle} · Robot ${entry.botSpeed || ''}`
                        : entry.levelTitle}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs text-slate-700 tabular-nums dark:text-slate-300">
                      {entry.modulesCompleted} / 26
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs text-slate-900 tabular-nums dark:text-white">
                      <span className="inline-flex items-center gap-1">
                        <span>{entry.stars}</span>
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs text-slate-700 tabular-nums dark:text-slate-300">
                      {entry.badgesCount}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-sm font-semibold text-blue-700 tabular-nums dark:text-violet-300">
                      {entry.xp.toLocaleString('fr-FR')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
