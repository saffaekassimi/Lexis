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

function renderMotifSvg(motif: string, accent: string, secondary: string) {
  switch (motif) {
    case 'tree':
      return (
        <g>
          <path d="M120 148V98" stroke={accent} strokeWidth="7" strokeLinecap="round" />
          <path d="M120 116L102 102M120 110L138 96" stroke={accent} strokeWidth="4" strokeLinecap="round" />
          <circle cx="120" cy="72" r="34" fill={secondary} fillOpacity="0.22" stroke={accent} strokeWidth="2.5" />
          <circle cx="96" cy="84" r="22" fill={accent} fillOpacity="0.18" />
          <circle cx="144" cy="84" r="22" fill={secondary} fillOpacity="0.25" />
          <path d="M72 148H168" stroke={accent} strokeWidth="2" strokeOpacity="0.4" strokeLinecap="round" />
        </g>
      );
    case 'islands':
      return (
        <g>
          <path d="M40 124Q80 112 120 124T200 124" stroke={accent} strokeWidth="2.5" fill="none" />
          <path d="M55 138Q95 128 135 138T195 138" stroke={secondary} strokeWidth="2" strokeOpacity="0.6" fill="none" />
          <path d="M62 122C68 102 92 102 98 122Z" fill={accent} fillOpacity="0.28" stroke={accent} strokeWidth="2" />
          <path d="M132 122C142 94 172 94 182 122Z" fill={secondary} fillOpacity="0.3" stroke={accent} strokeWidth="2" />
          <circle cx="164" cy="60" r="14" fill={secondary} fillOpacity="0.35" />
        </g>
      );
    case 'books':
    case 'dictionary':
      return (
        <g>
          <path d="M58 58H116V134H58C52 134 48 130 48 124V68C48 62 52 58 58 58Z" fill={accent} fillOpacity="0.16" stroke={accent} strokeWidth="2.5" />
          <path d="M182 58H124V134H182C188 134 192 130 192 124V68C192 62 188 58 182 58Z" fill={secondary} fillOpacity="0.18" stroke={accent} strokeWidth="2.5" />
          <line x1="120" y1="56" x2="120" y2="138" stroke={accent} strokeWidth="3" />
          <line x1="68" y1="78" x2="104" y2="78" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="68" y1="94" x2="98" y2="94" stroke={accent} strokeWidth="2" strokeOpacity="0.6" strokeLinecap="round" />
          <line x1="136" y1="78" x2="172" y2="78" stroke={secondary} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="136" y1="94" x2="168" y2="94" stroke={accent} strokeWidth="2" strokeOpacity="0.6" strokeLinecap="round" />
        </g>
      );
    case 'constellation':
    case 'star':
      return (
        <g>
          <circle cx="120" cy="96" r="46" stroke={accent} strokeWidth="1.5" strokeDasharray="4 4" fill="none" strokeOpacity="0.45" />
          <path d="M76 112L106 78L138 92L166 64" stroke={secondary} strokeWidth="2" fill="none" />
          <circle cx="76" cy="112" r="5" fill={accent} />
          <circle cx="106" cy="78" r="6" fill={secondary} />
          <circle cx="138" cy="92" r="5" fill={accent} />
          <circle cx="166" cy="64" r="7" fill={secondary} />
          <path d="M120 52L124 64L136 68L124 72L120 84L116 72L104 68L116 64Z" fill={secondary} fillOpacity="0.4" />
        </g>
      );
    case 'scale':
      return (
        <g>
          <line x1="120" y1="54" x2="120" y2="140" stroke={accent} strokeWidth="3" strokeLinecap="round" />
          <line x1="92" y1="140" x2="148" y2="140" stroke={accent} strokeWidth="4" strokeLinecap="round" />
          <line x1="70" y1="72" x2="170" y2="72" stroke={accent} strokeWidth="3" strokeLinecap="round" />
          <path d="M70 72L56 106H84Z" fill={secondary} fillOpacity="0.25" stroke={accent} strokeWidth="2" />
          <path d="M170 72L156 106H184Z" fill={secondary} fillOpacity="0.25" stroke={accent} strokeWidth="2" />
        </g>
      );
    case 'fortress':
    case 'arch':
      return (
        <g>
          <path d="M62 142V76H84V90H102V76H138V90H156V76H178V142Z" fill={accent} fillOpacity="0.16" stroke={accent} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M104 142V112C104 102 136 102 136 112V142" fill={secondary} fillOpacity="0.28" stroke={accent} strokeWidth="2.5" />
          <line x1="48" y1="142" x2="192" y2="142" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );
    case 'crystal':
      return (
        <g>
          <polygon points="120,46 164,84 120,144 76,84" fill={secondary} fillOpacity="0.25" stroke={accent} strokeWidth="2.5" strokeLinejoin="round" />
          <polyline points="76,84 120,96 164,84" fill="none" stroke={accent} strokeWidth="2" />
          <line x1="120" y1="46" x2="120" y2="144" stroke={accent} strokeWidth="2" strokeOpacity="0.7" />
        </g>
      );
    case 'music':
      return (
        <g>
          <circle cx="92" cy="126" r="14" fill={secondary} fillOpacity="0.35" stroke={accent} strokeWidth="2.5" />
          <circle cx="148" cy="116" r="14" fill={secondary} fillOpacity="0.35" stroke={accent} strokeWidth="2.5" />
          <path d="M106 126V64L162 54V116" fill="none" stroke={accent} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M58 84C68 72 68 112 58 100" stroke={secondary} strokeWidth="2" fill="none" />
          <path d="M180 76C190 64 190 104 180 92" stroke={secondary} strokeWidth="2" fill="none" />
        </g>
      );
    case 'moon':
      return (
        <g>
          <path d="M132 54A42 42 0 1 0 164 122A32 32 0 1 1 132 54Z" fill={secondary} fillOpacity="0.35" stroke={accent} strokeWidth="2.5" />
          <circle cx="154" cy="70" r="3" fill={accent} />
          <circle cx="172" cy="92" r="2.5" fill={secondary} />
          <circle cx="72" cy="68" r="2.5" fill={accent} fillOpacity="0.6" />
        </g>
      );
    case 'sun':
    case 'dawn':
      return (
        <g>
          <circle cx="120" cy="98" r="26" fill={secondary} fillOpacity="0.35" stroke={accent} strokeWidth="2.5" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const x1 = 120 + Math.cos(rad) * 34;
            const y1 = 98 + Math.sin(rad) * 34;
            const x2 = 120 + Math.cos(rad) * 46;
            const y2 = 98 + Math.sin(rad) * 46;
            return <line key={deg} x1={x1} y1={y1} x2={x2} y2={y2} stroke={accent} strokeWidth="2.5" strokeLinecap="round" />;
          })}
          <line x1="56" y1="142" x2="184" y2="142" stroke={accent} strokeWidth="2" strokeOpacity="0.5" strokeLinecap="round" />
        </g>
      );
    case 'wave':
    case 'ship':
      return (
        <g>
          <path d="M44 124Q66 112 88 124T132 124T176 124T200 124" stroke={accent} strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M52 138Q74 128 96 138T140 138T184 138" stroke={secondary} strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M84 114L156 114L144 126H96Z" fill={accent} fillOpacity="0.25" stroke={accent} strokeWidth="2" />
          <path d="M120 58V114M120 62L150 98H120Z" fill={secondary} fillOpacity="0.3" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
        </g>
      );
    case 'compass':
    case 'astrolabe':
      return (
        <g>
          <circle cx="120" cy="96" r="40" fill={secondary} fillOpacity="0.14" stroke={accent} strokeWidth="2.5" />
          <circle cx="120" cy="96" r="28" stroke={accent} strokeWidth="1.5" strokeDasharray="3 3" fill="none" />
          <polygon points="120,64 128,96 120,128 112,96" fill={accent} fillOpacity="0.35" stroke={accent} strokeWidth="2" />
          <circle cx="120" cy="96" r="4" fill={secondary} />
        </g>
      );
    case 'clock':
      return (
        <g>
          <circle cx="120" cy="96" r="38" fill={secondary} fillOpacity="0.16" stroke={accent} strokeWidth="2.5" />
          <line x1="120" y1="96" x2="120" y2="72" stroke={accent} strokeWidth="3" strokeLinecap="round" />
          <line x1="120" y1="96" x2="140" y2="104" stroke={secondary} strokeWidth="3" strokeLinecap="round" />
          <circle cx="120" cy="96" r="4" fill={accent} />
        </g>
      );
    case 'geometry':
    case 'prism':
      return (
        <g>
          <polygon points="120,52 166,132 74,132" fill={secondary} fillOpacity="0.22" stroke={accent} strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="120" cy="105" r="24" fill="none" stroke={accent} strokeWidth="2" />
          <rect x="103" y="88" width="34" height="34" transform="rotate(45 120 105)" fill={accent} fillOpacity="0.14" stroke={secondary} strokeWidth="1.8" />
        </g>
      );
    case 'flower':
    case 'oasis':
      return (
        <g>
          <line x1="120" y1="98" x2="120" y2="144" stroke={accent} strokeWidth="3" strokeLinecap="round" />
          {[0, 60, 120, 180, 240, 300].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const cx = 120 + Math.cos(rad) * 18;
            const cy = 84 + Math.sin(rad) * 18;
            return <circle key={deg} cx={cx} cy={cy} r="11" fill={secondary} fillOpacity="0.25" stroke={accent} strokeWidth="1.8" />;
          })}
          <circle cx="120" cy="84" r="9" fill={accent} fillOpacity="0.4" />
        </g>
      );
    case 'mountain':
    case 'dunes':
      return (
        <g>
          <path d="M46 138L96 66L134 114L156 84L194 138Z" fill={accent} fillOpacity="0.18" stroke={accent} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M84 84L96 66L108 84L98 80L90 86Z" fill={secondary} fillOpacity="0.4" />
        </g>
      );
    case 'lantern':
    case 'flame':
    case 'fireworks':
      return (
        <g>
          <path d="M100 72H140L148 122H92Z" fill={secondary} fillOpacity="0.24" stroke={accent} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M120 84C128 94 128 108 120 112C112 108 112 94 120 84Z" fill={secondary} />
          <path d="M108 72C108 60 132 60 132 72" fill="none" stroke={accent} strokeWidth="2.5" />
          <line x1="94" y1="132" x2="146" y2="132" stroke={accent} strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case 'quill':
    case 'dialogue':
    case 'spark':
      return (
        <g>
          <path d="M72 134C86 92 124 62 168 54C158 92 130 120 88 128Z" fill={secondary} fillOpacity="0.24" stroke={accent} strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="66" y1="140" x2="148" y2="74" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M146 132H178" stroke={secondary} strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );
    default:
      return (
        <g>
          <circle cx="120" cy="96" r="38" fill={secondary} fillOpacity="0.2" stroke={accent} strokeWidth="2.5" />
          <path d="M96 96H144M120 72V120" stroke={accent} strokeWidth="2" strokeOpacity="0.5" strokeLinecap="round" />
          <circle cx="120" cy="96" r="14" fill={accent} fillOpacity="0.25" stroke={secondary} strokeWidth="2" />
        </g>
      );
  }
}

