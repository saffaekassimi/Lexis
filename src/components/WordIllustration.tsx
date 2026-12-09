import { useState } from 'react';
import type { DictionaryWord, VisualTheme } from '../types';

interface WordIllustrationProps {
  word: DictionaryWord;
  className?: string;
}

const THEME_PALETTES: Record<
  VisualTheme,
  { bgLight: string; bgDark: string; accent: string; secondary: string }
> = {
  nature: { bgLight: '#EFF6FF', bgDark: '#101B36', accent: '#2563EB', secondary: '#7C3AED' },
  astronomy: { bgLight: '#EEF2FF', bgDark: '#121836', accent: '#4338CA', secondary: '#8B5CF6' },
  science: { bgLight: '#F0F9FF', bgDark: '#0E1E38', accent: '#1D4ED8', secondary: '#6366F1' },
  architecture: { bgLight: '#F5F3FF', bgDark: '#171530', accent: '#5B21B6', secondary: '#3B82F6' },
  art: { bgLight: '#FAF5FF', bgDark: '#1E1533', accent: '#7E22CE', secondary: '#6366F1' },
  ocean: { bgLight: '#ECFEFF', bgDark: '#0D2238', accent: '#0284C7', secondary: '#4F46E5' },
  music: { bgLight: '#F5F3FF', bgDark: '#1B1633', accent: '#6D28D9', secondary: '#2563EB' },
  literature: { bgLight: '#F1F5FF', bgDark: '#121A33', accent: '#3730A3', secondary: '#2563EB' },
  travel: { bgLight: '#EFF6FF', bgDark: '#0F1C36', accent: '#1D4ED8', secondary: '#7C3AED' },
  light: { bgLight: '#EEF2FF', bgDark: '#171B36', accent: '#4F46E5', secondary: '#A855F7' },
  food: { bgLight: '#F5F3FF', bgDark: '#1E1733', accent: '#6D28D9', secondary: '#3B82F6' },
  emotion: { bgLight: '#EFF6FF', bgDark: '#131B36', accent: '#4338CA', secondary: '#8B5CF6' },
};

