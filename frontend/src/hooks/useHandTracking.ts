import { useCallback, useEffect, useRef, useState } from 'react';
import { cameraService, type CameraErrorInfo } from '../services/cameraService';
import { handGestureRecognizer } from '../services/handGestureRecognition';
import { handLandmarkRenderer } from '../services/handLandmarkRenderer';
import { handTrackingService } from '../services/handTrackingService';
import type {
  DetectedHand,
  GestureThresholds,
  HandEngineStatus,
  HandGestureState,
  HandTrackingMetrics,
} from '../types/handTrackingTypes';
import type { CameraStatus } from '../types';

export interface UseHandTrackingOptions {
  deviceId?: string;
  mirror: boolean;
  showSkeleton: boolean;
  colorblindSafe: boolean;
  sensitivity?: 'low' | 'balanced' | 'high';
}

const UI_UPDATE_INTERVAL_MS = 65; // Responsive ~15 Hz React state refresh while Canvas stays real-time
const MIN_IDLE_INTERVAL_MS = 22; // ~45 FPS cap for snappy cursor feel

const INITIAL_METRICS: HandTrackingMetrics = {
  fps: 0,
  inferenceTimeMs: 0,
  skippedFrames: 0,
  delegate: null,
};

function getThresholdsForSensitivity(
  sensitivity: 'low' | 'balanced' | 'high'
): Partial<GestureThresholds> {
  if (sensitivity === 'high') {
    return {
      pinchEnterRatio: 0.4,
      pinchReleaseRatio: 0.54,
      swipeVelocityThreshold: 1.25,
    };
  }
  if (sensitivity === 'low') {
    return {
      pinchEnterRatio: 0.28,
      pinchReleaseRatio: 0.42,
      swipeVelocityThreshold: 1.95,
    };
  }
  return {
    pinchEnterRatio: 0.34,
    pinchReleaseRatio: 0.48,
    swipeVelocityThreshold: 1.55,
  };
}

