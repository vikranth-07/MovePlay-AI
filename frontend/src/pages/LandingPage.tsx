import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Camera,
  ChevronRight,
  Cpu,
  Gamepad2,
  ShieldCheck,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { GameCard } from '../components/games/GameCard';
import { GameDetailsModal } from '../components/games/GameDetailsModal';
import { HeroMotionArt } from '../components/games/HeroMotionArt';
import { BrandLogo } from '../components/ui/BrandLogo';
import { GlassCard } from '../components/ui/GlassCard';
import { GAMES_CATALOG } from '../data/games';
import type { GameDefinition } from '../types';

const howItWorksSteps = [
  {
    step: '01',
    title: 'Allow Webcam Access',
    description:
      'Grant browser camera permission so MovePlay AI can capture your movement space directly on your device.',
    icon: Camera,
  },
  {
    step: '02',
    title: 'Step Into Frame',
    description:
      'Stand 6–8 feet back in good lighting so your full silhouette fits cleanly inside the capture area.',
    icon: Cpu,
  },
  {
    step: '03',
    title: 'Play Hands-Free',
    description:
      'Run, squat, reach, and balance in real time to control interactive Phaser 3 games with zero controllers.',
    icon: Gamepad2,
  },
];

const features = [
  {
    title: 'Controller-Free Gameplay',
    description: 'Leave the keyboard and mouse behind — your body is the game controller.',
    icon: Zap,
  },
  {
    title: 'Real-Time Pose Architecture',
    description:
      'Built cleanly around MediaPipe Pose Landmarker integration with separated AI services.',
    icon: Activity,
  },
  {
    title: 'Browser-Native Privacy',
    description:
      'Webcam frames are designed to stay local in your browser without uploading video.',
    icon: ShieldCheck,
  },
  {
    title: 'Active Score Tracking',
    description:
      'Track games played, total points, best scores, and recent activity from one dashboard.',
    icon: Trophy,
  },
];

