import { useState } from 'react';
import {
  Lock,
  LogOut,
  Moon,
  Palette,
  SlidersHorizontal,
  Sun,
  Unlock,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AudioSettings, ThemeVariant, UserProgress } from '../types';
import { speakText } from '../utils/speech';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  progress: UserProgress;
  theme: 'light' | 'dark';
  themeVariant: ThemeVariant;
  audioSettings: AudioSettings;
  onChangeTheme: (theme: 'light' | 'dark') => void;
  onChangeThemeVariant: (variant: ThemeVariant) => void;
  onChangeAudioSettings: (settings: AudioSettings) => void;
  onToggleFreeExplore: () => void;
  onLogout: () => void;
}

const THEME_VARIANTS: Array<{
  id: ThemeVariant;
  name: string;
  description: string;
  swatchClass: string;
}> = [
  {
    id: 'sapphire',
    name: 'Saphir & Améthyste',
    description: 'Bleu profond et violet lumineux',
    swatchClass: 'from-blue-600 to-violet-600',
  },
  {
    id: 'ocean',
    name: 'Océan & Sarcelle',
    description: 'Bleu azur et turquoise éclatant',
    swatchClass: 'from-sky-500 to-teal-500',
  },
  {
    id: 'royal',
    name: 'Nuit Royale',
    description: 'Violet intense et pourpre magenta',
    swatchClass: 'from-violet-700 to-fuchsia-600',
  },
];

