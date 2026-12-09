import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Edit3,
  Send,
  Sparkles,
} from 'lucide-react';
import type { AiTutorResponse, ChatTurn, WordCorrectionToken } from '../types';

interface AiTutorViewProps {
  initialFocusWord?: string | null;
  onAiTurnComplete: () => void;
}

const SAMPLE_PROMPTS = [
  "Je veux aprendre le mot astrolabe et sont histoire en arabe",
  "Explique moi la differance entre aurore et crepuscule sil te plait",
  "Comment on dit bibliotheque en arabe et comment je peut lutiliser dans une frase",
];

function getTokenStatusMeta(status: WordCorrectionToken['status']) {
  switch (status) {
    case 'correct':
      return {
        label: 'Correct',
        className:
          'border-emerald-200 bg-emerald-50/70 text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-200',
        badgeText: 'text-emerald-700 dark:text-emerald-300',
      };
    case 'spelling':
      return {
        label: 'Orthographe',
        className:
          'border-amber-300 bg-amber-50/80 text-amber-950 dark:border-amber-700/70 dark:bg-amber-950/40 dark:text-amber-200',
        badgeText: 'text-amber-800 dark:text-amber-300',
      };
    case 'grammar':
      return {
        label: 'Grammaire',
        className:
          'border-rose-300 bg-rose-50/80 text-rose-950 dark:border-rose-700/70 dark:bg-rose-950/40 dark:text-rose-200',
        badgeText: 'text-rose-700 dark:text-rose-300',
      };
    case 'style':
      return {
        label: 'Style',
        className:
          'border-sky-300 bg-sky-50/80 text-sky-950 dark:border-sky-700/70 dark:bg-sky-950/40 dark:text-sky-200',
        badgeText: 'text-sky-700 dark:text-sky-300',
      };
  }
}

