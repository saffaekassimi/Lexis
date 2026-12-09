import { useState, type FormEvent } from 'react';
import { ArrowRight, Globe, Moon, Sun, User } from 'lucide-react';

interface WelcomeGateProps {
  initialName: string;
  initialCountry?: string;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSubmitUsername: (username: string, country: string) => Promise<void>;
}

const COUNTRIES = [
  'Monde',
  'France',
  'Maroc',
  'Algérie',
  'Tunisie',
  'Canada',
  'Belgique',
  'Suisse',
  'Sénégal',
  'Côte d’Ivoire',
  'Égypte',
  'Arabie saoudite',
  'Émirats arabes unis',
  'Royaume-Uni',
  'États-Unis',
  'Allemagne',
  'Espagne',
  'Italie',
];

export function WelcomeGate({
  initialName,
  initialCountry = 'Monde',
  theme,
  onToggleTheme,
  onSubmitUsername,
}: WelcomeGateProps) {
  const [username, setUsername] = useState(initialName);
  const [country, setCountry] = useState(initialCountry || 'Monde');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const clean = username.trim();
    if (clean.length < 2) {
      setError("Veuillez saisir un nom d'utilisateur d'au moins 2 caractères.");
      return;
    }
    setError(null);
    setSubmitting(true);
    await onSubmitUsername(clean.slice(0, 40), country);
    setSubmitting(false);
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 transition-colors dark:bg-[#090D1A] dark:text-slate-100">
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-[#11182E]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-4 sm:px-6">
          <span className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 dark:text-white">
            Lexis
          </span>

          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-4 w-4 text-amber-400" />
                <span>Mode clair</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-indigo-600" />
                <span>Mode sombre</span>
              </>
            )}
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center px-4 py-10 sm:px-6">
        <div className="grid w-full grid-cols-1 items-stretch overflow-hidden rounded-2xl border border-indigo-100 bg-white shadow-sm dark:border-slate-800 dark:bg-[#11182E] lg:grid-cols-12">
          <div className="flex flex-col justify-between p-6 sm:p-10 lg:col-span-7">
            <div>
              <p className="text-xs font-semibold text-violet-700 dark:text-violet-300">
                Bonjour et bienvenue sur Lexis · Dictionnaire Français–Arabe
              </p>
              <h1 className="font-display text-balance mt-3 text-3xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                Entrez votre nom d’utilisateur pour commencer
              </h1>
              <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Rejoignez tous les apprenants du monde entier sur Lexis, gagnez des étoiles à chaque
                module A–Z validé avec vos 3 cœurs de vie, suivez votre progression et apparaissez
                dans le classement mondial.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-8 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                <div className="sm:col-span-7">
                  <label
                    htmlFor="welcome-username-input"
                    className="mb-2 block text-sm font-semibold text-slate-800 dark:text-slate-200"
                  >
                    Nom d’utilisateur
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-indigo-500 dark:text-violet-400" />
                    <input
                      id="welcome-username-input"
                      type="text"
                      required
                      minLength={2}
                      maxLength={40}
                      autoFocus
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Ex. : Abderrahmane, Sara, Youssef..."
                      className="min-h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-violet-400"
                    />
                  </div>
                </div>

                <div className="sm:col-span-5">
                  <label
                    htmlFor="welcome-country-select"
                    className="mb-2 block text-sm font-semibold text-slate-800 dark:text-slate-200"
                  >
                    Pays / Région
                  </label>
                  <div className="relative">
                    <Globe className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-indigo-500 dark:text-violet-400" />
                    <select
                      id="welcome-country-select"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="min-h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-violet-400"
                    >
                      {COUNTRIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {error && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
              )}

              <button
                type="submit"
                disabled={submitting || username.trim().length < 2}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:from-blue-700 hover:to-violet-700 disabled:opacity-50"
              >
                <span>{submitting ? 'Enregistrement...' : 'Entrer sur Lexis'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>

          <div className="relative min-h-64 bg-slate-100 dark:bg-slate-900 lg:col-span-5">
            <img
              src="/src/assets/images/hero_lexicon_atelier_1796823676187.jpg"
              alt="Dictionnaire franco-arabe ouvert et astrolabe"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 dark:border-slate-800 dark:bg-[#11182E]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 text-xs text-slate-500 sm:px-6 dark:text-slate-400">
          <span>Lexis — Dictionnaire interactif A–Z</span>
          <span>Réalisé par Abderrahmane</span>
        </div>
      </footer>
    </div>
  );
}
