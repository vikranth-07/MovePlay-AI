import { useCallback, useEffect, useState } from 'react';
import type { AccessibilitySettings, AppSettings, DifficultyLevel, SoundSettings } from '../types';

const STORAGE_KEY = 'moveplay_ai_settings_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  selectedCameraId: '',
  difficulty: 'medium',
  sound: {
    muted: false,
    masterVolume: 75,
    sfxEnabled: true,
    voiceCuesEnabled: true,
  },
  accessibility: {
    reducedMotion: false,
    highContrast: false,
    largeText: false,
    mirrorCamera: true,
    colorblindSafe: false,
    showSkeletonGuide: true,
    seatedMode: false,
    movementSensitivity: 'balanced',
  },
};

function loadInitialSettings(): AppSettings {
  if (typeof window === 'undefined') {
    return DEFAULT_SETTINGS;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      selectedCameraId:
        typeof parsed.selectedCameraId === 'string'
          ? parsed.selectedCameraId
          : DEFAULT_SETTINGS.selectedCameraId,
      difficulty:
        parsed.difficulty === 'easy' ||
        parsed.difficulty === 'medium' ||
        parsed.difficulty === 'hard'
          ? parsed.difficulty
          : DEFAULT_SETTINGS.difficulty,
      sound: {
        ...DEFAULT_SETTINGS.sound,
        ...(parsed.sound ?? {}),
      },
      accessibility: {
        ...DEFAULT_SETTINGS.accessibility,
        ...(parsed.accessibility ?? {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function applyAccessibilityClasses(accessibility: AccessibilitySettings): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('a11y-reduced-motion', accessibility.reducedMotion);
  root.classList.toggle('a11y-high-contrast', accessibility.highContrast);
  root.classList.toggle('a11y-large-text', accessibility.largeText);
}

export function useSettings() {
  const [settings, setSettings] = useState<AppSettings>(loadInitialSettings);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota or private browsing errors cleanly
    }
    applyAccessibilityClasses(settings.accessibility);
  }, [settings]);

  const setSelectedCameraId = useCallback((cameraId: string) => {
    setSettings((prev) => ({ ...prev, selectedCameraId: cameraId }));
  }, []);

  const setDifficulty = useCallback((difficulty: DifficultyLevel) => {
    setSettings((prev) => ({ ...prev, difficulty }));
  }, []);

  const updateSound = useCallback((patch: Partial<SoundSettings>) => {
    setSettings((prev) => ({
      ...prev,
      sound: { ...prev.sound, ...patch },
    }));
  }, []);

  const updateAccessibility = useCallback((patch: Partial<AccessibilitySettings>) => {
    setSettings((prev) => ({
      ...prev,
      accessibility: { ...prev.accessibility, ...patch },
    }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  return {
    settings,
    setSelectedCameraId,
    setDifficulty,
    updateSound,
    updateAccessibility,
    resetSettings,
  };
}