export function AiTutorView({ initialFocusWord, onAiTurnComplete }: AiTutorViewProps) {
  const [prompt, setPrompt] = useState(
    initialFocusWord
      ? `Peut tu m'expliquer le mot ${initialFocusWord} et sa traduction en arabe ?`
      : '',
  );
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendPrompt = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || loading) return;

    setLoading(true);
    setError(null);

    try {
      const history = turns.flatMap((t) => [
        { role: 'user', text: t.userPrompt },
        { role: 'assistant', text: t.result.aiResponse },
      ]);

      const response = await fetch('/api/ai-tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: clean,
          history,
          focusWord: initialFocusWord || undefined,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Impossible d'obtenir une réponse du tuteur IA.");
      }

      const result = data as AiTutorResponse;
      const newTurn: ChatTurn = {
        id: `turn_${Date.now()}`,
        userPrompt: clean,
        result,
        createdAt: new Date().toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        xpAwarded: 20,
      };

      setTurns((prev) => [newTurn, ...prev]);
      setPrompt('');
      onAiTurnComplete();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Une erreur est survenue lors de la communication avec l’IA.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendPrompt(prompt);
  };

  return (
    <div className="space-y-8">
      <header className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="text-xs font-semibold text-violet-700 dark:text-violet-300">
          Atelier linguistique interactif · +20 XP par échange
        </p>
        <h1 className="font-display mt-1 text-3xl font-semibold text-slate-900 dark:text-white">
          Tuteur IA avec correction mot par mot
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Écrivez librement en français : avant de vous répondre, l’intelligence artificielle analyse
          chaque mot de votre message, corrige l’orthographe et la grammaire, affiche la traduction
          arabe de chaque terme, puis répond à votre question.
        </p>
      </header>

      {/* Prompt Composer */}
      <section className="rounded-2xl border border-indigo-100 bg-white p-6 dark:border-slate-800 dark:bg-[#11182E]">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="ai-tutor-textarea"
              className="mb-2 block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Votre message en français
            </label>
            <textarea
              id="ai-tutor-textarea"
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Écrivez une question ou une phrase d'entraînement (même avec des fautes)..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-violet-400"
            />
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-500 dark:text-slate-400">Exemples à tester :</span>
              {SAMPLE_PROMPTS.map((sample, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setPrompt(sample)}
                  className="rounded-lg border border-indigo-100 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-indigo-50 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Exemple {idx + 1}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={loading || !prompt.trim()}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:from-blue-700 hover:to-violet-700 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Send className="h-4 w-4" />
              <span>{loading ? 'Analyse mot par mot...' : 'Corriger et répondre'}</span>
            </button>
          </div>
        </form>

        {error && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </section>

      {/* Conversation History with Word-by-Word Inspection */}
      {turns.length === 0 && !loading ? (
        <div className="rounded-2xl border border-dashed border-indigo-200 p-10 text-center dark:border-slate-700">
          <Sparkles className="mx-auto h-7 w-7 text-violet-600 dark:text-violet-400" />
          <h2 className="font-display mt-3 text-xl font-semibold text-slate-900 dark:text-white">
            Prêt pour votre première correction mot par mot
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-300">
            Essayez un des exemples ci-dessus ou rédigez votre propre phrase pour voir l’analyse
            détaillée de chaque mot avant la réponse complète du tuteur.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {turns.map((turn) => (
            <article
              key={turn.id}
              className="overflow-hidden rounded-2xl border border-indigo-100 bg-white dark:border-slate-800 dark:bg-[#11182E]"
            >
              {/* User Original Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-6 py-4 dark:border-slate-800 dark:bg-slate-900/60">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Votre message initial · {turn.createdAt}
                    {turn.result.engine === 'open-linguistic'
                      ? ' · Moteur linguistique ouvert (LanguageTool + Wiktionnaire)'
                      : ''}
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-slate-900 dark:text-white">
                    « {turn.userPrompt} »
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums dark:text-violet-300">
                  +{turn.xpAwarded} XP
                </span>
              </div>

              {/* Phase 1: Word-by-Word Correction */}
              <div className="border-b border-slate-200 p-6 dark:border-slate-800">
                <div className="mb-4 flex items-center gap-2">
                  <Edit3 className="h-4 w-4 text-blue-600 dark:text-violet-300" />
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Étape 1 · Analyse et correction mot par mot
                  </h2>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {turn.result.wordByWordAnalysis.map((tok, i) => {
                    const meta = getTokenStatusMeta(tok.status);
                    const changed = tok.original !== tok.corrected;
                    return (
                      <div
                        key={i}
                        className={`flex flex-col justify-between rounded-xl border p-3.5 ${meta.className}`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className={`text-[11px] font-semibold ${meta.badgeText}`}>
                              {meta.label}
                            </span>
                            <span
                              className="arabic-script text-sm font-semibold text-slate-800 dark:text-slate-100"
                              dir="rtl"
                            >
                              {tok.arabicMeaning}
                            </span>
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-sm font-semibold">
                            {changed ? (
                              <>
                                <span className="line-through opacity-65">{tok.original}</span>
                                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                                <span>{tok.corrected}</span>
                              </>
                            ) : (
                              <span className="inline-flex items-center gap-1">
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                                <span>{tok.original}</span>
                              </span>
                            )}
                          </div>
                        </div>

                        <p className="mt-2 text-xs leading-relaxed opacity-90">
                          {tok.explanation}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-5 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Phrase corrigée
                  </p>
                  <p className="mt-1 text-base font-semibold text-slate-900 dark:text-white">
                    « {turn.result.correctedPrompt} »
                  </p>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                    {turn.result.overallFeedback}
                  </p>
                </div>
              </div>

              {/* Phase 2: AI Response */}
              <div className="p-6">
                <h3 className="text-sm font-semibold text-blue-700 dark:text-violet-300">
                  Étape 2 · Réponse du Tuteur IA
                </h3>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                  {turn.result.aiResponse}
                </p>

                {turn.result.suggestedVocab && turn.result.suggestedVocab.length > 0 && (
                  <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                    <p className="mb-3 text-xs font-medium text-slate-500 dark:text-slate-400">
                      Vocabulaire associé à retenir
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {turn.result.suggestedVocab.map((v, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-indigo-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/60"
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-display font-semibold text-slate-900 dark:text-white">
                              {v.word}
                            </span>
                            <span
                              className="arabic-script text-base font-bold text-indigo-700 dark:text-violet-300"
                              dir="rtl"
                            >
                              {v.arabic}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                            {v.definition}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