export function SettingsModal({
  open,
  onClose,
  progress,
  theme,
  themeVariant,
  audioSettings,
  onChangeTheme,
  onChangeThemeVariant,
  onChangeAudioSettings,
  onToggleFreeExplore,
  onLogout,
}: SettingsModalProps) {
  const [testingLang, setTestingLang] = useState<'fr-FR' | 'ar-SA' | null>(null);

  if (!open) return null;

  const handleTestVoice = async (lang: 'fr-FR' | 'ar-SA') => {
    setTestingLang(lang);
    try {
      const sample =
        lang === 'fr-FR' ? 'Bonjour, bienvenue sur Lexis.' : 'مَرْحَبًا بِكُمْ فِي لِيكْسِيس';
      await speakText(sample, lang, 'Marhaban bikoum fi Lexis', audioSettings);
    } finally {
      setTestingLang(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="lexis-surface relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border p-6 shadow-2xl sm:p-8">
        <div className="mb-6 flex items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="lexis-gradient-br flex h-10 w-10 items-center justify-center rounded-xl text-white">
              <SlidersHorizontal className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="settings-modal-title"
                className="font-display text-2xl font-semibold text-slate-900 dark:text-white"
              >
                Paramètres de Lexis
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Audio amplifié, thèmes visuels, accès libre et gestion du compte
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer les paramètres"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-8">
          {/* Section 1: Sound & Amplification */}
          <section aria-labelledby="settings-sound-heading" className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                {audioSettings.muted ? (
                  <VolumeX className="h-5 w-5 text-rose-500" />
                ) : (
                  <Volume2 className="h-5 w-5 text-blue-600 dark:text-violet-400" />
                )}
                <h3
                  id="settings-sound-heading"
                  className="text-base font-semibold text-slate-900 dark:text-white"
                >
                  Paramètres du son et amplification
                </h3>
              </div>

              <button
                type="button"
                onClick={() =>
                  onChangeAudioSettings({ ...audioSettings, muted: !audioSettings.muted })
                }
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  audioSettings.muted
                    ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300'
                    : 'border-indigo-200 bg-indigo-50/70 text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-violet-300'
                }`}
              >
                {audioSettings.muted ? 'Son coupé (activer)' : 'Son activé'}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 rounded-xl border border-indigo-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/60 sm:grid-cols-3">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-200">
                  <label htmlFor="audio-volume-range">Volume</label>
                  <span className="font-mono tabular-nums">
                    {Math.round(audioSettings.volume * 100)}%
                  </span>
                </div>
                <input
                  id="audio-volume-range"
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={audioSettings.volume}
                  onChange={(e) =>
                    onChangeAudioSettings({
                      ...audioSettings,
                      muted: false,
                      volume: Number(e.target.value),
                    })
                  }
                  className="w-full accent-blue-600 dark:accent-violet-500"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-200">
                  <label htmlFor="audio-boost-range">Amplification</label>
                  <span className="font-mono font-semibold text-blue-700 tabular-nums dark:text-violet-300">
                    {Math.round(audioSettings.boost * 100)}%
                  </span>
                </div>
                <input
                  id="audio-boost-range"
                  type="range"
                  min={1}
                  max={3}
                  step={0.1}
                  value={audioSettings.boost}
                  onChange={(e) =>
                    onChangeAudioSettings({
                      ...audioSettings,
                      muted: false,
                      boost: Number(e.target.value),
                    })
                  }
                  className="w-full accent-violet-600 dark:accent-violet-400"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-200">
                  <label htmlFor="audio-rate-range">Vitesse</label>
                  <span className="font-mono tabular-nums">{audioSettings.rate.toFixed(2)}x</span>
                </div>
                <input
                  id="audio-rate-range"
                  type="range"
                  min={0.7}
                  max={1.3}
                  step={0.05}
                  value={audioSettings.rate}
                  onChange={(e) =>
                    onChangeAudioSettings({
                      ...audioSettings,
                      rate: Number(e.target.value),
                    })
                  }
                  className="w-full accent-blue-600 dark:accent-violet-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={audioSettings.muted || testingLang !== null}
                onClick={() => handleTestVoice('fr-FR')}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-indigo-200 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-indigo-50 disabled:opacity-50 whitespace-nowrap dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Volume2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <span>{testingLang === 'fr-FR' ? 'Lecture FR...' : 'Tester le son (FR)'}</span>
              </button>
              <button
                type="button"
                disabled={audioSettings.muted || testingLang !== null}
                onClick={() => handleTestVoice('ar-SA')}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-indigo-200 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-indigo-50 disabled:opacity-50 whitespace-nowrap dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Volume2 className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                <span>{testingLang === 'ar-SA' ? 'Lecture AR...' : 'Tester le son (AR)'}</span>
              </button>
            </div>
          </section>

          {/* Section 2: Themes */}
          <section
            aria-labelledby="settings-theme-heading"
            className="space-y-4 border-t border-slate-200 pt-6 dark:border-slate-800"
          >
            <div className="flex items-center gap-2">
              <Palette className="h-5 w-5 text-violet-600 dark:text-violet-400" />
              <h3
                id="settings-theme-heading"
                className="text-base font-semibold text-slate-900 dark:text-white"
              >
                Apparence et thèmes
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onChangeTheme('light')}
                className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors ${
                  theme === 'light'
                    ? 'border-blue-600 bg-blue-50 text-blue-800 dark:border-blue-400 dark:bg-blue-950/60 dark:text-blue-200'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <Sun className="h-4 w-4 text-amber-500" />
                <span>Thème clair</span>
              </button>

              <button
                type="button"
                onClick={() => onChangeTheme('dark')}
                className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors ${
                  theme === 'dark'
                    ? 'border-violet-600 bg-violet-50 text-violet-900 dark:border-violet-400 dark:bg-violet-950/60 dark:text-violet-200'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <Moon className="h-4 w-4 text-violet-500" />
                <span>Mode sombre</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {THEME_VARIANTS.map((variant) => {
                const active = themeVariant === variant.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChangeThemeVariant(variant.id)}
                    className={`rounded-xl border p-3.5 text-left transition-colors ${
                      active
                        ? 'lexis-accent-border lexis-subtle-bg ring-2 ring-blue-500/30 dark:ring-violet-400/30'
                        : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div
                      className={`mb-2 h-3 w-full rounded-full bg-gradient-to-r ${variant.swatchClass}`}
                    />
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white">
                        {variant.name}
                      </p>
                      {active && (
                        <span className="lexis-accent-text text-[10px] font-bold">Actif</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {variant.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Section 3: Free Access A-Z (moved from Home to Settings as requested) */}
          <section
            aria-labelledby="settings-access-heading"
            className="space-y-3 border-t border-slate-200 pt-6 dark:border-slate-800"
          >
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h3
                  id="settings-access-heading"
                  className="text-base font-semibold text-slate-900 dark:text-white"
                >
                  Accès aux 26 modules (A – Z)
                </h3>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  Par défaut, chaque quiz réussi (sans dépasser 3 fautes) débloque la lettre suivante.
                  Vous pouvez activer l’accès libre ici.
                </p>
              </div>

              <button
                type="button"
                onClick={onToggleFreeExplore}
                className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  progress.freeExploreUnlocked
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'bg-gradient-to-r from-blue-600 to-violet-600 text-white hover:from-blue-700 hover:to-violet-700'
                }`}
              >
                {progress.freeExploreUnlocked ? (
                  <>
                    <Unlock className="h-4 w-4" />
                    <span>Accès libre activé (verrouiller)</span>
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4" />
                    <span>Déverrouiller l'accès libre</span>
                  </>
                )}
              </button>
            </div>
          </section>

          {/* Section 4: Logout / Switch User */}
          <section
            aria-labelledby="settings-account-heading"
            className="space-y-3 border-t border-slate-200 pt-6 dark:border-slate-800"
          >
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h3
                  id="settings-account-heading"
                  className="text-base font-semibold text-slate-900 dark:text-white"
                >
                  Compte utilisateur
                </h3>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  Connecté en tant que <strong>{progress.playerName}</strong> ({progress.country || 'Monde'}).
                  Votre score reste enregistré dans le classement mondial.
                </p>
              </div>

              <button
                type="button"
                onClick={onLogout}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 whitespace-nowrap shrink-0 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950"
              >
                <LogOut className="h-4 w-4" />
                <span>Se déconnecter (changer d'utilisateur)</span>
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
