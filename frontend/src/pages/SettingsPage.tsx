import { useCallback, useEffect, useState } from 'react';
import {
  Accessibility,
  Camera,
  Check,
  Gauge,
  RefreshCw,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GlassCard } from '../components/ui/GlassCard';
import { ToggleSwitch } from '../components/ui/ToggleSwitch';
import { useSettings } from '../hooks/useSettings';
import { cameraService } from '../services/cameraService';
import type { CameraDeviceInfo, DifficultyLevel } from '../types';

const difficultyOptions: Array<{
  value: DifficultyLevel;
  label: string;
  description: string;
}> = [
  {
    value: 'easy',
    label: 'Easy',
    description: 'Generous reaction windows and lower movement thresholds for beginners.',
  },
  {
    value: 'medium',
    label: 'Medium',
    description: 'Balanced pace and standard depth/reach thresholds for most players.',
  },
  {
    value: 'hard',
    label: 'Hard',
    description: 'Faster waves and stricter pose form thresholds for a workout challenge.',
  },
];

export function SettingsPage() {
  const {
    settings,
    setSelectedCameraId,
    setDifficulty,
    updateSound,
    updateAccessibility,
    resetSettings,
  } = useSettings();

  const [cameras, setCameras] = useState<CameraDeviceInfo[]>([]);
  const [cameraStatus, setCameraStatus] = useState<string>(
    'Click refresh to detect video devices available in your browser.'
  );
  const [loadingCameras, setLoadingCameras] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  const loadCameras = useCallback(async (requestAccess = false) => {
    setLoadingCameras(true);
    try {
      if (!cameraService.isSupported()) {
        setCameras([]);
        setCameraStatus('MediaDevices API is not supported in this browser.');
        return;
      }

      if (requestAccess) {
        const perm = await cameraService.requestPermission();
        if (perm === 'denied') {
          setCameraStatus('Camera permission was denied. Allow access in browser settings.');
          return;
        }
      }

      const devices = await cameraService.listVideoDevices();
      setCameras(devices);

      if (devices.length === 0) {
        setCameraStatus('No webcam devices detected on this system.');
      } else {
        setCameraStatus(`Detected ${devices.length} video input device(s).`);
      }
    } catch (error) {
      setCameraStatus(
        error instanceof Error
          ? error.message
          : 'Unable to enumerate camera devices.'
      );
    } finally {
      setLoadingCameras(false);
    }
  }, []);

  useEffect(() => {
    void loadCameras(false);
  }, [loadCameras]);

  const showSavedFeedback = () => {
    setSavedBanner(true);
    window.setTimeout(() => setSavedBanner(false), 1800);
  };

  const handleReset = () => {
    resetSettings();
    showSavedFeedback();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-display text-3xl font-bold tracking-tight text-white">
            Settings &amp; Preferences
          </h2>
          <p className="mt-1.5 text-sm text-slate-400">
            All preferences are saved automatically in your browser&apos;s local storage.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {savedBanner && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-200">
              <Check className="h-3.5 w-3.5" />
              Reset applied
            </span>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-purple-400/40 hover:bg-white/[0.08]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset to Defaults
          </button>
        </div>
      </div>

      {/* Camera Selection */}
      <GlassCard>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-400/25 bg-indigo-500/15 text-indigo-200">
              <Camera className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-lg font-semibold text-white">
                Camera Selection
              </h3>
              <p className="text-xs text-slate-400">
                Uses your browser&apos;s real MediaDevices list (no mock webcams)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={loadingCameras}
              onClick={() => void loadCameras(false)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingCameras ? 'animate-spin' : ''}`} />
              Refresh Devices
            </button>
            <button
              type="button"
              disabled={loadingCameras}
              onClick={() => void loadCameras(true)}
              className="btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              Unlock Camera Labels
            </button>
          </div>
        </div>

        <div className="mt-5">
          <label
            htmlFor="camera-select"
            className="block text-xs font-medium uppercase tracking-wider text-slate-400"
          >
            Active Video Input
          </label>
          <select
            id="camera-select"
            value={settings.selectedCameraId}
            onChange={(event) => setSelectedCameraId(event.target.value)}
            disabled={cameras.length === 0}
            className="mt-2 w-full rounded-xl border border-white/15 bg-[#0b1227] px-4 py-2.5 text-sm text-white transition focus:border-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-500/30 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {cameras.length === 0 ? (
              <option value="">No camera devices available</option>
            ) : (
              <>
                <option value="">Browser Default Camera</option>
                {cameras.map((cam) => (
                  <option key={cam.deviceId || cam.label} value={cam.deviceId}>
                    {cam.label}
                  </option>
                ))}
              </>
            )}
          </select>
          <p className="mt-2 text-xs text-slate-400">{cameraStatus}</p>
        </div>
      </GlassCard>

      {/* Difficulty Settings */}
      <GlassCard>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-purple-400/25 bg-purple-500/15 text-purple-200">
            <Gauge className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-lg font-semibold text-white">
              Difficulty Settings
            </h3>
            <p className="text-xs text-slate-400">
              Adjust default game pacing and motion detection sensitivity
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
          {difficultyOptions.map((option) => {
            const selected = settings.difficulty === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                onClick={() => setDifficulty(option.value)}
                className={`cursor-pointer rounded-2xl border p-4 text-left transition ${
                  selected
                    ? 'border-purple-400/60 bg-gradient-to-br from-indigo-500/20 to-purple-500/20 shadow-md shadow-purple-500/15'
                    : 'border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.05]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-base font-bold text-white">
                    {option.label}
                  </span>
                  <span
                    className={`h-4 w-4 rounded-full border-2 ${
                      selected
                        ? 'border-purple-300 bg-purple-400'
                        : 'border-slate-500 bg-transparent'
                    }`}
                  />
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  {option.description}
                </p>
              </button>
            );
          })}
        </div>
      </GlassCard>

      {/* Sound & Accessibility Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <GlassCard>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-500/15 text-cyan-200">
              {settings.sound.muted ? (
                <VolumeX className="h-5 w-5" />
              ) : (
                <Volume2 className="h-5 w-5" />
              )}
            </div>
            <div>
              <h3 className="font-display text-lg font-semibold text-white">
                Sound Settings
              </h3>
              <p className="text-xs text-slate-400">
                Configure audio cues and effects for future gameplay
              </p>
            </div>
          </div>

          <div className="mt-4 divide-y divide-white/10">
            <ToggleSwitch
              id="sound-mute"
              label="Mute All Audio"
              description="Temporarily silence all sound effects and voice prompts."
              checked={settings.sound.muted}
              onChange={(checked) => updateSound({ muted: checked })}
            />

            <div className="py-4">
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="master-volume" className="font-medium text-slate-100">
                  Master Volume
                </label>
                <span className="font-mono text-xs text-purple-300">
                  {settings.sound.muted ? 'Muted' : `${settings.sound.masterVolume}%`}
                </span>
              </div>
              <input
                id="master-volume"
                type="range"
                min={0}
                max={100}
                disabled={settings.sound.muted}
                value={settings.sound.masterVolume}
                onChange={(event) =>
                  updateSound({ masterVolume: Number(event.target.value) })
                }
                className="mt-2.5 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-800 accent-purple-500 disabled:cursor-not-allowed disabled:opacity-40"
              />
            </div>

            <ToggleSwitch
              id="sound-sfx"
              label="Sound Effects"
              description="Play hit, jump, combo, and countdown chimes."
              checked={settings.sound.sfxEnabled}
              disabled={settings.sound.muted}
              onChange={(checked) => updateSound({ sfxEnabled: checked })}
            />

            <ToggleSwitch
              id="sound-voice"
              label="Voice Coaching Cues"
              description="Spoken guidance for posture and countdowns."
              checked={settings.sound.voiceCuesEnabled}
              disabled={settings.sound.muted}
              onChange={(checked) => updateSound({ voiceCuesEnabled: checked })}
            />
          </div>
        </GlassCard>

        <GlassCard>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/25 bg-emerald-500/15 text-emerald-200">
              <Accessibility className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-lg font-semibold text-white">
                Accessibility Options
              </h3>
              <p className="text-xs text-slate-400">
                Visual and comfort toggles applied immediately across the UI
              </p>
            </div>
          </div>

          <div className="mt-4 divide-y divide-white/10">
            <ToggleSwitch
              id="a11y-reduced-motion"
              label="Reduced Motion"
              description="Minimizes animations, floating effects, and page transitions."
              checked={settings.accessibility.reducedMotion}
              onChange={(checked) => updateAccessibility({ reducedMotion: checked })}
            />
            <ToggleSwitch
              id="a11y-high-contrast"
              label="High Contrast UI"
              description="Strengthens card borders and background contrast."
              checked={settings.accessibility.highContrast}
              onChange={(checked) => updateAccessibility({ highContrast: checked })}
            />
            <ToggleSwitch
              id="a11y-large-text"
              label="Larger Text"
              description="Increases base typography scale for improved readability."
              checked={settings.accessibility.largeText}
              onChange={(checked) => updateAccessibility({ largeText: checked })}
            />
            <ToggleSwitch
              id="a11y-mirror-camera"
              label="Mirror Camera Preview"
              description="Horizontally flip your webcam view during future calibration."
              checked={settings.accessibility.mirrorCamera}
              onChange={(checked) => updateAccessibility({ mirrorCamera: checked })}
            />
            <ToggleSwitch
              id="a11y-colorblind"
              label="Colorblind-Safe Indicators"
              description="Use distinct shapes and labels alongside color cues in games."
              checked={settings.accessibility.colorblindSafe}
              onChange={(checked) => updateAccessibility({ colorblindSafe: checked })}
            />
            <ToggleSwitch
              id="a11y-skeleton"
              label="Show Pose Guide Overlay"
              description="Display body alignment guides during gameplay."
              checked={settings.accessibility.showSkeletonGuide}
              onChange={(checked) => updateAccessibility({ showSkeletonGuide: checked })}
            />
            <ToggleSwitch
              id="a11y-seated-mode"
              label="Seated / Reduced-Movement Mode"
              description="Uses gentler upper-body lean and smaller lift thresholds so games can be played seated."
              checked={settings.accessibility.seatedMode}
              onChange={(checked) => updateAccessibility({ seatedMode: checked })}
            />
            <div className="py-4">
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="a11y-sensitivity" className="font-medium text-slate-100">
                  Movement Sensitivity
                </label>
                <span className="font-mono text-xs capitalize text-purple-300">
                  {settings.accessibility.movementSensitivity}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                Scales jump, squat, and side-lean thresholds across all games.
              </p>
              <div id="a11y-sensitivity" className="mt-2.5 grid grid-cols-3 gap-2">
                {(['low', 'balanced', 'high'] as const).map((level) => (
                  <button
                    key={level}
                    type="button"
                    aria-pressed={settings.accessibility.movementSensitivity === level}
                    onClick={() => updateAccessibility({ movementSensitivity: level })}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold capitalize transition ${
                      settings.accessibility.movementSensitivity === level
                        ? 'border-purple-400/60 bg-purple-500/25 text-white'
                        : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
