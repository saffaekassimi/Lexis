import { useEffect, useRef, useState } from 'react';
import { ArrowRight, RotateCcw, Sparkles, Star, X } from 'lucide-react';
import { SPECIAL_BADGES } from '../data/badges';
import { playFireworkBurst } from '../utils/funAudio';

interface FireworksCanvasProps {
  active: boolean;
  moduleLetter: string;
  moduleTitle: string;
  xpEarned: number;
  score: number;
  totalQuestions: number;
  newlyUnlockedBadgeIds: string[];
  hasNextModule: boolean;
  onNextModule: () => void;
  onClose: () => void;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  color: string;
  size: number;
  decay: number;
  trail: Array<{ x: number; y: number; alpha: number }>;
  flicker: boolean;
}

interface Rocket {
  x: number;
  y: number;
  targetY: number;
  vx: number;
  vy: number;
  color: string;
  trail: Array<{ x: number; y: number }>;
}

const FIREWORK_COLORS = [
  '#FF3366', // Ruby Red
  '#FFD700', // Gold
  '#00F5FF', // Electric Cyan
  '#FF6600', // Fiery Orange
  '#00FF88', // Emerald Green
  '#FF00FF', // Vivid Magenta
  '#AA00FF', // Deep Violet
  '#FFFFFF', // White Flash
  '#FFF275', // Light Gold
];