export function useHandTracking(options: UseHandTrackingOptions) {
  const {
    deviceId,
    mirror,
    showSkeleton,
    colorblindSafe,
    sensitivity = 'balanced',
  } = options;

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const rafIdRef = useRef<number | null>(null);
  const runIdRef = useRef(0);
  const isTrackingRef = useRef(false);
  const lastVideoTimeRef = useRef(-1);
  const lastInferenceAtRef = useRef(0);
  const lastUiUpdateAtRef = useRef(0);
  const smoothedFpsRef = useRef(0);
  const smoothedInfRef = useRef(0);
  const skippedRef = useRef(0);

  const renderOptsRef = useRef({ mirror, showSkeleton, colorblindSafe });
  useEffect(() => {
    renderOptsRef.current = { mirror, showSkeleton, colorblindSafe };
    handGestureRecognizer.setMirror(mirror);
  }, [mirror, showSkeleton, colorblindSafe]);

  useEffect(() => {
    handGestureRecognizer.configure(getThresholdsForSensitivity(sensitivity), mirror);
  }, [sensitivity, mirror]);

  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('idle');
  const [engineStatus, setEngineStatus] = useState<HandEngineStatus>('not_initialized');
  const [cameraError, setCameraError] = useState<CameraErrorInfo | null>(null);
  const [engineError, setEngineError] = useState<string | null>(null);
  const [gestureState, setGestureState] = useState<HandGestureState>(() =>
    handGestureRecognizer.getEmptyState()
  );
  const [hands, setHands] = useState<DetectedHand[]>([]);
  const [metrics, setMetrics] = useState<HandTrackingMetrics>(INITIAL_METRICS);
  const [isRunning, setIsRunning] = useState(false);

  // Instant frame subscriber for Phaser games (avoids React render lag!)
  const listenerRef = useRef<((state: HandGestureState) => void) | null>(null);
  const setGestureListener = useCallback((cb: ((state: HandGestureState) => void) | null) => {
    listenerRef.current = cb;
  }, []);

  const stopLoop = useCallback(() => {
    isTrackingRef.current = false;
    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
  }, []);

  const stopCamera = useCallback(() => {
    runIdRef.current += 1;
    stopLoop();
    cameraService.detachFromVideo(videoRef.current);
    cameraService.stopStream();
    handLandmarkRenderer.clear(canvasRef.current);
    handGestureRecognizer.reset();

    lastVideoTimeRef.current = -1;
    lastInferenceAtRef.current = 0;
    lastUiUpdateAtRef.current = 0;
    smoothedFpsRef.current = 0;
    smoothedInfRef.current = 0;
    skippedRef.current = 0;

    setIsRunning(false);
    setCameraStatus((prev) =>
      prev === 'denied' || prev === 'unavailable' || prev === 'error' ? prev : 'idle'
    );
    setHands([]);
    setMetrics(INITIAL_METRICS);
    setGestureState(handGestureRecognizer.getEmptyState());
  }, [stopLoop]);

  const runLoop = useCallback(() => {
    const tick = (now: number) => {
      if (!isTrackingRef.current) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (
        video &&
        canvas &&
        video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
        video.videoWidth > 0 &&
        video.videoHeight > 0 &&
        handTrackingService.getStatus() === 'ready'
      ) {
        if (video.currentTime === lastVideoTimeRef.current) {
          rafIdRef.current = window.requestAnimationFrame(tick);
          return;
        }

        const avgInf = smoothedInfRef.current;
        const adaptiveMin =
          avgInf > 30
            ? Math.max(MIN_IDLE_INTERVAL_MS, avgInf * 1.6)
            : avgInf > 14
              ? Math.max(MIN_IDLE_INTERVAL_MS, avgInf * 1.3)
              : MIN_IDLE_INTERVAL_MS;

        if (lastInferenceAtRef.current > 0 && now - lastInferenceAtRef.current < adaptiveMin) {
          skippedRef.current += 1;
          rafIdRef.current = window.requestAnimationFrame(tick);
          return;
        }

        lastVideoTimeRef.current = video.currentTime;
        const prevAt = lastInferenceAtRef.current;
        lastInferenceAtRef.current = now;

        try {
          const opts = renderOptsRef.current;
          const result = handTrackingService.detectFrame(video, now, opts.mirror);
          if (result) {
            const nextGesture = handGestureRecognizer.evaluate(result.hands, now);
            listenerRef.current?.(nextGesture);

            handLandmarkRenderer.render(canvas, video, result.hands, {
              mirror: opts.mirror,
              showSkeleton: opts.showSkeleton,
              colorblindSafe: opts.colorblindSafe,
              isPinching: nextGesture.isPinching,
              currentGesture: nextGesture.currentGesture,
            });

            if (prevAt > 0) {
              const instantFps = 1000 / Math.max(1, now - prevAt);
              smoothedFpsRef.current =
                smoothedFpsRef.current === 0
                  ? instantFps
                  : smoothedFpsRef.current * 0.78 + instantFps * 0.22;
            }
            smoothedInfRef.current =
              smoothedInfRef.current === 0
                ? result.inferenceTimeMs
                : smoothedInfRef.current * 0.75 + result.inferenceTimeMs * 0.25;

            const urgent =
              nextGesture.triggeredEvent !== null ||
              nextGesture.pauseTriggered ||
              nextGesture.restartTriggered;

            if (urgent || now - lastUiUpdateAtRef.current >= UI_UPDATE_INTERVAL_MS) {
              lastUiUpdateAtRef.current = now;
              setGestureState(nextGesture);
              setHands(result.hands);
              setMetrics({
                fps: Math.round(smoothedFpsRef.current),
                inferenceTimeMs: Math.round(smoothedInfRef.current * 10) / 10,
                skippedFrames: skippedRef.current,
                delegate: handTrackingService.getDelegate(),
              });
            }
          }
        } catch (err) {
          setEngineError(
            err instanceof Error ? err.message : 'Hand tracking inference error.'
          );
          setEngineStatus('error');
          stopLoop();
          return;
        }
      }

      rafIdRef.current = window.requestAnimationFrame(tick);
    };

    rafIdRef.current = window.requestAnimationFrame(tick);
  }, [stopLoop]);

  const startCamera = useCallback(async () => {
    const activeRunId = ++runIdRef.current;
    stopLoop();
    handLandmarkRenderer.clear(canvasRef.current);
    handGestureRecognizer.reset();

    setCameraError(null);
    setEngineError(null);
    setCameraStatus('requesting');
    setGestureState(handGestureRecognizer.getEmptyState());
    setMetrics(INITIAL_METRICS);

    if (!cameraService.canCaptureVideo()) {
      const errInfo = cameraService.mapError(new Error('Camera API unavailable.'));
      setCameraStatus(errInfo.status);
      setCameraError(errInfo);
      return;
    }

    let stream: MediaStream;
    try {
      stream = await cameraService.startStream({
        deviceId: deviceId || undefined,
        width: 1280,
        height: 720,
        facingMode: 'user',
      });
    } catch (error) {
      if (runIdRef.current !== activeRunId) return;
      const errInfo = cameraService.mapError(error);
      setCameraStatus(errInfo.status);
      setCameraError(errInfo);
      setIsRunning(false);
      return;
    }

    if (runIdRef.current !== activeRunId) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }

    const video = videoRef.current;
    if (!video) {
      stream.getTracks().forEach((t) => t.stop());
      setCameraStatus('error');
      return;
    }

    try {
      await cameraService.attachToVideo(video, stream);
    } catch (error) {
      if (runIdRef.current !== activeRunId) return;
      cameraService.stopStream();
      const errInfo = cameraService.mapError(error);
      setCameraStatus(errInfo.status);
      setCameraError(errInfo);
      return;
    }

    if (runIdRef.current !== activeRunId) {
      cameraService.detachFromVideo(video);
      cameraService.stopStream();
      return;
    }

    const track = stream.getVideoTracks()[0];
    if (track) {
      track.addEventListener('ended', () => {
        if (runIdRef.current === activeRunId) {
          setCameraError({
            status: 'unavailable',
            title: 'Camera Disconnected',
            message: 'Webcam stream ended unexpectedly. Reconnect and click Start Camera.',
          });
          setCameraStatus('unavailable');
          stopLoop();
          setIsRunning(false);
          handLandmarkRenderer.clear(canvasRef.current);
        }
      });
    }

    setCameraStatus('active');
    setIsRunning(true);

    if (handTrackingService.getStatus() !== 'ready') {
      setEngineStatus('loading');
      try {
        await handTrackingService.initialize({ numHands: 2 });
      } catch (error) {
        if (runIdRef.current !== activeRunId) return;
        setEngineError(
          error instanceof Error
            ? error.message
            : 'Unable to load MediaPipe Hand Landmarker model.'
        );
        setEngineStatus('error');
        return;
      }
    }

    if (runIdRef.current !== activeRunId) return;

    setEngineStatus('ready');
    setMetrics((prev) => ({ ...prev, delegate: handTrackingService.getDelegate() }));

    isTrackingRef.current = true;
    lastVideoTimeRef.current = -1;
    lastInferenceAtRef.current = 0;
    lastUiUpdateAtRef.current = 0;
    smoothedFpsRef.current = 0;
    smoothedInfRef.current = 0;
    skippedRef.current = 0;

    runLoop();
  }, [deviceId, runLoop, stopLoop]);

  useEffect(() => {
    const onVis = () => {
      if (document.hidden && isTrackingRef.current) stopCamera();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [stopCamera]);

  useEffect(() => {
    return () => {
      stopCamera();
      handTrackingService.dispose();
    };
  }, [stopCamera]);

  return {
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
    setGestureListener,
  };
}
