import { useEffect, useRef, useState } from 'react';
import { Award, ArrowRight, RotateCcw, Sparkles, Star, X } from 'lucide-react';
import { SPECIAL_BADGES } from '../data/badges';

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

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  color: string;
  size: number;
  decay: number;
}

const COLORS = ['#3B82F6', '#8B5CF6', '#6366F1', '#38BDF8', '#FBBF24', '#C084FC'];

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
  const [burstTrigger, setBurstTrigger] = useState(0);

  useEffect(() => {
    if (!active) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId = 0;
    const particles: Particle[] = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const createBurst = (cx: number, cy: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
        const speed = 2.2 + Math.random() * 5.8;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.2,
          alpha: 1,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          size: 2 + Math.random() * 2.5,
          decay: 0.011 + Math.random() * 0.01,
        });
      }
    };

    const launchSequence = () => {
      const w = canvas.width;
      const h = canvas.height;
      createBurst(w * 0.25, h * 0.3, 48);
      setTimeout(() => createBurst(w * 0.72, h * 0.28, 54), 240);
      setTimeout(() => createBurst(w * 0.5, h * 0.22, 64), 520);
      setTimeout(() => createBurst(w * 0.35, h * 0.42, 42), 900);
      setTimeout(() => createBurst(w * 0.65, h * 0.38, 46), 1250);
    };

    launchSequence();
    const interval = setInterval(() => {
      createBurst(
        canvas.width * (0.2 + Math.random() * 0.6),
        canvas.height * (0.18 + Math.random() * 0.32),
        42,
      );
    }, 1400);

    const stopTimer = setTimeout(() => clearInterval(interval), 7000);

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.065;
        p.vx *= 0.985;
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      animationId = requestAnimationFrame(tick);
    };

    animationId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(animationId);
      clearInterval(interval);
      clearTimeout(stopTimer);
      window.removeEventListener('resize', resize);
    };
  }, [active, burstTrigger]);

  if (!active) return null;

  const unlockedBadges = SPECIAL_BADGES.filter((b) => newlyUnlockedBadgeIds.includes(b.id));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fireworks-modal-title"
    >
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 h-full w-full"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-indigo-100 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-[#11182E] sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer la fenêtre de réussite"
          className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
            <Star className="h-6 w-6 fill-current" />
          </div>
          <div>
            <p className="text-xs font-medium text-blue-700 dark:text-violet-300">
              Module {moduleLetter} terminé · Étoile obtenue
            </p>
            <h2
              id="fireworks-modal-title"
              className="font-display text-2xl font-semibold text-slate-900 dark:text-white"
            >
              Bravo pour « {moduleTitle} »
            </h2>
          </div>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-4 border-y border-slate-200 py-4 dark:border-slate-800">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Score au quiz</p>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
              {score} / {totalQuestions}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Récompense gagnée</p>
            <p className="font-mono text-2xl font-semibold text-violet-700 tabular-nums dark:text-violet-300">
              +{xpEarned} XP
            </p>
          </div>
        </div>

        {unlockedBadges.length > 0 && (
          <div className="mb-6 rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 dark:border-indigo-800 dark:bg-indigo-950/40">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-indigo-800 dark:text-indigo-200">
              <Award className="h-4 w-4" />
              <span>Nouveau badge débloqué</span>
            </div>
            <ul className="space-y-2">
              {unlockedBadges.map((b) => (
                <li key={b.id} className="text-sm text-slate-700 dark:text-slate-200">
                  <span className="font-semibold">{b.title}</span> — {b.description}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setBurstTrigger((prev) => prev + 1)}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Sparkles className="h-4 w-4 text-amber-500" />
            <span>Relancer les feux d'artifice</span>
          </button>

          {hasNextModule ? (
            <button
              type="button"
              onClick={onNextModule}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:from-blue-700 hover:to-violet-700 whitespace-nowrap shrink-0"
            >
              <span>Module suivant</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:from-blue-700 hover:to-violet-700 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Continuer l'exploration</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