export function WordIllustration({ word, className = '' }: WordIllustrationProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const palette = THEME_PALETTES[word.visualTheme] || THEME_PALETTES.literature;

  if (word.imageUrl && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-slate-100 dark:bg-slate-800 ${className}`}>
        <img
          src={word.imageUrl}
          alt={`Illustration du mot ${word.word}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/35 via-transparent to-transparent"
        />
        <span className="arabic-script absolute bottom-2.5 right-3 text-lg font-semibold text-white drop-shadow-sm" dir="rtl">
          {word.arabic}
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
        aria-label={`Illustration conceptuelle pour ${word.word}`}
      >
        <defs>
          <pattern id={`grid-${word.id}`} width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke={palette.accent} strokeWidth="0.5" strokeOpacity="0.12" />
          </pattern>
        </defs>
        <rect width="240" height="180" fill={`url(#grid-${word.id})`} />
        {renderMotifSvg(word.motif, palette.accent, palette.secondary)}
      </svg>
      <span
        className="arabic-script relative z-10 absolute bottom-2.5 right-3 text-base font-semibold text-slate-800 dark:text-slate-100"
        dir="rtl"
      >
        {word.arabic}
      </span>
      <span
        className="font-mono absolute top-2.5 left-3 text-xs font-medium text-slate-500 dark:text-slate-400"
      >
        {word.letter}
      </span>
    </div>
  );
}