export function FireworksCanvas({
  active,
  moduleLetter,
  moduleTitle,
  xpEarned,
  score,
  totalQuestions,
  newlyUnlockedBadgeIds,
  hasNextModule,
  onNextModule,
  onClose,
}: FireworksCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [secondsRemaining, setSecondsRemaining] = useState(5);

  // Exact 5-second countdown timer that automatically closes after 5 seconds
  useEffect(() => {
    if (!active) return;
    setSecondsRemaining(5);

    const interval = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          onClose();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [active, onClose]);

  useEffect(() => {
    if (!active) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [active, onClose]);

  // Realistic Fireworks Canvas Simulation
  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const rockets: Rocket[] = [];
    const particles: SparkParticle[] = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const launchRocket = (startX?: number, targetY?: number, color?: string) => {
      const w = canvas.width;
      const h = canvas.height;
      const sx = startX ?? w * 0.15 + Math.random() * (w * 0.7);
      const ty = targetY ?? h * 0.12 + Math.random() * (h * 0.38);
      const c = color ?? FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
      rockets.push({
        x: sx,
        y: h + 10,
        targetY: ty,
        vx: (Math.random() - 0.5) * 1.8,
        vy: -(8.5 + Math.random() * 3.5),
        color: c,
        trail: [],
      });
    };

    const explode = (cx: number, cy: number, baseColor: string) => {
      playFireworkBurst();
      const count = 90 + Math.floor(Math.random() * 50);
      const isMultiColor = Math.random() > 0.4;
      const hasWillowTrail = Math.random() > 0.5;

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
        const speed = 1.8 + Math.random() * 7.2;
        const color = isMultiColor
          ? FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)]
          : baseColor;

        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.8,
          alpha: 1,
          color,
          size: 1.8 + Math.random() * 2.2,
          decay: hasWillowTrail ? 0.009 + Math.random() * 0.006 : 0.016 + Math.random() * 0.012,
          trail: [],
          flicker: Math.random() > 0.35,
        });
      }
    };

    // Staggered launch schedule over 5 seconds
    const schedule = [
      0, 200, 600, 950, 1300, 1700, 2100, 2500, 3000, 3500, 3900,
    ];
    const timers = schedule.map((delay) =>
      setTimeout(() => {
        launchRocket();
        if (Math.random() > 0.35) {
          setTimeout(() => launchRocket(), 150);
        }
      }, delay),
    );

    const render = () => {
      // Trail fade effect on deep black screen
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // 1. Update & Draw Rockets
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.x += r.vx;
        r.y += r.vy;
        r.vy *= 0.985;
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 8) r.trail.shift();

        // Draw rocket glowing trail
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        r.trail.forEach((pos, idx) => {
          if (idx === 0) ctx.moveTo(pos.x, pos.y);
          else ctx.lineTo(pos.x, pos.y);
        });
        ctx.stroke();

        // Rocket head spark
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Explode condition
        if (r.y <= r.targetY || r.vy >= -1) {
          explode(r.x, r.y, r.color);
          rockets.splice(i, 1);
        }
      }

      // 2. Update & Draw Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.trail.push({ x: p.x, y: p.y, alpha: p.alpha });
        if (p.trail.length > 5) p.trail.shift();

        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.975;
        p.vy = p.vy * 0.975 + 0.085; // Gravity
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }

        // Draw spark trail
        if (p.trail.length > 1) {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.size * 0.7;
          ctx.beginPath();
          p.trail.forEach((pt, idx) => {
            ctx.globalAlpha = Math.max(0, pt.alpha * 0.5);
            if (idx === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          });
          ctx.stroke();
        }

        // Draw particle head
        const currentAlpha = p.flicker && Math.random() > 0.5 ? p.alpha * 0.5 : p.alpha;
        ctx.globalAlpha = Math.max(0, Math.min(1, currentAlpha));
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      animId = requestAnimationFrame(render);
    };

    // Initial clear
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      timers.forEach((t) => clearTimeout(t));
      window.removeEventListener('resize', resize);
    };
  }, [active]);

  if (!active) return null;

  const unlockedBadges = SPECIAL_BADGES.filter((b) => newlyUnlockedBadgeIds.includes(b.id));

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-black p-4 text-white sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fireworks-title"
    >
      {/* Fullscreen Realistic Fireworks Canvas */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 z-0 h-full w-full bg-black"
        aria-hidden="true"
      />

      {/* Top Bar with 5-Second Countdown Badge & Close Button */}
      <header className="relative z-10 flex w-full max-w-4xl items-center justify-between">
        <div className="flex items-center gap-2.5 rounded-full border border-amber-400/40 bg-black/60 px-4 py-1.5 backdrop-blur-md">
          <Sparkles className="h-4 w-4 animate-spin text-amber-400" />
          <span className="font-mono text-xs font-bold tracking-wider text-amber-300">
            FEUX D'ARTIFICE RÉELS · {secondsRemaining}s
          </span>
          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full bg-amber-400 transition-all duration-1000 ease-linear"
              style={{ width: `${(secondsRemaining / 5) * 100}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer les feux d'artifice"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white transition-colors hover:bg-white/20"
        >
          <X className="h-5 w-5" />
        </button>
      </header>

      {/* Centered Celebration Banner (Glassmorphism on Black Screen) */}
      <div className="relative z-10 my-auto w-full max-w-md rounded-3xl border border-white/15 bg-black/70 p-6 text-center shadow-2xl backdrop-blur-xl sm:p-8">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg animate-bounce-fun">
          <Star className="h-8 w-8 fill-current" />
        </div>

        <p className="text-xs font-bold uppercase tracking-wider text-amber-400">
          {moduleLetter === '★' ? 'Célébration Magique' : `Module ${moduleLetter} Validé !`}
        </p>
        <h2 id="fireworks-title" className="font-display mt-1 text-2xl font-bold text-white sm:text-3xl">
          {moduleTitle}
        </h2>

        {xpEarned > 0 && (
          <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/10 px-4 py-2">
            <span className="text-xs text-slate-300">Récompense :</span>
            <span className="font-mono text-lg font-bold text-amber-300">+{xpEarned} XP</span>
          </div>
        )}

        {unlockedBadges.length > 0 && (
          <div className="mt-4 rounded-xl border border-indigo-500/40 bg-indigo-950/60 p-3 text-left">
            <p className="text-xs font-semibold text-indigo-300">Badge débloqué :</p>
            <p className="text-sm font-bold text-white">{unlockedBadges[0].title}</p>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {hasNextModule ? (
            <button
              type="button"
              onClick={onNextModule}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-violet-600 px-6 py-2.5 text-xs font-bold text-white shadow-lg transition-transform hover:scale-105 active:scale-95"
            >
              <span>Module suivant</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-6 py-2.5 text-xs font-bold text-white shadow-lg transition-transform hover:scale-105 active:scale-95"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Continuer l'exploration</span>
            </button>
          )}
        </div>
      </div>

      {/* Bottom Hint */}
      <footer className="relative z-10 text-center text-xs text-white/50">
        Fermeture automatique dans {secondsRemaining} seconde{secondsRemaining > 1 ? 's' : ''} ou appuyez sur Échap
      </footer>
    </div>
  );
}
