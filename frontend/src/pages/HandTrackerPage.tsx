import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  Cpu,
  Eye,
  EyeOff,
  FlipHorizontal2,
  Gauge,
  Hand,
  Loader2,
  PauseCircle,
  Pointer,
  RefreshCw,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { GlassCard } from '../components/ui/GlassCard';
import { useHandTracking } from '../hooks/useHandTracking';
import { useSettings } from '../hooks/useSettings';
import { cameraService } from '../services/cameraService';
import { KEY_HAND_LANDMARKS, type CameraDeviceInfo, type CameraStatus, type HandEngineStatus, type HandGesture } from '../types';

function cameraBadge(status: CameraStatus) {
  switch (status) {
    case 'active':
      return { label: 'Active', className: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200' };
    case 'requesting':
      return { label: 'Requesting…', className: 'border-indigo-400/35 bg-indigo-500/15 text-indigo-200' };
    case 'denied':
      return { label: 'Permission Denied', className: 'border-rose-400/35 bg-rose-500/15 text-rose-200' };
    case 'unavailable':
      return { label: 'Unavailable', className: 'border-amber-400/35 bg-amber-500/15 text-amber-200' };
    case 'error':
      return { label: 'Error', className: 'border-rose-400/35 bg-rose-500/15 text-rose-200' };
    default:
      return { label: 'Idle', className: 'border-slate-500/35 bg-slate-500/15 text-slate-300' };
  }
}

function engineBadge(status: HandEngineStatus) {
  switch (status) {
    case 'ready':
      return { label: 'Tracking Ready', className: 'border-cyan-400/35 bg-cyan-500/15 text-cyan-200' };
    case 'loading':
      return { label: 'Loading Model…', className: 'border-purple-400/35 bg-purple-500/15 text-purple-200' };
    case 'error':
      return { label: 'Model Error', className: 'border-rose-400/35 bg-rose-500/15 text-rose-200' };
    default:
      return { label: 'Standby', className: 'border-slate-500/35 bg-slate-500/15 text-slate-300' };
  }
}

function gestureStyle(gesture: HandGesture): string {
  switch (gesture) {
    case 'PINCH':
      return 'border-emerald-400/50 bg-emerald-500/20 text-emerald-100';
    case 'POINT':
      return 'border-cyan-400/50 bg-cyan-500/20 text-cyan-100';
    case 'SWIPE_LEFT':
    case 'SWIPE_RIGHT':
    case 'SWIPE_UP':
    case 'SWIPE_DOWN':
      return 'border-fuchsia-400/50 bg-fuchsia-500/20 text-fuchsia-100';
    case 'OPEN_PALM':
      return 'border-amber-400/50 bg-amber-500/20 text-amber-100';
    case 'CLOSED_FIST':
      return 'border-rose-400/50 bg-rose-500/20 text-rose-100';
    default:
      return 'border-white/15 bg-white/[0.04] text-slate-300';
  }
}

export function HandTrackerPage() {
  const { settings, setSelectedCameraId, updateAccessibility } = useSettings();
  const [devices, setDevices] = useState<CameraDeviceInfo[]>([]);

  const {
    videoRef,
    canvasRef,
    cameraStatus,
    engineStatus,
    cameraError,
    engineError,
    gestureState,
    hands,
    metrics,
    isRunning,
    startCamera,
    stopCamera,
  } = useHandTracking({
    deviceId: settings.selectedCameraId || undefined,
    mirror: settings.accessibility.mirrorCamera,
    showSkeleton: settings.accessibility.showSkeletonGuide,
    colorblindSafe: settings.accessibility.colorblindSafe,
    sensitivity: settings.accessibility.movementSensitivity,
  });

  const refreshDevices = useCallback(async () => {
    try {
      setDevices(await cameraService.listVideoDevices());
    } catch {
      // Ignore silent enumeration failures
    }
  }, []);

  useEffect(() => {
    void refreshDevices();
  }, [refreshDevices, cameraStatus]);

  const camMeta = cameraBadge(cameraStatus);
  const engMeta = engineBadge(engineStatus);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-cyan-300">
            <Hand className="h-3.5 w-3.5" />
            Real-Time Hand &amp; Finger Tracking
          </div>
          <h2 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-white">
            Hand Tracker &amp; Gesture Lab
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
            Official MediaPipe Hand Landmarker detecting 21 landmarks per hand (Left &amp; Right)
            locally in your browser. Zero simulated landmarks or fake gestures.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!isRunning ? (
            <button
              type="button"
              disabled={cameraStatus === 'requesting'}
              onClick={() => void startCamera()}
              className="btn-primary inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {cameraStatus === 'requesting' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Camera className="h-4 w-4" />
              )}
              {cameraStatus === 'requesting' ? 'Starting Camera…' : 'Start Camera'}
            </button>
          ) : (
            <button
              type="button"
              onClick={stopCamera}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-500/20 px-5 py-2.5 text-sm font-semibold text-rose-100 transition hover:bg-rose-500/30"
            >
              <CameraOff className="h-4 w-4" />
              Stop Camera
            </button>
          )}
        </div>
      </div>

      {/* Telemetry Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <GlassCard padding="sm" className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Camera className="h-4 w-4 text-indigo-300" />
            Camera Status
          </div>
          <Badge className={camMeta.className}>{camMeta.label}</Badge>
        </GlassCard>

        <GlassCard padding="sm" className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Cpu className="h-4 w-4 text-purple-300" />
            Hand Model
          </div>
          <Badge className={engMeta.className}>{engMeta.label}</Badge>
        </GlassCard>

        <GlassCard padding="sm" className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Gauge className="h-4 w-4 text-cyan-300" />
            Estimated FPS
          </div>
          <span className="font-mono text-sm font-bold text-white">
            {isRunning && engineStatus === 'ready' ? `${metrics.fps} FPS` : '—'}
          </span>
        </GlassCard>

        <GlassCard padding="sm" className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Activity className="h-4 w-4 text-emerald-300" />
            Tracking Quality
          </div>
          <span className="font-mono text-sm font-bold text-white">
            {gestureState.handDetected ? `${gestureState.trackingQuality}%` : '—'}
          </span>
        </GlassCard>
      </div>

      {/* Main Split Stage */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-8">
          <GlassCard padding="none" className="overflow-hidden">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#080d1f]/80 px-4 py-3">
              <div className="flex items-center gap-2">
                <select
                  aria-label="Select camera"
                  value={settings.selectedCameraId}
                  disabled={isRunning}
                  onChange={(e) => setSelectedCameraId(e.target.value)}
                  className="max-w-[230px] rounded-lg border border-white/15 bg-[#0b1227] px-2.5 py-1.5 text-xs text-slate-100 focus:border-purple-400 focus:outline-none disabled:opacity-60"
                >
                  <option value="">Default Camera</option>
                  {devices.map((cam) => (
                    <option key={cam.deviceId || cam.label} value={cam.deviceId}>
                      {cam.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => void refreshDevices()}
                  aria-label="Refresh cameras"
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] text-slate-300 hover:bg-white/10"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-pressed={settings.accessibility.mirrorCamera}
                  onClick={() =>
                    updateAccessibility({ mirrorCamera: !settings.accessibility.mirrorCamera })
                  }
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                    settings.accessibility.mirrorCamera
                      ? 'border-purple-400/40 bg-purple-500/20 text-purple-100'
                      : 'border-white/10 bg-white/[0.03] text-slate-400'
                  }`}
                >
                  <FlipHorizontal2 className="h-3.5 w-3.5" />
                  Mirror
                </button>
                <button
                  type="button"
                  aria-pressed={settings.accessibility.showSkeletonGuide}
                  onClick={() =>
                    updateAccessibility({ showSkeletonGuide: !settings.accessibility.showSkeletonGuide })
                  }
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                    settings.accessibility.showSkeletonGuide
                      ? 'border-cyan-400/40 bg-cyan-500/20 text-cyan-100'
                      : 'border-white/10 bg-white/[0.03] text-slate-400'
                  }`}
                >
                  {settings.accessibility.showSkeletonGuide ? (
                    <Eye className="h-3.5 w-3.5" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5" />
                  )}
                  Landmarks
                </button>
                <Link
                  to="/settings"
                  className="inline-flex items-center rounded-lg border border-white/10 bg-white/[0.03] p-1.5 text-slate-300 hover:bg-white/10"
                  aria-label="Settings"
                >
                  <Settings className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {/* Video + Canvas Viewport */}
            <div className="relative aspect-video w-full overflow-hidden bg-[#040712]">
              <video
                ref={videoRef}
                playsInline
                muted
                className={`h-full w-full object-contain transition-opacity duration-200 ${
                  isRunning ? 'opacity-100' : 'opacity-0'
                } ${settings.accessibility.mirrorCamera ? '-scale-x-100' : ''}`}
              />
              <canvas
                ref={canvasRef}
                className="pointer-events-none absolute inset-0 h-full w-full"
              />

              {isRunning && engineStatus === 'ready' && (
                <div className="pointer-events-none absolute left-4 right-4 top-4 flex flex-wrap items-center justify-between gap-2">
                  <div
                    className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-semibold backdrop-blur-md ${
                      gestureState.handDetected
                        ? 'border-emerald-400/45 bg-emerald-500/20 text-emerald-100'
                        : 'border-amber-400/45 bg-amber-500/20 text-amber-100'
                    }`}
                  >
                    {gestureState.handDetected ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <Hand className="h-4 w-4" />
                    )}
                    <span>{gestureState.statusMessage}</span>
                    {gestureState.handDetected && (
                      <span className="rounded-full bg-black/30 px-2 py-0.5 text-[10px]">
                        {gestureState.handCount} hand{gestureState.handCount > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {hands.map((h, i) => (
                      <span
                        key={i}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md ${
                          h.handedness === 'Right'
                            ? 'border-cyan-400/40 bg-cyan-500/20 text-cyan-100'
                            : 'border-purple-400/40 bg-purple-500/20 text-purple-100'
                        }`}
                      >
                        {h.handedness} · {Math.round(h.score * 100)}%
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {isRunning && engineStatus === 'loading' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/70 px-6 text-center backdrop-blur-sm">
                  <Loader2 className="h-8 w-8 animate-spin text-purple-300" />
                  <h3 className="mt-3 font-display text-lg font-semibold text-white">
                    Loading MediaPipe Hand Landmarker…
                  </h3>
                  <p className="mt-1 max-w-md text-xs text-slate-300">
                    Fetching the official 21-landmark hand model locally into your browser.
                  </p>
                </div>
              )}

              {!isRunning && (
                <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-purple-400/25 bg-purple-500/10 text-purple-200">
                    {cameraError ? (
                      <AlertTriangle className="h-7 w-7 text-rose-300" />
                    ) : (
                      <Hand className="h-7 w-7" />
                    )}
                  </div>
                  <h3 className="mt-4 font-display text-xl font-bold text-white">
                    {cameraError ? cameraError.title : 'Ready to Track Your Hands'}
                  </h3>
                  <p className="mt-2 max-w-md text-sm text-slate-400">
                    {cameraError
                      ? cameraError.message
                      : 'Click Start Camera to enable real-time finger pointing, pinch clicks, swipes, open palm pause, and closed fist restart.'}
                  </p>
                  <button
                    type="button"
                    disabled={cameraStatus === 'requesting'}
                    onClick={() => void startCamera()}
                    className="btn-primary mt-6 inline-flex cursor-pointer items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                  >
                    <Camera className="h-4 w-4" />
                    {cameraError ? 'Retry Camera' : 'Start Camera'}
                  </button>
                </div>
              )}
            </div>
          </GlassCard>

          {engineError && (
            <GlassCard className="flex items-start gap-3 border-rose-400/35 bg-rose-500/[0.08]">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-300" />
              <div className="text-xs text-rose-100">
                <p className="font-semibold text-white">Hand Landmarker Error</p>
                <p className="mt-0.5">{engineError}</p>
              </div>
            </GlassCard>
          )}

          <GlassCard padding="sm" className="flex items-center gap-2.5 text-xs text-slate-300">
            <ShieldCheck className="h-4 w-4 shrink-0 text-cyan-300" />
            <span>
              <strong>Privacy Notice:</strong> Hand tracking runs locally in your browser via
              MediaPipe WebAssembly/WebGL. No webcam frames are recorded or uploaded.
            </span>
          </GlassCard>
        </div>

        {/* Right Telemetry Panel */}
        <div className="space-y-4 xl:col-span-4">
          <GlassCard>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
              Current Recognized Gesture
            </p>
            <div
              className={`mt-2.5 flex items-center justify-between rounded-2xl border px-4 py-3.5 transition ${gestureStyle(
                gestureState.currentGesture
              )}`}
            >
              <div className="flex items-center gap-2.5">
                <Sparkles className="h-5 w-5" />
                <span className="font-display text-2xl font-bold">
                  {gestureState.currentGesture}
                </span>
              </div>
              {gestureState.isPinching && (
                <Badge className="border-emerald-300/40 bg-emerald-400/20 text-[10px] text-white">
                  PINCH HELD
                </Badge>
              )}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <p className="text-[10px] uppercase text-slate-400">Pinch Ratio</p>
                <p className="mt-0.5 font-mono text-base font-bold text-white">
                  {gestureState.pinchRatio !== null ? gestureState.pinchRatio.toFixed(2) : '—'}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <p className="text-[10px] uppercase text-slate-400">Index Speed</p>
                <p className="mt-0.5 font-mono text-base font-bold text-white">
                  {gestureState.handDetected ? gestureState.cursorSpeed.toFixed(2) : '—'}
                </p>
              </div>
            </div>

            {/* Hold Progress Bars for Open Palm & Closed Fist */}
            <div className="mt-4 space-y-2.5 text-xs">
              <div>
                <div className="flex items-center justify-between text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <PauseCircle className="h-3.5 w-3.5 text-amber-300" />
                    Open Palm (Pause)
                  </span>
                  <span className="font-mono text-[10px]">
                    {Math.round(gestureState.openPalmHoldProgress * 100)}%
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-amber-400 transition-all duration-100"
                    style={{ width: `${Math.round(gestureState.openPalmHoldProgress * 100)}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <RotateCcw className="h-3.5 w-3.5 text-rose-300" />
                    Closed Fist (Restart)
                  </span>
                  <span className="font-mono text-[10px]">
                    {Math.round(gestureState.closedFistHoldProgress * 100)}%
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-rose-400 transition-all duration-100"
                    style={{ width: `${Math.round(gestureState.closedFistHoldProgress * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </GlassCard>

          {/* Finger Coordinates */}
          <GlassCard>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Pointer className="h-4 w-4 text-cyan-300" />
                <h3 className="font-display text-base font-semibold text-white">
                  Finger Coordinates
                </h3>
              </div>
              <span className="text-[11px] text-slate-400">21 Landmarks</span>
            </div>

            <div className="mt-3 space-y-2">
              {KEY_HAND_LANDMARKS.map(({ key, label, index }) => {
                const pt = gestureState.fingers[key];
                const ext =
                  key === 'thumbTip'
                    ? gestureState.extended.thumb
                    : key === 'indexTip'
                      ? gestureState.extended.index
                      : key === 'middleTip'
                        ? gestureState.extended.middle
                        : key === 'ringTip'
                          ? gestureState.extended.ring
                          : key === 'pinkyTip'
                            ? gestureState.extended.pinky
                            : null;

                return (
                  <div
                    key={key}
                    className="flex items-center justify-between rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      {ext === null ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-indigo-300" />
                      ) : ext ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 text-slate-500" />
                      )}
                      <div>
                        <span className="font-medium text-slate-100">{label}</span>
                        <span className="ml-1.5 text-[10px] text-slate-500">#{index}</span>
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-cyan-200">
                      {pt ? `(${pt.x.toFixed(2)}, ${pt.y.toFixed(2)})` : '—'}
                    </span>
                  </div>
                );
              })}
            </div>

            <Link
              to="/play/finger-pop"
              className="btn-primary mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white"
            >
              Launch Finger Pop Challenge
            </Link>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