const WORD_EXACT_PHOTOS: Record<string, string> = {
  astrolabe: 'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?auto=format&fit=crop&w=800&q=80',
  boussole: 'https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?auto=format&fit=crop&w=800&q=80',
  calligraphie: 'https://images.unsplash.com/photo-1584438784894-089d6a62b8fa?auto=format&fit=crop&w=800&q=80',
  aurore: 'https://images.unsplash.com/photo-1495616811223-4d98c6e9c869?auto=format&fit=crop&w=800&q=80',
  abeille: 'https://images.unsplash.com/photo-1473081556167-2a1729b81c0c?auto=format&fit=crop&w=800&q=80',
  bibliothèque: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=800&q=80',
  livre: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80',
  étoile: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=800&q=80',
  lune: 'https://images.unsplash.com/photo-1532693322450-2cb5c511067d?auto=format&fit=crop&w=800&q=80',
  soleil: 'https://images.unsplash.com/photo-1470240731273-7821a6eeb6bd?auto=format&fit=crop&w=800&q=80',
  mer: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
  montagne: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80',
  arbre: 'https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&w=800&q=80',
  fleur: 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=800&q=80',
  horloge: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=80',
  clé: 'https://images.unsplash.com/photo-1582139329536-e7284fece509?auto=format&fit=crop&w=800&q=80',
  plume: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=800&q=80',
  musique: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&q=80',
  chat: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=800&q=80',
  chien: 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=800&q=80',
  maison: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=80',
  chemin: 'https://images.unsplash.com/photo-1465146344425-f00d5f5c8f07?auto=format&fit=crop&w=800&q=80',
  océan: 'https://images.unsplash.com/photo-1505118380757-91f5f5632de0?auto=format&fit=crop&w=800&q=80',
  désert: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=800&q=80',
  feu: 'https://images.unsplash.com/photo-1508672019048-805c876b67e2?auto=format&fit=crop&w=800&q=80',
  eau: 'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?auto=format&fit=crop&w=800&q=80',
  pain: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80',
  pomme: 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=800&q=80',
  oiseau: 'https://images.unsplash.com/photo-1444464666168-49d633b86797?auto=format&fit=crop&w=800&q=80',
  poisson: 'https://images.unsplash.com/photo-1524704796757-537a77e51c68?auto=format&fit=crop&w=800&q=80',
  jardin: 'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?auto=format&fit=crop&w=800&q=80',
  pont: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80',
  tour: 'https://images.unsplash.com/photo-1533158307587-828f0a76ef46?auto=format&fit=crop&w=800&q=80',
  palais: 'https://images.unsplash.com/photo-1541971875076-8f970d573be6?auto=format&fit=crop&w=800&q=80',
  miroir: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=800&q=80',
  sablier: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=80',
  guitare: 'https://images.unsplash.com/photo-1510915361894-db8b6010cb6c?auto=format&fit=crop&w=800&q=80',
  violon: 'https://images.unsplash.com/photo-1612225330812-01a9c6b355ec?auto=format&fit=crop&w=800&q=80',
  piano: 'https://images.unsplash.com/photo-1520523839892-56580229db99?auto=format&fit=crop&w=800&q=80',
  tableau: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=800&q=80',
  sculpture: 'https://images.unsplash.com/photo-1544967082-d9d25d867ddf?auto=format&fit=crop&w=800&q=80',
  théâtre: 'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=800&q=80',
  couronne: 'https://images.unsplash.com/photo-1533158307587-828f0a76ef46?auto=format&fit=crop&w=800&q=80',
  épée: 'https://images.unsplash.com/photo-1595590424283-b8f17842773f?auto=format&fit=crop&w=800&q=80',
  diamant: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=800&q=80',
  perle: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80',
  or: 'https://images.unsplash.com/photo-1610375461246-83df859d849d?auto=format&fit=crop&w=800&q=80',
  argent: 'https://images.unsplash.com/photo-1563770660941-20978e870e26?auto=format&fit=crop&w=800&q=80',
  marbre: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80',
  soie: 'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=800&q=80',
  coton: 'https://images.unsplash.com/photo-1596704017254-9b121068fb31?auto=format&fit=crop&w=800&q=80',
  cuir: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80',
  papier: 'https://images.unsplash.com/photo-1586075010923-2dd4570fb338?auto=format&fit=crop&w=800&q=80',
  encre: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80',
  pinceau: 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=800&q=80',
  fenêtre: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=800&q=80',
  porte: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80',
  escalier: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80',
  rivière: 'https://images.unsplash.com/photo-1434725039720-aaad6dd32dfe?auto=format&fit=crop&w=800&q=80',
  cascade: 'https://images.unsplash.com/photo-1432821596592-e2c18b78144f?auto=format&fit=crop&w=800&q=80',
  lac: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80',
  plage: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
  sable: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=800&q=80',
  ciel: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=800&q=80',
  nuage: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=800&q=80',
  pluie: 'https://images.unsplash.com/photo-1519692933481-e162a57d6721?auto=format&fit=crop&w=800&q=80',
  neige: 'https://images.unsplash.com/photo-1491002052546-bf38f186af56?auto=format&fit=crop&w=800&q=80',
  glace: 'https://images.unsplash.com/photo-1517824806704-9040b037703b?auto=format&fit=crop&w=800&q=80',
  tempête: 'https://images.unsplash.com/photo-1519692933481-e162a57d6721?auto=format&fit=crop&w=800&q=80',
  éclair: 'https://images.unsplash.com/photo-1513002749550-c59d786b8e6c?auto=format&fit=crop&w=800&q=80',
  flamme: 'https://images.unsplash.com/photo-1508672019048-805c876b67e2?auto=format&fit=crop&w=800&q=80',
  fumée: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=80',
  lumière: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=800&q=80',
};

