import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import type {
  DetectedHand,
  HandDetectionResult,
  HandEngineStatus,
  HandednessLabel,
} from '../types/handTrackingTypes';

const MEDIAPIPE_WASM_CDN =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm';

const DEFAULT_HAND_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

export interface HandTrackingEngineOptions {
  wasmBaseUrl?: string;
  modelAssetPath?: string;
  numHands?: number;
  minHandDetectionConfidence?: number;
  minHandPresenceConfidence?: number;
  minTrackingConfidence?: number;
}

/**
 * Official MediaPipe Tasks Vision Hand Landmarker service.
 * Tracks up to 2 real hands (Left & Right, 21 landmarks each) locally in the browser.
 * Never simulates hand landmarks or gestures.
 */
class HandTrackingService {
  private landmarker: HandLandmarker | null = null;
  private status: HandEngineStatus = 'not_initialized';
  private activeDelegate: 'GPU' | 'CPU' | null = null;
  private initPromise: Promise<void> | null = null;
  private lastTimestampMs = -1;
  private lastError: string | null = null;

  public getStatus(): HandEngineStatus {
    return this.status;
  }

  public getDelegate(): 'GPU' | 'CPU' | null {
    return this.activeDelegate;
  }

  public getLastError(): string | null {
    return this.lastError;
  }

  public async initialize(options: HandTrackingEngineOptions = {}): Promise<void> {
    if (this.status === 'ready' && this.landmarker) return;
    if (this.initPromise) return this.initPromise;

    this.status = 'loading';
    this.lastError = null;

    this.initPromise = this.loadModel(options)
      .then(() => {
        this.status = 'ready';
      })
      .catch((error) => {
        this.status = 'error';
        this.lastError =
          error instanceof Error
            ? error.message
            : 'Failed to initialize MediaPipe Hand Landmarker.';
        throw error;
      })
      .finally(() => {
        this.initPromise = null;
      });

    return this.initPromise;
  }

  private async loadModel(options: HandTrackingEngineOptions): Promise<void> {
    const wasmBaseUrl = options.wasmBaseUrl ?? MEDIAPIPE_WASM_CDN;
    const modelAssetPath = options.modelAssetPath ?? DEFAULT_HAND_MODEL_URL;

    const vision = await FilesetResolver.forVisionTasks(wasmBaseUrl);

    const commonOptions = {
      runningMode: 'VIDEO' as const,
      numHands: options.numHands ?? 2,
      minHandDetectionConfidence: options.minHandDetectionConfidence ?? 0.55,
      minHandPresenceConfidence: options.minHandPresenceConfidence ?? 0.55,
      minTrackingConfidence: options.minTrackingConfidence ?? 0.5,
    };

    try {
      this.landmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath,
          delegate: 'GPU',
        },
        ...commonOptions,
      });
      this.activeDelegate = 'GPU';
    } catch {
      // Fallback gracefully to CPU delegate when WebGL/GPU delegate is unavailable
      this.landmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath,
          delegate: 'CPU',
        },
        ...commonOptions,
      });
      this.activeDelegate = 'CPU';
    }

    this.lastTimestampMs = -1;
  }

  public detectFrame(
    video: HTMLVideoElement,
    timestampMs: number,
    mirror = true
  ): HandDetectionResult | null {
    if (this.status !== 'ready' || !this.landmarker) return null;

    if (
      video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA ||
      video.videoWidth === 0 ||
      video.videoHeight === 0
    ) {
      return null;
    }

    const safeTimestamp =
      timestampMs <= this.lastTimestampMs ? this.lastTimestampMs + 1 : timestampMs;
    this.lastTimestampMs = safeTimestamp;

    const start = performance.now();
    const raw = this.landmarker.detectForVideo(video, safeTimestamp);
    const inferenceTimeMs = performance.now() - start;

    const rawHands = raw.landmarks ?? [];
    const rawWorld = raw.worldLandmarks ?? [];
    const rawHandedness = raw.handedness ?? raw.handednesses ?? [];

    const hands: DetectedHand[] = rawHands.map((lmList, idx) => {
      const cat = rawHandedness[idx]?.[0];
      const rawLabel = cat?.categoryName ?? '';
      // MediaPipe reports subject handedness on unmirrored frame; visually invert label when displayed mirrored
      let handedness: HandednessLabel = 'Unknown';
      if (rawLabel === 'Left') handedness = mirror ? 'Right' : 'Left';
      else if (rawLabel === 'Right') handedness = mirror ? 'Left' : 'Right';

      return {
        landmarks: lmList.map((lm) => ({
          x: lm.x,
          y: lm.y,
          z: lm.z,
          visibility: lm.visibility,
        })),
        worldLandmarks: (rawWorld[idx] ?? []).map((lm) => ({
          x: lm.x,
          y: lm.y,
          z: lm.z,
          visibility: lm.visibility,
        })),
        handedness,
        score: typeof cat?.score === 'number' ? cat.score : 0.8,
      };
    });

    return {
      hands,
      timestamp: safeTimestamp,
      inferenceTimeMs,
    };
  }

  public dispose(): void {
    if (this.landmarker) {
      try {
        this.landmarker.close();
      } catch {
        // Ignore teardown errors on unmount
      }
      this.landmarker = null;
    }
    this.status = 'not_initialized';
    this.activeDelegate = null;
    this.lastTimestampMs = -1;
    this.lastError = null;
  }
}

export const handTrackingService = new HandTrackingService();
