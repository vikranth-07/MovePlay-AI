import type { CameraDeviceInfo, CameraPermissionState, CameraStatus } from '../types';

export interface CameraErrorInfo {
  status: CameraStatus;
  title: string;
  message: string;
  rawName?: string;
}

export interface StartStreamOptions {
  deviceId?: string;
  width?: number;
  height?: number;
  facingMode?: 'user' | 'environment';
}

/**
 * Browser MediaDevices wrapper for MovePlay AI.
 * Performs only real browser API queries — never returns mock cameras or fake streams.
 */
class CameraService {
  private activeStream: MediaStream | null = null;

  public isSupported(): boolean {
    return (
      typeof navigator !== 'undefined' &&
      typeof navigator.mediaDevices !== 'undefined' &&
      typeof navigator.mediaDevices.enumerateDevices === 'function'
    );
  }

  public canCaptureVideo(): boolean {
    return (
      this.isSupported() &&
      typeof navigator.mediaDevices.getUserMedia === 'function'
    );
  }

  public mapError(error: unknown): CameraErrorInfo {
    const name = error instanceof DOMException || error instanceof Error ? error.name : undefined;

    if (!this.canCaptureVideo()) {
      return {
        status: 'unavailable',
        title: 'Camera API Unavailable',
        message:
          'This browser or insecure context does not support webcam capture. Use a modern browser over HTTPS or localhost.',
        rawName: name,
      };
    }

    switch (name) {
      case 'NotAllowedError':
      case 'PermissionDeniedError':
        return {
          status: 'denied',
          title: 'Camera Permission Denied',
          message:
            'Camera access was blocked. Click the camera or lock icon in your browser address bar, set Camera to Allow, and try again.',
          rawName: name,
        };
      case 'NotFoundError':
      case 'DevicesNotFoundError':
        return {
          status: 'unavailable',
          title: 'No Camera Detected',
          message:
            'No webcam was found on this device. Connect a camera or select another video input in Settings.',
          rawName: name,
        };
      case 'NotReadableError':
      case 'TrackStartError':
        return {
          status: 'unavailable',
          title: 'Camera Already In Use',
          message:
            'Your webcam could not be opened because another app or browser tab may be using it. Close other video apps and retry.',
          rawName: name,
        };
      case 'OverconstrainedError':
      case 'ConstraintNotSatisfiedError':
        return {
          status: 'error',
          title: 'Camera Configuration Unsupported',
          message:
            'The selected camera does not support the requested settings. Try switching to the default camera in Settings.',
          rawName: name,
        };
      case 'SecurityError':
        return {
          status: 'denied',
          title: 'Secure Context Required',
          message:
            'Camera access is restricted in this security context. Open MovePlay AI over localhost or HTTPS.',
          rawName: name,
        };
      case 'AbortError':
        return {
          status: 'error',
          title: 'Camera Start Aborted',
          message: 'Starting the webcam was interrupted. Please click Start Camera again.',
          rawName: name,
        };
      default:
        return {
          status: 'error',
          title: 'Unable to Start Camera',
          message:
            error instanceof Error && error.message
              ? error.message
              : 'An unexpected error occurred while accessing the webcam.',
          rawName: name,
        };
    }
  }

  public async getPermissionState(): Promise<CameraPermissionState> {
    if (!this.isSupported()) {
      return 'unsupported';
    }

    if (typeof navigator.permissions?.query === 'function') {
      try {
        const status = await navigator.permissions.query({
          name: 'camera' as PermissionName,
        });
        if (status.state === 'granted' || status.state === 'denied' || status.state === 'prompt') {
          return status.state;
        }
      } catch {
        // Some browsers (e.g. Safari/Firefox variants) do not support querying 'camera'
        return 'unknown';
      }
    }

    return 'unknown';
  }

  public async listVideoDevices(): Promise<CameraDeviceInfo[]> {
    if (!this.isSupported()) {
      return [];
    }

    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices
      .filter((device) => device.kind === 'videoinput')
      .map((device, index) => ({
        deviceId: device.deviceId,
        label: device.label || `Camera ${index + 1} (label hidden until permitted)`,
      }));
  }

  /**
   * Requests real camera permission from the user and immediately releases the stream
   * when only verifying access.
   */
  public async requestPermission(deviceId?: string): Promise<CameraPermissionState> {
    if (!this.canCaptureVideo()) {
      return 'unsupported';
    }

    const constraints: MediaStreamConstraints = {
      video: deviceId ? { deviceId: { exact: deviceId } } : true,
      audio: false,
    };

    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      stream.getTracks().forEach((track) => track.stop());
      return 'granted';
    } catch (error) {
      if (
        error instanceof DOMException &&
        (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError')
      ) {
        return 'denied';
      }
      throw error;
    }
  }

  /**
   * Starts a live camera stream via the real browser getUserMedia API.
   * Automatically falls back to default constraints if a saved deviceId no longer exists.
   */
  public async startStream(options?: string | StartStreamOptions): Promise<MediaStream> {
    if (!this.canCaptureVideo()) {
      throw new Error('Webcam access is not supported in this browser.');
    }

    const opts: StartStreamOptions =
      typeof options === 'string' ? { deviceId: options } : options ?? {};

    const idealWidth = opts.width ?? 1280;
    const idealHeight = opts.height ?? 720;

    this.stopStream();

    const baseVideo: MediaTrackConstraints = {
      width: { ideal: idealWidth },
      height: { ideal: idealHeight },
    };

    const videoConstraints: MediaTrackConstraints = opts.deviceId
      ? { ...baseVideo, deviceId: { exact: opts.deviceId } }
      : { ...baseVideo, facingMode: opts.facingMode ?? 'user' };

    try {
      this.activeStream = await navigator.mediaDevices.getUserMedia({
        video: videoConstraints,
        audio: false,
      });
    } catch (error) {
      // If a previously saved deviceId was unplugged or became invalid, try default camera once.
      const errorName = error instanceof DOMException ? error.name : undefined;
      if (opts.deviceId && (errorName === 'OverconstrainedError' || errorName === 'NotFoundError')) {
        this.activeStream = await navigator.mediaDevices.getUserMedia({
          video: { ...baseVideo, facingMode: opts.facingMode ?? 'user' },
          audio: false,
        });
      } else {
        throw error;
      }
    }

    return this.activeStream;
  }

  /**
   * Attaches a MediaStream to an HTMLVideoElement and waits until metadata/playback is ready.
   */
  public async attachToVideo(video: HTMLVideoElement, stream: MediaStream): Promise<void> {
    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;

    if (video.readyState < HTMLMediaElement.HAVE_METADATA) {
      await new Promise<void>((resolve, reject) => {
        const handleLoaded = () => {
          cleanup();
          resolve();
        };
        const handleError = () => {
          cleanup();
          reject(new Error('Failed to load webcam video stream metadata.'));
        };
        const cleanup = () => {
          video.removeEventListener('loadedmetadata', handleLoaded);
          video.removeEventListener('error', handleError);
        };
        video.addEventListener('loadedmetadata', handleLoaded, { once: true });
        video.addEventListener('error', handleError, { once: true });
      });
    }

    await video.play();
  }

  public detachFromVideo(video: HTMLVideoElement | null): void {
    if (!video) return;
    video.pause();
    video.srcObject = null;
  }

  public stopStream(): void {
    if (this.activeStream) {
      this.activeStream.getTracks().forEach((track) => {
        track.stop();
      });
      this.activeStream = null;
    }
  }

  public getActiveStream(): MediaStream | null {
    return this.activeStream;
  }
}

export const cameraService = new CameraService();