const MOTIF_UNSPLASH_PHOTOS: Record<string, string> = {
  tree: 'https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&w=800&q=80',
  islands: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
  dictionary: 'https://images.unsplash.com/photo-1457369804613-52c61a468e7d?auto=format&fit=crop&w=800&q=80',
  books: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=800&q=80',
  constellation: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?auto=format&fit=crop&w=800&q=80',
  star: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=800&q=80',
  scale: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=800&q=80',
  fortress: 'https://images.unsplash.com/photo-1533158307587-828f0a76ef46?auto=format&fit=crop&w=800&q=80',
  arch: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80',
  crystal: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=800&q=80',
  music: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&q=80',
  moon: 'https://images.unsplash.com/photo-1532693322450-2cb5c511067d?auto=format&fit=crop&w=800&q=80',
  sun: 'https://images.unsplash.com/photo-1470240731273-7821a6eeb6bd?auto=format&fit=crop&w=800&q=80',
  dawn: 'https://images.unsplash.com/photo-1495616811223-4d98c6e9c869?auto=format&fit=crop&w=800&q=80',
  wave: 'https://images.unsplash.com/photo-1505118380757-91f5f5632de0?auto=format&fit=crop&w=800&q=80',
  ship: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=800&q=80',
  compass: 'https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?auto=format&fit=crop&w=800&q=80',
  astrolabe: 'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?auto=format&fit=crop&w=800&q=80',
  clock: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=80',
  geometry: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=800&q=80',
  prism: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&w=800&q=80',
  flower: 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=800&q=80',
  oasis: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=800&q=80',
  mountain: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80',
  dunes: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=800&q=80',
  lantern: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=800&q=80',
  flame: 'https://images.unsplash.com/photo-1508672019048-805c876b67e2?auto=format&fit=crop&w=800&q=80',
  fireworks: 'https://images.unsplash.com/photo-1531306728370-e2ebd9d7bb99?auto=format&fit=crop&w=800&q=80',
  quill: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=800&q=80',
  dialogue: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=800&q=80',
  spark: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=80',
};

const THEME_UNSPLASH_PHOTOS: Record<VisualTheme, string> = {
  nature: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=800&q=80',
  astronomy: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?auto=format&fit=crop&w=800&q=80',
  science: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=800&q=80',
  architecture: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80',
  art: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=800&q=80',
  ocean: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
  music: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&q=80',
  literature: 'https://images.unsplash.com/photo-1457369804613-52c61a468e7d?auto=format&fit=crop&w=800&q=80',
  travel: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=800&q=80',
  light: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=800&q=80',
  food: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80',
  emotion: 'https://images.unsplash.com/photo-1518495973542-4542c06a5843?auto=format&fit=crop&w=800&q=80',
};

