import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Compass,
  Lightbulb,
  Move,
  ShieldCheck,
  Sun,
  XCircle,
} from 'lucide-react';
import { PositioningDiagram } from '../components/games/PositioningDiagram';
import { Badge } from '../components/ui/Badge';
import { GlassCard } from '../components/ui/GlassCard';
import { cameraService } from '../services/cameraService';
import type { CameraPermissionState } from '../types';

const supportedMovements = [
  {
    name: 'Jump',
    usedIn: 'Motion Runner',
    tip: 'Jump lightly off both feet so your hips and shoulders lift cleanly above baseline.',
  },
  {
    name: 'Squat',
    usedIn: 'Squat Challenge',
    tip: 'Keep your chest upright and bend knees smoothly while keeping both ankles visible.',
  },
  {
    name: 'Arm Raise & Reach',
    usedIn: 'Target Catcher',
    tip: 'Extend arms outward and upward at a comfortable pace to reach target zones.',
  },
  {
    name: 'Side Lean',
    usedIn: 'Motion Runner · Balance',
    tip: 'Shift your torso left or right while keeping your head centered inside the frame.',
  },
  {
    name: 'Run in Place',
    usedIn: 'Motion Runner',
    tip: 'Lift knees rhythmically at a steady pace on a non-slip floor surface.',
  },
  {
    name: 'Balance Hold',
    usedIn: 'Balance Challenge',
    tip: 'Focus on a fixed point ahead and keep shoulders level inside the stability ring.',
  },
];

const beginnerSteps = [
  'Set your laptop or webcam on a stable surface roughly at chest height.',
  'Step back 6–8 feet (2–2.5 meters) until your head and feet are both visible.',
  'Face a light source (like a window or lamp) rather than standing in front of bright backlight.',
  'Wear comfortable clothing that contrasts with the wall behind you for clearer pose tracking.',
  'Clear furniture, cables, and rugs within arm’s reach on both sides.',
  'Take a brief warm-up stretch before starting higher-intensity games.',
];

