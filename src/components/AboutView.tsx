import { Award, BookOpen, Heart, MessageSquare, Sparkles, UserCheck, Volume2 } from 'lucide-react';
import { ALL_WORDS } from '../data/dictionary';

export function AboutView() {
  return (
    <div className="space-y-10">
      <header className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="text-xs font-semibold text-violet-700 dark:text-violet-300">
          À propos de la plateforme
        </p>
        <h1 className="font-display mt-1 text-3xl font-semibold text-slate-900 dark:text-white">
          Informations sur Lexis
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Lexis réunit l’étude structurée du dictionnaire français, la traduction arabe exacte
          vocalisée et l’accompagnement par une intelligence artificielle pédagogique qui corrige
          votre français mot par mot avant de vous répondre.
        </p>
      </header>

      {/* Creator / Realisateur Spotlight */}
      <section className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-blue-50/80 to-violet-50/80 p-6 dark:border-indigo-900/70 dark:from-[#111936] dark:to-[#191538] sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shrink-0">
              <UserCheck className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold text-blue-700 dark:text-violet-300">
                Conception & Réalisation
              </p>
              <h2 className="font-display mt-0.5 text-2xl font-semibold text-slate-900 dark:text-white">
                Réalisé par Abderrahmane
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                Lexis a été imaginé et réalisé par <strong>Abderrahmane</strong> pour offrir un
                apprentissage complet, visuel et motivant du vocabulaire français et de sa
                traduction arabe sur les 26 lettres de l’alphabet.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        <article className="rounded-2xl border border-indigo-100 bg-white p-6 dark:border-slate-800 dark:bg-[#11182E]">
          <BookOpen className="h-6 w-6 text-blue-600 dark:text-blue-400" />
          <h2 className="font-display mt-4 text-xl font-semibold text-slate-900 dark:text-white">
            01. 26 Modules de A à Z
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Chaque lettre de l’alphabet forme un module thématique de plus de 30 mots (
            {ALL_WORDS.length} fiches au total) avec mot vedette, classe grammaticale, phonétique
            IPA, définition précise, exemple et traduction arabe vocalisée.
          </p>
        </article>

        <article className="rounded-2xl border border-indigo-100 bg-white p-6 dark:border-slate-800 dark:bg-[#11182E]">
          <Heart className="h-6 w-6 text-rose-500" />
          <h2 className="font-display mt-4 text-xl font-semibold text-slate-900 dark:text-white">
            02. Quiz à 3 cœurs, Étoiles & Feux d’artifice
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Le quiz teste chaque mot du module pour sa traduction en français. Vous disposez de 3
            cœurs de vie : ne dépassez pas 3 fautes pour obtenir votre étoile, débloquer la lettre
            suivante et déclencher un feu d’artifice.
          </p>
        </article>

        <article className="rounded-2xl border border-indigo-100 bg-white p-6 dark:border-slate-800 dark:bg-[#11182E]">
          <MessageSquare className="h-6 w-6 text-violet-600 dark:text-violet-400" />
          <h2 className="font-display mt-4 text-xl font-semibold text-slate-900 dark:text-white">
            03. Tuteur IA mot par mot
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Dans l’onglet Tuteur IA, chaque mot de votre phrase est inspecté individuellement
            (orthographe, grammaire, style et sens arabe) avant que l’assistant ne formule sa
            réponse complète.
          </p>
        </article>

        <article className="rounded-2xl border border-indigo-100 bg-white p-6 dark:border-slate-800 dark:bg-[#11182E]">
          <Award className="h-6 w-6 text-blue-600 dark:text-blue-400" />
          <h2 className="font-display mt-4 text-xl font-semibold text-slate-900 dark:text-white">
            04. Graphiques, Tableaux & Agenda
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            L’onglet Progression réunit des graphiques d’activité sur 7 jours et sur les 26 lettres,
            des tableaux filtrables et un calendrier agenda interactif pour planifier vos séances.
          </p>
        </article>

        <article className="rounded-2xl border border-indigo-100 bg-white p-6 dark:border-slate-800 dark:bg-[#11182E]">
          <Volume2 className="h-6 w-6 text-violet-600 dark:text-violet-400" />
          <h2 className="font-display mt-4 text-xl font-semibold text-slate-900 dark:text-white">
            05. Audio amplifié & Paramètres
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Réglez le volume, l’amplification sonore jusqu’à 300 %, la vitesse de voix, les thèmes
            visuels, l’accès libre A–Z et le changement d’utilisateur directement dans les Paramètres.
          </p>
        </article>

        <article className="rounded-2xl border border-indigo-100 bg-white p-6 dark:border-slate-800 dark:bg-[#11182E]">
          <Sparkles className="h-6 w-6 text-blue-600 dark:text-violet-400" />
          <h2 className="font-display mt-4 text-xl font-semibold text-slate-900 dark:text-white">
            06. Classement mondial & Dictionnaire ouvert
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Recherchez n’importe quel mot français ou arabe à tout moment et comparez vos étoiles et
            vos XP avec les utilisateurs du monde entier dans le classement global.
          </p>
        </article>
      </section>

      <section className="rounded-2xl border border-indigo-100 bg-white p-6 dark:border-slate-800 dark:bg-[#11182E]">
        <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
          Barème des points d’expérience (XP)
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-200 pt-4 dark:border-slate-800 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="font-mono text-lg font-semibold text-blue-700 tabular-nums dark:text-blue-400">
              +15 XP
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300">Par nouveau mot maîtrisé</p>
          </div>
          <div>
            <p className="font-mono text-lg font-semibold text-blue-700 tabular-nums dark:text-blue-400">
              +25 XP
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300">Par bonne réponse au quiz</p>
          </div>
          <div>
            <p className="font-mono text-lg font-semibold text-violet-700 tabular-nums dark:text-violet-300">
              +150 XP + ★
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Bonus de réussite du module (+50 XP si sans faute)
            </p>
          </div>
          <div>
            <p className="font-mono text-lg font-semibold text-blue-700 tabular-nums dark:text-blue-400">
              +20 XP
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Par échange corrigé avec le Tuteur IA
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