function renderCreativeSvg(word: DictionaryWord, accent: string, secondary: string) {
  const hash = word.word.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const hueShift = hash % 360;

  return (
    <g>
      <defs>
        <radialGradient id={`glow-${word.id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={secondary} stopOpacity="0.45" />
          <stop offset="100%" stopColor={accent} stopOpacity="0.05" />
        </radialGradient>
        <linearGradient id={`grad-${word.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.3" />
          <stop offset="100%" stopColor={secondary} stopOpacity="0.4" />
        </linearGradient>
      </defs>

      {/* Creative Background Orbs & Rings */}
      <circle cx="120" cy="90" r="54" fill={`url(#glow-${word.id})`} />
      <circle cx="120" cy="90" r="40" fill="none" stroke={accent} strokeWidth="1.5" strokeDasharray="6 4" opacity="0.6" />
      <circle cx="120" cy="90" r="26" fill="none" stroke={secondary} strokeWidth="2" opacity="0.7" />

      {/* Dynamic Geometric Creation based on word hash */}
      {hash % 3 === 0 ? (
        <g>
          <polygon
            points="120,44 162,112 78,112"
            fill={`url(#grad-${word.id})`}
            stroke={accent}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="120" cy="90" r="10" fill={secondary} opacity="0.8" />
        </g>
      ) : hash % 3 === 1 ? (
        <g>
          <rect
            x="84"
            y="54"
            width="72"
            height="72"
            rx="16"
            transform="rotate(45 120 90)"
            fill={`url(#grad-${word.id})`}
            stroke={accent}
            strokeWidth="2.5"
          />
          <circle cx="120" cy="90" r="12" fill={secondary} opacity="0.85" />
        </g>
      ) : (
        <g>
          <path
            d="M120 42C144 42 168 66 168 90C168 114 144 138 120 138C96 138 72 114 72 90C72 66 96 42 120 42Z"
            fill={`url(#grad-${word.id})`}
            stroke={accent}
            strokeWidth="2.5"
          />
          <path d="M96 90H144M120 66V114" stroke={secondary} strokeWidth="3" strokeLinecap="round" opacity="0.8" />
        </g>
      )}

      {/* Artistic Accent Sparks */}
      <circle cx="60" cy="50" r="3" fill={accent} opacity="0.8" />
      <circle cx="180" cy="130" r="4" fill={secondary} opacity="0.8" />
      <path d="M172 45L176 53L184 57L176 61L172 69L168 61L160 57L168 53Z" fill={secondary} opacity="0.6" />
    </g>
  );
}

export function WordIllustration({ word, className = '' }: WordIllustrationProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const palette = THEME_PALETTES[word.visualTheme] || THEME_PALETTES.literature;

  const cleanWordKey = word.word
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

  const resolvedImageUrl =
    word.imageUrl ||
    WORD_EXACT_PHOTOS[cleanWordKey] ||
    MOTIF_UNSPLASH_PHOTOS[word.motif] ||
    THEME_UNSPLASH_PHOTOS[word.visualTheme] ||
    null;

  if (resolvedImageUrl && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-slate-100 dark:bg-slate-800 ${className}`}>
        <img
          src={resolvedImageUrl}
          alt={`Illustration photographique exacte du mot ${word.word}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/45 via-transparent to-transparent"
        />
        <span className="arabic-script absolute bottom-2.5 right-3 text-lg font-bold text-white drop-shadow-md" dir="rtl">
          {word.arabic}
        </span>
        <span className="font-mono absolute top-2.5 left-3 rounded bg-black/40 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
          {word.word}
        </span>
      </div>
    );
  }

  // Fallback to our custom AI/artistic generative SVG creation for abstract or unmapped words
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden border-b border-slate-200/80 dark:border-slate-700/70 ${className}`}
      style={{
        background: `radial-gradient(circle at 20% 20%, ${palette.secondary}22, transparent 60%), linear-gradient(135deg, ${palette.bgLight}, #ffffff)`,
      }}
    >
      <div
        aria-hidden="true"
        className="hidden dark:block absolute inset-0"
        style={{
          background: `radial-gradient(circle at 20% 20%, ${palette.secondary}28, transparent 60%), linear-gradient(135deg, ${palette.bgDark}, #0f172a)`,
        }}
      />
      <svg
        viewBox="0 0 240 180"
        className="relative z-10 h-full w-full max-h-44"
        role="img"
        aria-label={`Création artistique personnalisée pour ${word.word}`}
      >
        <defs>
          <pattern id={`grid-${word.id}`} width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke={palette.accent} strokeWidth="0.5" strokeOpacity="0.12" />
          </pattern>
        </defs>
        <rect width="240" height="180" fill={`url(#grid-${word.id})`} />
        {renderCreativeSvg(word, palette.accent, palette.secondary)}
      </svg>
      <span
        className="arabic-script relative z-10 absolute bottom-2.5 right-3 text-base font-semibold text-slate-800 dark:text-slate-100"
        dir="rtl"
      >
        {word.arabic}
      </span>
      <span
        className="font-mono absolute top-2.5 left-3 text-xs font-semibold text-slate-700 dark:text-slate-300 rounded bg-white/60 dark:bg-slate-900/60 px-1.5 py-0.5 backdrop-blur-xs"
      >
        {word.word}
      </span>
    </div>
  );
}
