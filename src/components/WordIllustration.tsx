import { useEffect, useState } from 'react';
import type { DictionaryWord, VisualTheme } from '../types';
import {
  buildContextPhotoUrl,
  getCachedWikiWordImages,
  hasObjectRemap,
  isInherentlyHumanWord,
  loadWikiWordImages,
  normalizeWordKey,
} from '../utils/wordImage';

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

function renderCreativeSvg(word: DictionaryWord, accent: string, secondary: string) {
  const hash = word.word.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);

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

      <circle cx="120" cy="90" r="54" fill={`url(#glow-${word.id})`} />
      <circle cx="120" cy="90" r="40" fill="none" stroke={accent} strokeWidth="1.5" strokeDasharray="6 4" opacity="0.6" />
      <circle cx="120" cy="90" r="26" fill="none" stroke={secondary} strokeWidth="2" opacity="0.7" />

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

      <circle cx="60" cy="50" r="3" fill={accent} opacity="0.8" />
      <circle cx="180" cy="130" r="4" fill={secondary} opacity="0.8" />
      <path d="M172 45L176 53L184 57L176 61L172 69L168 61L160 57L168 53Z" fill={secondary} opacity="0.6" />
    </g>
  );
}

export function WordIllustration({ word, className = '' }: WordIllustrationProps) {
  const [wikiMap, setWikiMap] = useState<Record<string, string> | null>(() =>
    getCachedWikiWordImages(),
  );
  const [stage, setStage] = useState<'primary' | 'fallback-photo' | 'svg'>('primary');
  const palette = THEME_PALETTES[word.visualTheme] || THEME_PALETTES.literature;

  useEffect(() => {
    if (wikiMap !== null) return;
    let active = true;
    void loadWikiWordImages().then((loaded) => {
      if (active) setWikiMap(loaded);
    });
    return () => {
      active = false;
    };
  }, [wikiMap]);

  const cleanWordKey = normalizeWordKey(word.word);
  const objectRemapped = hasObjectRemap(word.word);
  const blockHumanPhoto = !objectRemapped && isInherentlyHumanWord(word.word, word.definition);
  const contextPhotoUrl = buildContextPhotoUrl(word.word, word.definition);

  // If word is inherently human with no object-only remap, strictly use the human-free geometric SVG.
  // If word has an object-only remap (e.g. agriculteur -> tractor/wheat field), prefer contextPhotoUrl over raw wiki.
  const primaryImageUrl = blockHumanPhoto
    ? null
    : objectRemapped
    ? word.imageUrl || contextPhotoUrl
    : word.imageUrl
    ? word.imageUrl
    : wikiMap
    ? wikiMap[cleanWordKey] || contextPhotoUrl
    : null;

  const activeImageUrl = blockHumanPhoto
    ? null
    : stage === 'primary'
    ? primaryImageUrl
    : stage === 'fallback-photo'
    ? contextPhotoUrl
    : null;

  useEffect(() => {
    setStage('primary');
  }, [word.id, word.word, word.imageUrl, word.definition]);

  const handleImageError = () => {
    if (
      stage === 'primary' &&
      contextPhotoUrl &&
      primaryImageUrl &&
      primaryImageUrl !== contextPhotoUrl
    ) {
      setStage('fallback-photo');
    } else {
      setStage('svg');
    }
  };

  if (activeImageUrl) {
    return (
      <div className={`relative overflow-hidden bg-slate-100 dark:bg-slate-800 ${className}`}>
        <img
          key={activeImageUrl}
          src={activeImageUrl}
          alt={`Photographie sans personne du mot ${word.word}`}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={handleImageError}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/45 via-transparent to-transparent"
        />
        <span
          className="arabic-script absolute bottom-2.5 right-3 text-lg font-bold text-white drop-shadow-md"
          dir="rtl"
        >
          {word.arabic}
        </span>
        <span className="font-mono absolute top-2.5 left-3 rounded bg-black/40 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
          {word.word}
        </span>
      </div>
    );
  }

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
        aria-label={`Illustration symbolique sans humain pour ${word.word}`}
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
      <span className="font-mono absolute top-2.5 left-3 text-xs font-semibold text-slate-700 dark:text-slate-300 rounded bg-white/60 dark:bg-slate-900/60 px-1.5 py-0.5 backdrop-blur-xs">
        {word.word}
      </span>
    </div>
  );
}
