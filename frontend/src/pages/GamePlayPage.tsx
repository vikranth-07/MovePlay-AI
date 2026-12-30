import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CameraOff,
  Hand,
  Heart,
  Loader2,
  MousePointerClick,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Trophy,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { GlassCard } from '../components/ui/GlassCard';
import { GAMES_CATALOG } from '../data/games';
import {
  createInitialHud,
  loadHighScores,
  mountGameById,
  type GameControllerHandle,
  type GameHUDState,
} from '../games';
import { useHandTracking } from '../hooks/useHandTracking';
import { useSettings } from '../hooks/useSettings';
import { useUserStats } from '../hooks/useUserStats';
import { soundService } from '../services/soundService';
import type { GameId } from '../types';

export function GamePlayPage() {
  const { gameId } = useParams<{ gameId: string }>();
  const gameDef = useMemo(() => GAMES_CATALOG.find((g) => g.id === gameId), [gameId]);

  const { settings, setDifficulty } = useSettings();
  const { recordSession } = useUserStats();

  const phaserContainerRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<GameControllerHandle | null>(null);
  const gameDefRef = useRef(gameDef);
  const difficultyRef = useRef(settings.difficulty);
  gameDefRef.current = gameDef;
  difficultyRef.current = settings.difficulty;

  const [pointerTestMode, setPointerTestMode] = useState(false);

  const initialHighScore = gameDef ? loadHighScores()[gameDef.id] : 0;
  const [hud, setHud] = useState<GameHUDState>(() =>
    createInitialHud(gameDef?.id ?? 'finger-pop', initialHighScore, 3, 60)
  );
  const hudPhaseRef = useRef(hud.phase);
  hudPhaseRef.current = hud.phase;

  // Real quality sampling during active hand-controlled play
  const qualityAccumRef = useRef({ sum: 0, count: 0 });
  const pinchCountRef = useRef(0);
  const swipeCountRef = useRef(0);

  const {
    videoRef,
    canvasRef,
    cameraStatus,
    engineStatus,
    cameraError,
    engineError,
    gestureState,
    metrics,
    isRunning,
    startCamera,
    stopCamera,
    setGestureListener,
  } = useHandTracking({
    deviceId: settings.selectedCameraId || undefined,
    mirror: settings.accessibility.mirrorCamera,
    showSkeleton: settings.accessibility.showSkeletonGuide,
    colorblindSafe: settings.accessibility.colorblindSafe,
    sensitivity: settings.accessibility.movementSensitivity,
  });

  // Sync Web Audio sound settings
  useEffect(() => {
    soundService.configure({
      muted: settings.sound.muted,
      masterVolume: settings.sound.masterVolume,
      sfxEnabled: settings.sound.sfxEnabled,
    });
  }, [settings.sound]);

  // Mount Phaser 3 game instance
  useEffect(() => {
    if (!gameDef || !phaserContainerRef.current) return;

    const best = loadHighScores()[gameDef.id];
    const controller = mountGameById(gameDef.id as GameId, {
      container: phaserContainerRef.current,
      difficulty: difficultyRef.current,
      highScore: best,
      onHudUpdate: (nextHud) => setHud(nextHud),
      onGameOver: (finalHud) => {
        if (!gameDefRef.current) return;
        const acc =
          qualityAccumRef.current.count > 0
            ? Math.round(qualityAccumRef.current.sum / qualityAccumRef.current.count)
            : null;

        recordSession({
          gameId: gameDefRef.current.id,
          gameTitle: gameDefRef.current.title,
          score: Math.round(finalHud.score),
          durationSeconds: Math.max(1, Math.round(finalHud.elapsedSeconds)),
          difficulty: difficultyRef.current,
          jumps: pinchCountRef.current,
          squats: swipeCountRef.current,
          movementAccuracy: acc,
          orbsCollected: finalHud.popped ?? finalHud.sliced ?? finalHud.matches,
        });
      },
    });

    controllerRef.current = controller;
    controller.setPointerTestMode(pointerTestMode);

    return () => {
      controller.destroy();
      controllerRef.current = null;
    };
  }, [gameDef, recordSession]);

  // Sync pointer fallback toggle
  useEffect(() => {
    controllerRef.current?.setPointerTestMode(pointerTestMode);
  }, [pointerTestMode]);

  // Propagate difficulty updates
  useEffect(() => {
    controllerRef.current?.setDifficulty(settings.difficulty);
  }, [settings.difficulty]);

  // Direct high-frequency gesture listener (zero React re-render delay!)
  useEffect(() => {
    setGestureListener((state) => {
      controllerRef.current?.pushHandState(state);
      if (hudPhaseRef.current === 'playing' && state.handDetected) {
        qualityAccumRef.current.sum += state.trackingQuality;
        qualityAccumRef.current.count += 1;
        if (state.pinchJustStarted) pinchCountRef.current += 1;
        if (state.triggeredEvent?.gesture.startsWith('SWIPE_')) swipeCountRef.current += 1;
      }
    });
    return () => setGestureListener(null);
  }, [setGestureListener]);

  const resetRunTelemetry = useCallback(() => {
    qualityAccumRef.current = { sum: 0, count: 0 };
    pinchCountRef.current = 0;
    swipeCountRef.current = 0;
  }, []);

  const handleStart = useCallback(() => {
    resetRunTelemetry();
    controllerRef.current?.start();
  }, [resetRunTelemetry]);

  const handleRestart = useCallback(() => {
    resetRunTelemetry();
    controllerRef.current?.restart();
  }, [resetRunTelemetry]);

  const handlePointer = (
    event: React.PointerEvent<HTMLDivElement>,
    type: 'move' | 'down' | 'up'
  ) => {
    if (!pointerTestMode) return;
    if (type === 'up') {
      controllerRef.current?.pushPointerUp();
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / Math.max(1, rect.width);
    const ny = (event.clientY - rect.top) / Math.max(1, rect.height);
    if (type === 'down') {
      controllerRef.current?.pushPointerDown(nx, ny);
    } else {
      controllerRef.current?.pushPointerMove(nx, ny);
    }
  };

  if (!gameDef) {
    return <Navigate to="/games" replace />;
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/games"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] text-slate-300 transition hover:bg-white/10 hover:text-white"
            aria-label="Back to Games"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-2xl font-bold text-white">{gameDef.title}</h2>
              <Badge className={gameDef.badgeColor}>{gameDef.category}</Badge>
            </div>
            <p className="text-xs text-slate-400">{gameDef.tagline}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hud.phase === 'playing' && (
            <button
              type="button"
              onClick={() => controllerRef.current?.pause()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
            >
              <Pause className="h-3.5 w-3.5" />
              Pause
            </button>
          )}
          {(hud.phase === 'paused' || hud.phase === 'restart_confirm') && (
            <button
              type="button"
              onClick={() => controllerRef.current?.resume()}
              className="btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
            >
              <Play className="h-3.5 w-3.5" />
              Resume
            </button>
          )}
          {hud.phase !== 'menu' && (
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restart
            </button>
          )}
        </div>
      </div>

      {/* Main Split Stage */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-8">
          {/* HUD Bar */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <GlassCard padding="sm" className="px-3.5 py-2.5">
              <p className="text-[10px] uppercase tracking-wider text-slate-400">Score</p>
              <p className="font-display text-xl font-bold text-white">
                {hud.score.toLocaleString()}
              </p>
            </GlassCard>

            <GlassCard padding="sm" className="px-3.5 py-2.5">
              <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-400">
                <Trophy className="h-3 w-3 text-amber-300" />
                Best
              </div>
              <p className="font-display text-xl font-bold text-amber-200">
                {hud.highScore.toLocaleString()}
              </p>
            </GlassCard>

            <GlassCard padding="sm" className="px-3.5 py-2.5">
              <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-400">
                <Timer className="h-3 w-3 text-cyan-300" />
                Time Left
              </div>
              <p className="font-display text-xl font-bold text-cyan-200">
                {hud.timeRemainingSeconds !== null ? `${Math.ceil(hud.timeRemainingSeconds)}s` : '—'}
              </p>
            </GlassCard>

            <GlassCard padding="sm" className="px-3.5 py-2.5">
              <p className="text-[10px] uppercase tracking-wider text-slate-400">
                {gameDef.id === 'finger-maze'
                  ? 'Level'
                  : gameDef.id === 'gesture-memory'
                    ? 'Pairs / Moves'
                    : gameDef.id === 'finger-slice'
                      ? 'Lives'
                      : 'Popped / Combo'}
              </p>
              {gameDef.id === 'finger-slice' ? (
                <div className="mt-1 flex items-center gap-1">
                  {Array.from({ length: hud.maxLives }).map((_, i) => (
                    <Heart
                      key={i}
                      className={`h-4 w-4 ${
                        i < hud.lives ? 'fill-rose-500 text-rose-400' : 'text-slate-700'
                      }`}
                    />
                  ))}
                </div>
              ) : (
                <p className="font-display text-xl font-bold text-purple-200">
                  {gameDef.id === 'finger-maze'
                    ? `${hud.level ?? 1}/${hud.totalLevels ?? 3}`
                    : gameDef.id === 'gesture-memory'
                      ? `${hud.matches ?? 0}/${hud.totalPairs ?? 8} · ${hud.moves ?? 0}m`
                      : `${hud.popped ?? 0} · ${hud.combo}x`}
                </p>
              )}
            </GlassCard>
          </div>

          {/* Phaser Stage */}
          <GlassCard
            padding="none"
            onPointerMove={(e) => handlePointer(e, 'move')}
            onPointerDown={(e) => handlePointer(e, 'down')}
            onPointerUp={(e) => handlePointer(e, 'up')}
            onPointerLeave={(e) => handlePointer(e, 'up')}
            className="relative aspect-[16/9] w-full overflow-hidden bg-[#070b18]"
          >
            <div ref={phaserContainerRef} className="h-full w-full" />

            {/* Start Menu */}
            {hud.phase === 'menu' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/65 px-6 text-center backdrop-blur-[2px]">
                <Badge className={`mb-3 ${gameDef.badgeColor}`}>
                  Hand &amp; Finger Controlled
                </Badge>
                <h3 className="font-display text-3xl font-bold text-white sm:text-4xl">
                  {gameDef.title}
                </h3>
                <p className="mt-2 max-w-md text-sm text-slate-300">{gameDef.tagline}</p>

                <div className="mt-5 flex items-center gap-2">
                  {(['easy', 'medium', 'hard'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setDifficulty(lvl)}
                      className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold capitalize ${
                        settings.difficulty === lvl
                          ? 'border-purple-400/60 bg-purple-500/25 text-white'
                          : 'border-white/15 bg-white/[0.04] text-slate-400 hover:text-white'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleStart}
                  className="btn-primary mt-6 inline-flex cursor-pointer items-center gap-2 rounded-2xl px-8 py-3.5 text-sm font-bold text-white"
                >
                  <Play className="h-4 w-4 fill-white" />
                  Start Game
                </button>

                {!isRunning && !pointerTestMode && (
                  <p className="mt-4 max-w-sm rounded-xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-2 text-[11px] text-amber-100">
                    Click <strong>Start Camera</strong> on the right panel to control with your hand.
                  </p>
                )}
              </div>
            )}

            {/* Countdown */}
            {hud.phase === 'countdown' && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-slate-950/45">
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-300">
                  Get Ready
                </p>
                <p className="mt-1 font-display text-7xl font-bold text-white drop-shadow-[0_0_25px_rgba(168,85,247,0.85)] sm:text-8xl">
                  {hud.countdown > 0 ? hud.countdown : 'GO!'}
                </p>
              </div>
            )}

            {/* Paused (Manual or Open Palm!) */}
            {hud.phase === 'paused' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 backdrop-blur-sm">
                <Badge className="mb-2 border-amber-400/40 bg-amber-500/20 text-amber-200">
                  Paused
                </Badge>
                <h3 className="font-display text-3xl font-bold text-white">Game Paused</h3>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => controllerRef.current?.resume()}
                    className="btn-primary inline-flex cursor-pointer items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold text-white"
                  >
                    <Play className="h-4 w-4" />
                    Resume
                  </button>
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Restart
                  </button>
                </div>
              </div>
            )}

            {/* Closed Fist Restart Confirmation */}
            {hud.phase === 'restart_confirm' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 px-6 text-center backdrop-blur-sm">
                <Badge className="mb-2 border-rose-400/40 bg-rose-500/20 text-rose-200">
                  Closed Fist Detected
                </Badge>
                <h3 className="font-display text-3xl font-bold text-white">Restart Game?</h3>
                <p className="mt-1.5 text-sm text-slate-300">
                  Confirm restart or resume your current run.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="btn-primary inline-flex cursor-pointer items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold text-white"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Confirm Restart
                  </button>
                  <button
                    type="button"
                    onClick={() => controllerRef.current?.resume()}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
                  >
                    Cancel &amp; Resume
                  </button>
                </div>
              </div>
            )}

            {/* Game Over / Victory */}
            {(hud.phase === 'gameover' || hud.phase === 'victory') && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/82 px-6 text-center backdrop-blur-sm">
                {hud.isNewHighScore && (
                  <Badge className="mb-3 border-amber-400/50 bg-amber-500/20 text-amber-200">
                    <Trophy className="h-3.5 w-3.5" />
                    New High Score!
                  </Badge>
                )}
                <h3 className="font-display text-3xl font-bold text-white sm:text-4xl">
                  {hud.phase === 'victory' ? 'Victory!' : 'Game Over'}
                </h3>
                {hud.reason && <p className="mt-1 text-sm text-slate-300">{hud.reason}</p>}

                <div className="mt-5 grid grid-cols-3 gap-3">
                  <div className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
                    <p className="text-[10px] uppercase text-slate-400">Score</p>
                    <p className="mt-0.5 font-display text-xl font-bold text-white">
                      {hud.score.toLocaleString()}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
                    <p className="text-[10px] uppercase text-slate-400">Best</p>
                    <p className="mt-0.5 font-display text-xl font-bold text-amber-200">
                      {hud.highScore.toLocaleString()}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
                    <p className="text-[10px] uppercase text-slate-400">Time</p>
                    <p className="mt-0.5 font-display text-xl font-bold text-cyan-200">
                      {Math.round(hud.elapsedSeconds)}s
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="btn-primary inline-flex cursor-pointer items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold text-white"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Play Again
                  </button>
                  <Link
                    to="/analytics"
                    className="inline-flex items-center gap-2 rounded-xl border border-purple-400/35 bg-purple-500/15 px-5 py-2.5 text-sm font-medium text-purple-100 hover:bg-purple-500/25"
                  >
                    View Analytics
                  </Link>
                  <Link
                    to="/games"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-5 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10"
                  >
                    Games
                  </Link>
                </div>
              </div>
            )}
          </GlassCard>

          {/* Gesture Legend + Opt-In Mouse Test Mode */}
          <GlassCard padding="sm" className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2 text-xs">
              <Badge className="border-cyan-400/30 bg-cyan-500/10 text-cyan-200">Index → Cursor</Badge>
              {(gameDef.id === 'finger-pop' || gameDef.id === 'gesture-memory') && (
                <Badge className="border-emerald-400/30 bg-emerald-500/10 text-emerald-200">Pinch → Select/Pop</Badge>
              )}
              {gameDef.id === 'finger-slice' && (
                <Badge className="border-fuchsia-400/30 bg-fuchsia-500/10 text-fuchsia-200">Fast Swipe → Slice</Badge>
              )}
              <Badge className="border-amber-400/30 bg-amber-500/10 text-amber-200">Open Palm → Pause</Badge>
              <Badge className="border-rose-400/30 bg-rose-500/10 text-rose-200">Closed Fist → Restart</Badge>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] text-slate-400 select-none">
              <input
                type="checkbox"
                checked={pointerTestMode}
                onChange={(e) => setPointerTestMode(e.target.checked)}
                className="h-3.5 w-3.5 accent-purple-500"
              />
              <MousePointerClick className="h-3.5 w-3.5" />
              Mouse test mode
            </label>
          </GlassCard>
        </div>

        {/* Live Hand Webcam Panel */}
        <div className="space-y-4 xl:col-span-4">
          <GlassCard padding="none" className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/10 bg-[#080d1f]/80 px-4 py-3">
              <div className="flex items-center gap-2">
                <Hand className="h-4 w-4 text-cyan-300" />
                <span className="text-xs font-semibold text-white">Live Hand Camera</span>
              </div>
              <span className="font-mono text-[11px] text-slate-400">
                {isRunning && engineStatus === 'ready' ? `${metrics.fps} FPS` : 'Off'}
              </span>
            </div>

            <div className="relative aspect-video w-full bg-[#040712]">
              <video
                ref={videoRef}
                playsInline
                muted
                className={`h-full w-full object-contain ${isRunning ? 'opacity-100' : 'opacity-0'} ${
                  settings.accessibility.mirrorCamera ? '-scale-x-100' : ''
                }`}
              />
              <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />

              {isRunning && engineStatus === 'ready' && (
                <div className="pointer-events-none absolute left-2.5 right-2.5 top-2.5 flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold backdrop-blur-md ${
                      gestureState.handDetected
                        ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-100'
                        : 'border-amber-400/40 bg-amber-500/20 text-amber-100'
                    }`}
                  >
                    {gestureState.statusMessage}
                  </span>
                  <span className="rounded-full border border-purple-400/40 bg-slate-950/75 px-2.5 py-0.5 font-mono text-[10px] font-bold text-purple-200 backdrop-blur-md">
                    {gestureState.currentGesture}
                  </span>
                </div>
              )}

              {isRunning && engineStatus === 'loading' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/70 text-center">
                  <Loader2 className="h-6 w-6 animate-spin text-purple-300" />
                  <p className="mt-2 text-xs text-slate-300">Loading Hand Landmarker…</p>
                </div>
              )}

              {!isRunning && (
                <div className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
                  {cameraError ? (
                    <>
                      <AlertTriangle className="h-6 w-6 text-rose-300" />
                      <p className="mt-2 text-xs font-semibold text-white">{cameraError.title}</p>
                      <p className="mt-1 text-[11px] text-slate-400">{cameraError.message}</p>
                    </>
                  ) : (
                    <>
                      <Hand className="h-6 w-6 text-purple-300" />
                      <p className="mt-2 text-xs text-slate-400">
                        Start webcam to play with real finger gestures
                      </p>
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-3 p-4">
              {engineError && (
                <p className="rounded-lg border border-rose-400/30 bg-rose-500/10 p-2 text-[11px] text-rose-200">
                  {engineError}
                </p>
              )}

              {!isRunning ? (
                <button
                  type="button"
                  disabled={cameraStatus === 'requesting'}
                  onClick={() => void startCamera()}
                  className="btn-primary flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-white disabled:opacity-60"
                >
                  <Camera className="h-3.5 w-3.5" />
                  {cameraStatus === 'requesting' ? 'Starting…' : 'Start Camera'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopCamera}
                  className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-2.5 text-xs font-semibold text-rose-100 hover:bg-rose-500/25"
                >
                  <CameraOff className="h-3.5 w-3.5" />
                  Stop Camera
                </button>
              )}

              <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-400">Active Hand</span>
                  <span className="font-semibold text-cyan-200">
                    {gestureState.handDetected ? gestureState.activeHandedness : 'None'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Index Tip</span>
                  <span className="font-mono text-slate-200">
                    {gestureState.cursor
                      ? `(${gestureState.cursor.x.toFixed(2)}, ${gestureState.cursor.y.toFixed(2)})`
                      : '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Quality</span>
                  <span className="font-mono text-emerald-300">
                    {gestureState.handDetected ? `${gestureState.trackingQuality}%` : '—'}
                  </span>
                </div>
              </div>

              <p className="text-[11px] leading-relaxed text-slate-400">
                <strong className="text-slate-200">Privacy Notice:</strong> Video is processed
                locally in your browser only. Exiting gameplay automatically stops your camera.
              </p>
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