export function InstructionsPage() {
  const [permissionState, setPermissionState] = useState<CameraPermissionState | null>(null);
  const [checking, setChecking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleCheckPermission = async () => {
    setChecking(true);
    setErrorMsg(null);
    try {
      const state = await cameraService.getPermissionState();
      setPermissionState(state);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to query camera permission.');
    } finally {
      setChecking(false);
    }
  };

  const handleRequestPermission = async () => {
    setChecking(true);
    setErrorMsg(null);
    try {
      const state = await cameraService.requestPermission();
      setPermissionState(state);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Camera request failed. Verify a webcam is connected.'
      );
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-cyan-300">
          <Compass className="h-3.5 w-3.5" />
          Instructions &amp; Setup Guide
        </div>
        <h2 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-white">
          Prepare Your Space for Motion Gaming
        </h2>
        <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
          Follow these beginner-friendly guidelines to get reliable webcam tracking and a safe,
          comfortable play area.
        </p>
      </div>

      {/* Section 1: Webcam Permissions */}
      <GlassCard>
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
          <div className="max-w-2xl space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-400/25 bg-indigo-500/15 text-indigo-200">
                <Camera className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-xl font-semibold text-white">
                  1. Webcam Permissions
                </h3>
                <p className="text-xs text-slate-400">
                  Real browser permission flow — zero video leaves your device
                </p>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-slate-300">
              When gameplay launches in Phase 2+, your browser will ask to allow webcam access.
              Click <span className="font-semibold text-white">Allow</span> in the address bar
              prompt. MovePlay AI processes frames locally in your browser memory and never
              uploads or records video streams.
            </p>

            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-400/20 bg-emerald-500/[0.06] p-3 text-xs text-emerald-100/90">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
              <span>
                You can revoke camera access anytime through your browser&apos;s site settings.
                If access is blocked, click the camera/lock icon in your address bar to re-enable.
              </span>
            </div>
          </div>

          <div className="w-full shrink-0 rounded-2xl border border-white/10 bg-white/[0.03] p-4 lg:w-72">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Browser Permission Check
            </p>
            <div className="mt-3">
              {permissionState === null ? (
                <p className="text-xs text-slate-400">
                  Click below to query your real browser camera permission status.
                </p>
              ) : (
                <div className="flex items-center gap-2">
                  {permissionState === 'granted' ? (
                    <Badge className="border-emerald-400/35 bg-emerald-500/15 text-emerald-200">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Granted
                    </Badge>
                  ) : permissionState === 'denied' ? (
                    <Badge className="border-rose-400/35 bg-rose-500/15 text-rose-200">
                      <XCircle className="h-3.5 w-3.5" />
                      Blocked / Denied
                    </Badge>
                  ) : (
                    <Badge className="border-amber-400/35 bg-amber-500/15 text-amber-200">
                      Status: {permissionState}
                    </Badge>
                  )}
                </div>
              )}

              {errorMsg && (
                <p className="mt-2 text-xs text-rose-300">{errorMsg}</p>
              )}
            </div>

            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                disabled={checking}
                onClick={handleCheckPermission}
                className="w-full cursor-pointer rounded-xl border border-white/15 bg-white/[0.05] px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/10 disabled:opacity-50"
              >
                {checking ? 'Checking…' : 'Check Current Status'}
              </button>
              <button
                type="button"
                disabled={checking}
                onClick={handleRequestPermission}
                className="btn-primary w-full cursor-pointer rounded-xl px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                Test Camera Permission
              </button>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Section 2: Body Positioning */}
      <GlassCard>
        <div className="mb-5 flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-purple-400/25 bg-purple-500/15 text-purple-200">
            <Sun className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-xl font-semibold text-white">
              2. Body Positioning &amp; Lighting
            </h3>
            <p className="text-xs text-slate-400">
              Proper framing improves pose landmark stability across all games
            </p>
          </div>
        </div>

        <PositioningDiagram />

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            {
              title: 'Distance',
              body: 'Stand 6–8 ft back so shoulders, hips, knees, and ankles stay inside the frame.',
            },
            {
              title: 'Lighting',
              body: 'Use even front lighting. Avoid sitting directly in front of bright windows.',
            },
            {
              title: 'Camera Angle',
              body: 'Keep your lens level and centered at roughly chest height without tilting.',
            },
          ].map((tip) => (
            <div
              key={tip.title}
              className="rounded-xl border border-white/10 bg-white/[0.03] p-4"
            >
              <h4 className="text-sm font-semibold text-white">{tip.title}</h4>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">{tip.body}</p>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* Section 3: Supported Movements */}
      <section>
        <div className="mb-5 flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-500/15 text-cyan-200">
            <Move className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-xl font-semibold text-white">
              3. Supported Movements
            </h3>
            <p className="text-xs text-slate-400">
              Core body actions mapped across MovePlay AI games
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {supportedMovements.map((move) => (
            <GlassCard key={move.name} hover padding="sm" className="p-5">
              <div className="flex items-start justify-between gap-2">
                <h4 className="font-display text-base font-bold text-white">{move.name}</h4>
                <Badge className="border-purple-400/25 bg-purple-500/10 text-[10px] text-purple-200">
                  {move.usedIn}
                </Badge>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-slate-400">{move.tip}</p>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* Section 4: Beginner Checklist */}
      <GlassCard>
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/25 bg-emerald-500/15 text-emerald-200">
            <Lightbulb className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-xl font-semibold text-white">
              4. Beginner-Friendly Checklist
            </h3>
            <p className="text-xs text-slate-400">
              Quick steps before your first session
            </p>
          </div>
        </div>

        <ol className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
          {beginnerSteps.map((step, index) => (
            <li
              key={step}
              className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-purple-500 text-xs font-bold text-white">
                {index + 1}
              </span>
              <span className="text-xs leading-relaxed text-slate-300">{step}</span>
            </li>
          ))}
        </ol>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <Link
            to="/settings"
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/10"
          >
            Configure Camera &amp; Accessibility
          </Link>
          <Link
            to="/hand-tracker"
            className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
          >
            Test Hand Tracker
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </GlassCard>
    </div>
  );
}
