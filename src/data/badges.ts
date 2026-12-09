import type { SpecialBadge, UserProgress } from '../types';

export interface ScholarLevel {
  title: string;
  minXp: number;
  nextMinXp: number | null;
}

export const SCHOLAR_LEVELS: ScholarLevel[] = [
  { title: 'Apprenti Lexicographe', minXp: 0, nextMinXp: 300 },
  { title: 'Lecteur Curieux', minXp: 300, nextMinXp: 800 },
  { title: 'Explorateur Bilingue', minXp: 800, nextMinXp: 1500 },
  { title: "Érudit de l'Alphabet", minXp: 1500, nextMinXp: 2800 },
  { title: 'Maître des Lettres', minXp: 2800, nextMinXp: 4500 },
  { title: 'Grand Académicien', minXp: 4500, nextMinXp: null },
];

export function getScholarLevel(xp: number): ScholarLevel {
  let current = SCHOLAR_LEVELS[0];
  for (const level of SCHOLAR_LEVELS) {
    if (xp >= level.minXp) {
      current = level;
    }
  }
  return current;
}

export function countCompletedModules(progress: UserProgress): number {
  return Object.values(progress.moduleProgress).filter((m) => m.completed).length;
}

export function countStars(progress: UserProgress): number {
  return Object.values(progress.moduleProgress).filter((m) => m.starEarned).length;
}

export const SPECIAL_BADGES: SpecialBadge[] = [
  {
    id: 'premier-pas',
    title: 'Première Étoile',
    description: 'Terminer votre premier module alphabétique et obtenir une étoile.',
    category: 'modules',
    xpRequirementHint: '1 module terminé',
    checkUnlocked: (p) => countCompletedModules(p) >= 1,
    getProgressPercent: (p) => Math.min(100, countCompletedModules(p) * 100),
  },
  {
    id: 'sprint-alphabet',
    title: 'Élan Alphabétique',
    description: 'Valider 5 modules complets avec succès.',
    category: 'modules',
    xpRequirementHint: '5 modules terminés',
    checkUnlocked: (p) => countCompletedModules(p) >= 5,
    getProgressPercent: (p) => Math.min(100, Math.round((countCompletedModules(p) / 5) * 100)),
  },
  {
    id: 'mi-parcours',
    title: 'Cap des 13 Lettres',
    description: "Atteindre la moitié de l'alphabet en terminant 13 modules.",
    category: 'modules',
    xpRequirementHint: '13 modules terminés',
    checkUnlocked: (p) => countCompletedModules(p) >= 13,
    getProgressPercent: (p) => Math.min(100, Math.round((countCompletedModules(p) / 13) * 100)),
  },
  {
    id: 'maitre-az',
    title: 'Maître de A à Z',
    description: 'Achever les 26 modules du dictionnaire et réunir les 26 étoiles.',
    category: 'modules',
    xpRequirementHint: '26 étoiles',
    checkUnlocked: (p) => countStars(p) >= 26,
    getProgressPercent: (p) => Math.min(100, Math.round((countStars(p) / 26) * 100)),
  },
  {
    id: 'sans-faute',
    title: 'Précision Absolue',
    description: 'Réussir un quiz de module avec un score parfait de 100 %.',
    category: 'excellence',
    xpRequirementHint: '1 quiz parfait',
    checkUnlocked: (p) => p.perfectQuizCount >= 1,
    getProgressPercent: (p) => Math.min(100, p.perfectQuizCount * 100),
  },
  {
    id: 'collectionneur-50',
    title: 'Bibliothèque Vivante',
    description: 'Maîtriser 50 mots du dictionnaire avec leur définition et traduction arabe.',
    category: 'vocabulaire',
    xpRequirementHint: '50 mots appris',
    checkUnlocked: (p) => p.learnedWordIds.length >= 50,
    getProgressPercent: (p) => Math.min(100, Math.round((p.learnedWordIds.length / 50) * 100)),
  },
  {
    id: 'erudit-100',
    title: "Mémoire d'Alexandrie",
    description: 'Maîtriser 100 mots du dictionnaire français-arabe.',
    category: 'vocabulaire',
    xpRequirementHint: '100 mots appris',
    checkUnlocked: (p) => p.learnedWordIds.length >= 100,
    getProgressPercent: (p) => Math.min(100, Math.round((p.learnedWordIds.length / 100) * 100)),
  },
  {
    id: 'dialogue-ia',
    title: 'Orateur Corrigé',
    description: 'Réaliser 3 séances de correction mot par mot avec le Tuteur IA.',
    category: 'ia',
    xpRequirementHint: '3 échanges IA',
    checkUnlocked: (p) => p.aiSessionsCount >= 3,
    getProgressPercent: (p) => Math.min(100, Math.round((p.aiSessionsCount / 3) * 100)),
  },
  {
    id: 'xp-1000',
    title: 'Flamme du Savoir',
    description: 'Cumuler au moins 1 000 points d’expérience (XP).',
    category: 'excellence',
    xpRequirementHint: '1 000 XP',
    checkUnlocked: (p) => p.xp >= 1000,
    getProgressPercent: (p) => Math.min(100, Math.round((p.xp / 1000) * 100)),
  },
  {
    id: 'xp-3500',
    title: 'Sommet Lexicographique',
    description: 'Cumuler 3 500 XP à travers les modules, quiz et exercices IA.',
    category: 'excellence',
    xpRequirementHint: '3 500 XP',
    checkUnlocked: (p) => p.xp >= 3500,
    getProgressPercent: (p) => Math.min(100, Math.round((p.xp / 3500) * 100)),
  },
];
