import { useState, useEffect } from 'react';
import {
  Sparkles,
  Trophy,
  Volume2,
  X,
  Shuffle,
  Smile,
  Zap,
  Music,
  CheckCircle2,
  RotateCw,
  Keyboard,
} from 'lucide-react';
import { ALL_WORDS } from '../data/dictionary';
import type { AudioSettings, DictionaryWord, UserProgress } from '../types';
import { speakText } from '../utils/speech';
import {
  playClickPop,
  playMagicChimes,
  playRocketWhoosh,
  playVictoryFanfare,
  playWaterDrop,
  playXylophoneNote,
} from '../utils/funAudio';
import { WordIllustration } from './WordIllustration';

interface FunZoneModalProps {
  open: boolean;
  onClose: () => void;
  progress: UserProgress;
  onAwardXp: (amount: number, reason: string) => void;
  onTriggerFireworks: () => void;
  audioSettings: AudioSettings;
  onChangeAudioSettings: (settings: AudioSettings) => void;
  sparklesEnabled: boolean;
  onToggleSparkles: () => void;
}

export function FunZoneModal({
  open,
  onClose,
  progress,
  onAwardXp,
  onTriggerFireworks,
  audioSettings,
  onChangeAudioSettings,
  sparklesEnabled,
  onToggleSparkles,
}: FunZoneModalProps) {
  const [activeTab, setActiveTab] = useState<'wheel' | 'riddle' | 'xylophone' | 'party'>('wheel');

  // Wheel state
  const [spinning, setSpinning] = useState(false);
  const [surpriseWord, setSurpriseWord] = useState<DictionaryWord | null>(() => {
    return ALL_WORDS[Math.floor(Math.random() * ALL_WORDS.length)] || null;
  });

  // Riddle mini-game state
  const [riddleQuestion, setRiddleQuestion] = useState<{
    correctWord: DictionaryWord;
    options: DictionaryWord[];
    answered: boolean;
    selectedId: string | null;
  } | null>(() => generateNewRiddle());
  const [riddleScore, setRiddleScore] = useState(0);

  function generateNewRiddle() {
    if (ALL_WORDS.length < 3) return null;
    const shuffled = [...ALL_WORDS].sort(() => 0.5 - Math.random());
    const correct = shuffled[0];
    const options = [correct, shuffled[1], shuffled[2]].sort(() => 0.5 - Math.random());
    return {
      correctWord: correct,
      options,
      answered: false,
      selectedId: null,
    };
  }

  const [pressedNoteIndex, setPressedNoteIndex] = useState<number | null>(null);

  const xylophoneNotes = [
    { label: 'DO', keyAZERTY: 'A', keyQWERTY: 'Q', keyNum: '1', bg: 'bg-gradient-to-t from-rose-600 to-rose-500', border: 'border-rose-400' },
    { label: 'RÉ', keyAZERTY: 'Z', keyQWERTY: 'W', keyNum: '2', bg: 'bg-gradient-to-t from-orange-600 to-orange-500', border: 'border-orange-400' },
    { label: 'MI', keyAZERTY: 'E', keyQWERTY: 'E', keyNum: '3', bg: 'bg-gradient-to-t from-amber-600 to-amber-500', border: 'border-amber-400' },
    { label: 'FA', keyAZERTY: 'R', keyQWERTY: 'R', keyNum: '4', bg: 'bg-gradient-to-t from-emerald-600 to-emerald-500', border: 'border-emerald-400' },
    { label: 'SOL', keyAZERTY: 'T', keyQWERTY: 'T', keyNum: '5', bg: 'bg-gradient-to-t from-teal-600 to-teal-500', border: 'border-teal-400' },
    { label: 'LA', keyAZERTY: 'Y', keyQWERTY: 'Y', keyNum: '6', bg: 'bg-gradient-to-t from-sky-600 to-sky-500', border: 'border-sky-400' },
    { label: 'SI', keyAZERTY: 'U', keyQWERTY: 'U', keyNum: '7', bg: 'bg-gradient-to-t from-indigo-600 to-indigo-500', border: 'border-indigo-400' },
    { label: 'DO²', keyAZERTY: 'I', keyQWERTY: 'I', keyNum: '8', bg: 'bg-gradient-to-t from-purple-600 to-purple-500', border: 'border-purple-400' },
  ];

  const triggerNote = (index: number) => {
    if (index < 0 || index >= xylophoneNotes.length) return;
    playXylophoneNote(index);
    setPressedNoteIndex(index);
    setTimeout(() => {
      setPressedNoteIndex((prev) => (prev === index ? null : prev));
    }, 220);
  };

  useEffect(() => {
    if (!open || activeTab !== 'xylophone') return;

    const keyMap: Record<string, number> = {
      a: 0, q: 0, '1': 0,
      z: 1, w: 1, '2': 1,
      e: 2, '3': 2,
      r: 3, '4': 3,
      t: 4, '5': 4,
      y: 5, '6': 5,
      u: 6, '7': 6,
      i: 7, '8': 7,
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      const k = e.key.toLowerCase();
      if (k in keyMap) {
        e.preventDefault();
        triggerNote(keyMap[k]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, activeTab]);

  const handleSpinWord = () => {
    if (spinning) return;
    setSpinning(true);
    playRocketWhoosh();

    let counter = 0;
    const interval = setInterval(() => {
      const randomIdx = Math.floor(Math.random() * ALL_WORDS.length);
      setSurpriseWord(ALL_WORDS[randomIdx] || null);
      counter++;
      if (counter > 14) {
        clearInterval(interval);
        setSpinning(false);
        playMagicChimes();
        onAwardXp(10, 'Mot surprise découvert');
      }
    }, 90);
  };

  const handleSelectRiddleOption = (word: DictionaryWord) => {
    if (!riddleQuestion || riddleQuestion.answered) return;
    playClickPop();
    const isCorrect = word.id === riddleQuestion.correctWord.id;
    setRiddleQuestion({
      ...riddleQuestion,
      answered: true,
      selectedId: word.id,
    });

    if (isCorrect) {
      playVictoryFanfare();
      onTriggerFireworks();
      setRiddleScore((prev) => prev + 1);
      onAwardXp(20, 'Bonne réponse au défi des mots');
    }
  };

  const handleNextRiddle = () => {
    playClickPop();
    setRiddleQuestion(generateNewRiddle());
  };

  // Safe early exit AFTER all hooks are defined
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fun-modal-title"
    >
      <div className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border-2 lexis-accent-border bg-white p-6 shadow-2xl dark:bg-slate-900 sm:p-8">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl lexis-gradient text-white shadow-md animate-bounce-fun">
              <Sparkles className="h-6 w-6" />
            </div>
            <div>
              <h2
                id="fun-modal-title"
                className="font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl"
              >
                La Boîte à Malices ! 🎮
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Mini-jeux, sons rigolos, mot surprise et feux d'artifice interactifs
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playClickPop();
              onClose();
            }}
            aria-label="Fermer"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Selector */}
        <div className="mb-6 flex flex-wrap gap-2">
          {[
            { id: 'wheel', label: '🎲 Mot Surprise', icon: Shuffle },
            { id: 'riddle', label: '🧩 Devinette Magique', icon: Trophy },
            { id: 'xylophone', label: '🎹 Mini-Xylophone', icon: Music },
            { id: 'party', label: '🎉 Fête & Feux d’artifice', icon: Zap },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  playClickPop();
                  setActiveTab(tab.id as typeof activeTab);
                }}
                className={`flex min-h-10 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
                  active
                    ? 'lexis-gradient text-white shadow-sm scale-105'
                    : 'lexis-subtle-bg text-slate-700 hover:opacity-85 dark:text-slate-200'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: WHEEL / SURPRISE WORD */}
        {activeTab === 'wheel' && (
          <div className="space-y-6 text-center">
            <div className="rounded-2xl border border-indigo-100 bg-slate-50/70 p-6 dark:border-slate-800 dark:bg-slate-900/60">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Tirage au sort magique
              </p>
              <h3 className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">
                Découvre un mot magique du dictionnaire !
              </h3>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                Fais tourner la roue pour recevoir un mot surprise avec sa prononciation et +10 XP !
              </p>

              {surpriseWord && (
                <div className={`mt-5 transition-transform duration-300 ${spinning ? 'scale-95 opacity-50 blur-xs' : 'scale-100 opacity-100'}`}>
                  <div className="mx-auto max-w-sm overflow-hidden rounded-2xl border lexis-accent-border bg-white p-5 shadow-lg dark:bg-slate-800">
                    <WordIllustration word={surpriseWord} className="mx-auto mb-4 aspect-16/9 w-full rounded-xl" />
                    <div className="flex items-center justify-center gap-2">
                      <h4 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                        {surpriseWord.word}
                      </h4>
                      <span className="rounded-md bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-800 dark:bg-violet-950 dark:text-violet-300">
                        Module {surpriseWord.letter}
                      </span>
                    </div>
                    <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                      {surpriseWord.partOfSpeech} · {surpriseWord.phonetic}
                    </p>
                    <p className="mt-2 text-sm text-slate-700 dark:text-slate-200">
                      {surpriseWord.definition}
                    </p>
                    <p className="arabic-script mt-2 text-2xl font-bold lexis-accent-text" dir="rtl">
                      {surpriseWord.arabic}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {surpriseWord.arabicTransliteration}
                    </p>

                    <div className="mt-4 flex justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          playClickPop();
                          void speakText(surpriseWord.word, 'fr-FR');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        <Volume2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                        <span>Écouter en français</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playClickPop();
                          void speakText(surpriseWord.arabic, 'ar-SA', surpriseWord.arabicTransliteration);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        <Volume2 className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                        <span>Écouter en arabe</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-6">
                <button
                  type="button"
                  disabled={spinning}
                  onClick={handleSpinWord}
                  className="lexis-gradient inline-flex min-h-12 items-center gap-2 rounded-2xl px-8 py-3 text-sm font-bold text-white shadow-lg transition-transform hover:scale-105 active:scale-95 disabled:opacity-50"
                >
                  <RotateCw className={`h-5 w-5 ${spinning ? 'animate-spin' : ''}`} />
                  <span>{spinning ? 'La roue tourne...' : '🎲 Lancer la roue magique !'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: RIDDLE MINI-GAME */}
        {activeTab === 'riddle' && riddleQuestion && (
          <div className="space-y-6">
            <div className="flex items-center justify-between rounded-xl border border-indigo-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Score de la session</p>
                <p className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  ⭐ {riddleScore} bonne{riddleScore > 1 ? 's' : ''} réponse{riddleScore > 1 ? 's' : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={handleNextRiddle}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
              >
                <RotateCw className="h-3.5 w-3.5" />
                <span>Autre devinette</span>
              </button>
            </div>

            <div className="rounded-2xl border lexis-accent-border bg-white p-6 shadow-sm dark:bg-slate-800">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Quelle est la bonne carte ?
              </p>
              <h3 className="mt-2 text-base font-semibold leading-relaxed text-slate-800 dark:text-slate-100">
                « {riddleQuestion.correctWord.definition} »
              </h3>
              <p className="arabic-script mt-2 text-2xl font-bold text-amber-600 dark:text-amber-400" dir="rtl">
                {riddleQuestion.correctWord.arabic}
              </p>

              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {riddleQuestion.options.map((opt) => {
                  const isCorrect = opt.id === riddleQuestion.correctWord.id;
                  const isSelected = opt.id === riddleQuestion.selectedId;

                  let cardStyle =
                    'border-slate-200 bg-slate-50 hover:border-blue-400 hover:bg-blue-50/50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800';

                  if (riddleQuestion.answered) {
                    if (isCorrect) {
                      cardStyle =
                        'border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500/30 dark:bg-emerald-950/60 dark:text-emerald-100';
                    } else if (isSelected) {
                      cardStyle =
                        'border-rose-400 bg-rose-50 text-rose-900 dark:bg-rose-950/60 dark:text-rose-100';
                    } else {
                      cardStyle = 'opacity-40 border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900';
                    }
                  }

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={riddleQuestion.answered}
                      onClick={() => handleSelectRiddleOption(opt)}
                      className={`flex flex-col items-center justify-center rounded-2xl border p-4 text-center transition-all ${cardStyle}`}
                    >
                      <span className="font-display text-xl font-bold">{opt.word}</span>
                      <span className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                        {opt.partOfSpeech}
                      </span>
                      {riddleQuestion.answered && isCorrect && (
                        <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="h-4 w-4" /> Bravo ! (+20 XP)
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {riddleQuestion.answered && (
                <div className="mt-6 text-center">
                  <button
                    type="button"
                    onClick={handleNextRiddle}
                    className="lexis-gradient inline-flex min-h-11 items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-bold text-white shadow-md hover:scale-105"
                  >
                    <span>Continuer le jeu ➡️</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: XYLOPHONE */}
        {activeTab === 'xylophone' && (
          <div className="space-y-6 text-center">
            <div className="rounded-2xl border border-indigo-100 bg-slate-50/70 p-6 dark:border-slate-800 dark:bg-slate-900/60">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Musique & Éveil Sonore
              </p>
              <h3 className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">
                Le Mini-Xylophone Joyeux 🎶
              </h3>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                Joue directement avec le clavier de ton ordinateur ou en cliquant sur les touches !
              </p>

              {/* Keyboard Banner */}
              <div className="mx-auto mt-4 max-w-lg rounded-xl border border-indigo-200/80 bg-white/90 p-3 shadow-xs dark:border-indigo-900/50 dark:bg-slate-800/90">
                <div className="flex items-center justify-center gap-2 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                  <Keyboard className="h-4 w-4 animate-pulse" />
                  <span>Contrôle au clavier activé (AZERTY & QWERTY) :</span>
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5 text-[11px]">
                  {xylophoneNotes.map((note) => (
                    <span
                      key={note.label}
                      className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700 dark:bg-slate-700 dark:text-slate-200"
                    >
                      <kbd className="rounded bg-white px-1.5 py-0.5 font-mono font-bold text-slate-900 shadow-xs ring-1 ring-slate-300 dark:bg-slate-900 dark:text-white dark:ring-slate-600">
                        {note.keyAZERTY}
                      </kbd>
                      <span className="font-semibold text-slate-500 dark:text-slate-400">=</span>
                      <strong className="text-slate-900 dark:text-white">{note.label}</strong>
                    </span>
                  ))}
                </div>
              </div>

              {/* Xylophone Bars */}
              <div className="mt-6 flex flex-wrap items-end justify-center gap-2 sm:gap-3 py-2">
                {xylophoneNotes.map((note, index) => {
                  const heights = ['h-36', 'h-40', 'h-44', 'h-48', 'h-52', 'h-56', 'h-60', 'h-64'];
                  const isPressed = pressedNoteIndex === index;
                  return (
                    <button
                      key={note.label}
                      type="button"
                      onClick={() => triggerNote(index)}
                      className={`group relative w-12 sm:w-14 rounded-2xl ${heights[index]} ${note.bg} flex flex-col justify-between p-2 font-bold text-white shadow-lg transition-all duration-150 border-t-2 ${note.border} ${
                        isPressed
                          ? 'scale-110 -translate-y-3 brightness-125 ring-4 ring-white shadow-2xl'
                          : 'hover:scale-105 active:scale-95'
                      }`}
                      aria-label={`${note.label} (Touche ${note.keyAZERTY})`}
                    >
                      {/* Key badge at the top */}
                      <div className="flex flex-col items-center">
                        <span
                          className={`inline-flex items-center justify-center rounded-lg px-2 py-0.5 font-mono text-xs font-black shadow-inner transition-colors ${
                            isPressed ? 'bg-white text-slate-900 ring-2 ring-white' : 'bg-black/25 text-white'
                          }`}
                        >
                          {note.keyAZERTY}
                        </span>
                        <span className="text-[9px] opacity-70 font-mono">#{note.keyNum}</span>
                      </div>

                      {/* Note label at the bottom */}
                      <div className="pb-1 text-center">
                        <span className="block font-display text-base font-extrabold tracking-wide drop-shadow-xs">
                          {note.label}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Easy Melody Guides */}
              <div className="mt-6 rounded-xl border border-slate-200 bg-white/70 p-3 text-left dark:border-slate-800 dark:bg-slate-800/60">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  🎶 Essaye de jouer ces mélodies avec tes touches de clavier :
                </p>
                <div className="mt-2 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                  <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-900/60">
                    <span className="font-bold text-slate-900 dark:text-white">Frère Jacques : </span>
                    <span className="font-mono text-indigo-600 dark:text-indigo-400 font-bold">
                      A Z E A · A Z E A · E R T · E R T
                    </span>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-900/60">
                    <span className="font-bold text-slate-900 dark:text-white">Au clair de la lune : </span>
                    <span className="font-mono text-indigo-600 dark:text-indigo-400 font-bold">
                      A A A Z · E Z · A E Z Z A
                    </span>
                  </div>
                </div>
              </div>

              {/* Sound Effect Triggers */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={playVictoryFanfare}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  🎺 Fanfare
                </button>
                <button
                  type="button"
                  onClick={playMagicChimes}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  ✨ Carillon féerique
                </button>
                <button
                  type="button"
                  onClick={playWaterDrop}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  💧 Goutte magique
                </button>
                <button
                  type="button"
                  onClick={playRocketWhoosh}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  🚀 Fusée
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: PARTY & SPECIAL EFFECTS */}
        {activeTab === 'party' && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-indigo-100 bg-slate-50/70 p-6 dark:border-slate-800 dark:bg-slate-900/60 text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Fête & Feux d'artifice
              </p>
              <h3 className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">
                Fais la fête sur Lexis ! 🎉
              </h3>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                Déclenche une pluie d'étoiles et de feux d'artifice à tout moment !
              </p>

              <div className="mt-6 flex flex-col items-center justify-center gap-4 sm:flex-row">
                <button
                  type="button"
                  onClick={() => {
                    playVictoryFanfare();
                    onTriggerFireworks();
                  }}
                  className="lexis-gradient flex min-h-12 items-center gap-2 rounded-2xl px-6 py-3 text-sm font-bold text-white shadow-lg transition-transform hover:scale-105 active:scale-95"
                >
                  <Sparkles className="h-5 w-5" />
                  <span>Lancer les feux d'artifice ! 🎆</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playClickPop();
                    onToggleSparkles();
                  }}
                  className={`flex min-h-12 items-center gap-2 rounded-2xl border-2 px-6 py-3 text-sm font-bold transition-all ${
                    sparklesEnabled
                      ? 'border-amber-400 bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 ring-2 ring-amber-400/30'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  <Sparkles className={`h-5 w-5 ${sparklesEnabled ? 'text-amber-500 animate-spin' : ''}`} />
                  <span>
                    {sparklesEnabled ? '✨ Poussière d’étoiles : ACTIVÉE' : '✨ Activer les étoiles magiques'}
                  </span>
                </button>
              </div>

              {/* Voice Speed Modifier */}
              <div className="mt-8 border-t border-slate-200 pt-6 dark:border-slate-800 text-left">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  🐢🐇🚀 Déformateur de vitesse vocale :
                </h4>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Choisis la vitesse de voix pour entendre les mots parler de façon rigolote !
                </p>

                <div className="mt-3 grid grid-cols-3 gap-3">
                  {[
                    { rate: 0.75, label: '🐢 Tortue lente', desc: 'Prend son temps' },
                    { rate: 0.95, label: '🐰 Lapin normal', desc: 'Vitesse idéale' },
                    { rate: 1.3, label: '🚀 Fusée rapide', desc: 'Super rapide !' },
                  ].map((speed) => {
                    const active = Math.abs(audioSettings.rate - speed.rate) < 0.08;
                    return (
                      <button
                        key={speed.rate}
                        type="button"
                        onClick={() => {
                          playClickPop();
                          onChangeAudioSettings({
                            ...audioSettings,
                            rate: speed.rate,
                            muted: false,
                          });
                          void speakText(speed.label, 'fr-FR', undefined, {
                            ...audioSettings,
                            rate: speed.rate,
                            muted: false,
                          });
                        }}
                        className={`rounded-xl border p-3 text-left transition-all ${
                          active
                            ? 'border-blue-500 bg-blue-50/80 text-blue-900 ring-2 ring-blue-500/30 dark:border-violet-400 dark:bg-violet-950/60 dark:text-violet-200'
                            : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <p className="text-xs font-bold text-slate-900 dark:text-white">{speed.label}</p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">{speed.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