export function LandingPage() {
  const [selectedGame, setSelectedGame] = useState<GameDefinition | null>(null);

  return (
    <div className="min-h-screen bg-[#070b18]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#070b18]/75 backdrop-blur-xl">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="focus:outline-none">
            <BrandLogo />
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-300 md:flex">
            <a href="#how-it-works" className="transition hover:text-white">
              How It Works
            </a>
            <a href="#features" className="transition hover:text-white">
              Features
            </a>
            <a href="#games" className="transition hover:text-white">
              Games
            </a>
            <Link to="/instructions" className="transition hover:text-white">
              Instructions
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              className="hidden rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-white/10 hover:text-white sm:inline-flex"
            >
              Dashboard
            </Link>
            <Link
              to="/dashboard"
              className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-white"
            >
              Get Started
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pb-20 pt-14 sm:pb-28 sm:pt-20">
        <div className="bg-grid-subtle pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
        <div className="pointer-events-none absolute -left-32 top-16 h-96 w-96 rounded-full bg-indigo-600/20 blur-[110px]" />
        <div className="pointer-events-none absolute -right-28 top-32 h-96 w-96 rounded-full bg-purple-600/20 blur-[110px]" />

        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-purple-400/30 bg-purple-500/10 px-3.5 py-1.5 text-xs font-medium text-purple-200">
              <Sparkles className="h-3.5 w-3.5 text-purple-300" />
              Next-Gen Computer Vision Gaming Platform
            </div>

            <h1 className="mt-6 font-display text-5xl font-bold leading-[1.06] tracking-tight sm:text-6xl lg:text-7xl">
              <span className="text-gradient">MovePlay AI</span>
            </h1>

            <p className="mt-4 font-display text-xl font-medium text-indigo-200 sm:text-2xl">
              Play with Your Hands &amp; Fingers. No Controller Needed.
            </p>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-400 sm:text-lg">
              Turn your laptop or desktop webcam into a crisp hand-gesture arcade. Point,
              pinch, swipe, and guide your way through four responsive Phaser 3 games powered
              by MediaPipe Hand Landmarker.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/dashboard"
                className="btn-primary inline-flex items-center gap-2 rounded-2xl px-7 py-3.5 text-sm font-semibold text-white"
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/instructions"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.04] px-6 py-3.5 text-sm font-semibold text-slate-100 backdrop-blur-md transition hover:border-purple-400/40 hover:bg-white/[0.08]"
              >
                <BookOpen className="h-4 w-4 text-purple-300" />
                Setup Guide
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-white/10 pt-6 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span>4 Planned Motion Games</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-indigo-400" />
                <span>Zero Extra Hardware</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-purple-400" />
                <span>Local-First Privacy</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <HeroMotionArt />
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="scroll-mt-20 border-t border-white/10 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-purple-300">
              How It Works
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Three steps from webcam to gameplay
            </h2>
            <p className="mt-3 text-sm text-slate-400 sm:text-base">
              No downloads, wearables, or calibration mats — just open MovePlay AI and move.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {howItWorksSteps.map(({ step, title, description, icon: Icon }) => (
              <GlassCard key={step} hover className="relative overflow-hidden">
                <span className="font-display text-5xl font-bold text-white/[0.06]">
                  {step}
                </span>
                <div className="mt-2 flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-400/25 bg-gradient-to-br from-indigo-500/25 to-purple-500/20 text-indigo-200">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 font-display text-xl font-semibold text-white">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  {description}
                </p>
              </GlassCard>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="scroll-mt-20 border-t border-white/10 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
                Platform Features
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Designed for smooth motion and modern play
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-400 sm:text-base">
                MovePlay AI separates computer vision services, Phaser 3 game engines,
                and UI components so every movement feels crisp, reliable, and extensible.
              </p>
              <Link
                to="/settings"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-purple-300 transition hover:text-purple-200"
              >
                Explore accessibility &amp; camera settings
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-7">
              {features.map(({ title, description, icon: Icon }) => (
                <GlassCard key={title} hover>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-purple-400/25 bg-purple-500/15 text-purple-200">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-semibold text-white">
                    {title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                    {description}
                  </p>
                </GlassCard>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Supported Games Section */}
      <section id="games" className="scroll-mt-20 border-t border-white/10 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-purple-300">
                Supported Games
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Four ways to get moving
              </h2>
            </div>
            <Link
              to="/games"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-300 transition hover:text-white"
            >
              Open Games Library
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
            {GAMES_CATALOG.map((game) => (
              <GameCard
                key={game.id}
                game={game}
                compact
                onSelect={setSelectedGame}
              />
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="px-4 pb-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="glass-panel relative overflow-hidden rounded-3xl px-6 py-12 text-center sm:px-12">
            <div className="pointer-events-none absolute -top-24 left-1/2 h-56 w-[640px] -translate-x-1/2 rounded-full bg-gradient-to-r from-indigo-500/30 via-purple-500/30 to-cyan-400/20 blur-3xl" />
            <div className="relative">
              <h2 className="font-display text-2xl font-bold text-white sm:text-4xl">
                Ready to step into MovePlay AI?
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm text-slate-300 sm:text-base">
                Open your gaming dashboard to configure your camera, review movement guides,
                and prepare your setup for upcoming motion games.
              </p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <Link
                  to="/dashboard"
                  className="btn-primary inline-flex items-center gap-2 rounded-2xl px-7 py-3.5 text-sm font-semibold text-white"
                >
                  Open Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/games"
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.05] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  Browse Games
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#050814]/80 py-12">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 px-4 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div>
            <BrandLogo />
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-slate-400">
              Play with Your Body. No Controller Needed. Computer vision motion gaming
              built with React, TypeScript, Tailwind CSS, Phaser 3, and MediaPipe Pose Landmarker.
            </p>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-400">
            <Link to="/dashboard" className="transition hover:text-white">
              Dashboard
            </Link>
            <Link to="/games" className="transition hover:text-white">
              Games
            </Link>
            <Link to="/instructions" className="transition hover:text-white">
              Instructions
            </Link>
            <Link to="/settings" className="transition hover:text-white">
              Settings
            </Link>
          </div>
        </div>

        <div className="mx-auto mt-8 max-w-7xl border-t border-white/10 px-4 pt-6 text-center text-xs text-slate-500 sm:flex sm:items-center sm:justify-between sm:px-6 sm:text-left lg:px-8">
          <p>&copy; {new Date().getFullYear()} MovePlay AI. Phase 1 Frontend Interface.</p>
          <p className="mt-2 sm:mt-0">No fake AI detection · Local-first camera architecture</p>
        </div>
      </footer>

      <GameDetailsModal game={selectedGame} onClose={() => setSelectedGame(null)} />
    </div>
  );
}
