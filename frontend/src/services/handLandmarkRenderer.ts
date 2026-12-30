import {
  HAND_LANDMARK_INDEX,
  HAND_SKELETON_CONNECTIONS,
  KEY_HAND_INDICES,
  type DetectedHand,
  type HandLandmark,
  type HandRenderOptions,
} from '../types/handTrackingTypes';

function getContainedRect(
  canvasWidth: number,
  canvasHeight: number,
  videoWidth: number,
  videoHeight: number
): { offsetX: number; offsetY: number; drawWidth: number; drawHeight: number } {
  if (videoWidth <= 0 || videoHeight <= 0) {
    return { offsetX: 0, offsetY: 0, drawWidth: canvasWidth, drawHeight: canvasHeight };
  }

  const videoAspect = videoWidth / videoHeight;
  const canvasAspect = canvasWidth / canvasHeight;

  if (canvasAspect > videoAspect) {
    const drawHeight = canvasHeight;
    const drawWidth = drawHeight * videoAspect;
    return { offsetX: (canvasWidth - drawWidth) / 2, offsetY: 0, drawWidth, drawHeight };
  }

  const drawWidth = canvasWidth;
  const drawHeight = drawWidth / videoAspect;
  return { offsetX: 0, offsetY: (canvasHeight - drawHeight) / 2, drawWidth, drawHeight };
}

function toPoint(
  lm: HandLandmark,
  rect: { offsetX: number; offsetY: number; drawWidth: number; drawHeight: number },
  mirror: boolean
): { x: number; y: number } {
  const nx = mirror ? 1 - lm.x : lm.x;
  return {
    x: rect.offsetX + nx * rect.drawWidth,
    y: rect.offsetY + lm.y * rect.drawHeight,
  };
}

export class HandLandmarkRenderer {
  public syncCanvasSize(canvas: HTMLCanvasElement): { width: number; height: number } {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const tw = Math.max(1, Math.round(rect.width * dpr));
    const th = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== tw || canvas.height !== th) {
      canvas.width = tw;
      canvas.height = th;
    }
    return { width: rect.width, height: rect.height };
  }

  public clear(canvas: HTMLCanvasElement | null): void {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  public render(
    canvas: HTMLCanvasElement,
    video: HTMLVideoElement,
    hands: DetectedHand[],
    options: HandRenderOptions
  ): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = this.syncCanvasSize(canvas);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    if (!options.showSkeleton) return;

    // Subtle corner guide frame
    const pad = 14;
    const len = 24;
    ctx.save();
    ctx.strokeStyle = hands.length > 0 ? 'rgba(52, 211, 153, 0.55)' : 'rgba(168, 85, 247, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pad, pad + len); ctx.lineTo(pad, pad); ctx.lineTo(pad + len, pad);
    ctx.moveTo(width - pad - len, pad); ctx.lineTo(width - pad, pad); ctx.lineTo(width - pad, pad + len);
    ctx.moveTo(pad, height - pad - len); ctx.lineTo(pad, height - pad); ctx.lineTo(pad + len, height - pad);
    ctx.moveTo(width - pad - len, height - pad); ctx.lineTo(width - pad, height - pad); ctx.lineTo(width - pad, height - pad - len);
    ctx.stroke();
    ctx.restore();

    if (hands.length === 0) return;

    const rect = getContainedRect(width, height, video.videoWidth, video.videoHeight);

    hands.forEach((hand, handIdx) => {
      const isPrimary = handIdx === 0;
      const isRight = hand.handedness === 'Right';
      const lineColor = options.colorblindSafe
        ? isRight ? 'rgba(56, 189, 248, 0.92)' : 'rgba(251, 191, 36, 0.92)'
        : isRight ? 'rgba(34, 211, 238, 0.9)' : 'rgba(192, 132, 252, 0.9)';
      const haloColor = options.colorblindSafe
        ? isRight ? 'rgba(56, 189, 248, 0.3)' : 'rgba(251, 191, 36, 0.3)'
        : isRight ? 'rgba(34, 211, 238, 0.28)' : 'rgba(192, 132, 252, 0.28)';

      // Connections
      ctx.save();
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = isPrimary ? 3 : 2.2;
      ctx.lineCap = 'round';
      for (const [aIdx, bIdx] of HAND_SKELETON_CONNECTIONS) {
        const a = hand.landmarks[aIdx];
        const b = hand.landmarks[bIdx];
        if (!a || !b) continue;
        const pA = toPoint(a, rect, options.mirror);
        const pB = toPoint(b, rect, options.mirror);
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.lineTo(pB.x, pB.y);
        ctx.stroke();
      }
      ctx.restore();

      // Pinch indicator line between thumb tip (4) and index tip (8)
      const thumb = hand.landmarks[HAND_LANDMARK_INDEX.THUMB_TIP];
      const index = hand.landmarks[HAND_LANDMARK_INDEX.INDEX_TIP];
      if (isPrimary && thumb && index && options.isPinching) {
        const pThumb = toPoint(thumb, rect, options.mirror);
        const pIndex = toPoint(index, rect, options.mirror);
        ctx.save();
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(pThumb.x, pThumb.y);
        ctx.lineTo(pIndex.x, pIndex.y);
        ctx.stroke();
        ctx.fillStyle = 'rgba(52, 211, 153, 0.32)';
        ctx.beginPath();
        ctx.arc((pThumb.x + pIndex.x) / 2, (pThumb.y + pIndex.y) / 2, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 21 Landmarks
      hand.landmarks.forEach((lm, idx) => {
        const p = toPoint(lm, rect, options.mirror);
        const isKey = KEY_HAND_INDICES.has(idx);
        const isIndexTip = idx === HAND_LANDMARK_INDEX.INDEX_TIP;

        if (isIndexTip && isPrimary) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, options.isPinching ? 14 : 11, 0, Math.PI * 2);
          ctx.fillStyle = options.isPinching ? 'rgba(52, 211, 153, 0.38)' : haloColor;
          ctx.fill();
          ctx.beginPath();
          ctx.arc(p.x, p.y, 5.5, 0, Math.PI * 2);
          ctx.fillStyle = options.isPinching ? '#34d399' : '#ffffff';
          ctx.fill();
        } else if (isKey) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
          ctx.fillStyle = haloColor;
          ctx.fill();
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3.8, 0, Math.PI * 2);
          ctx.fillStyle = '#f8fafc';
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(226, 232, 240, 0.8)';
          ctx.fill();
        }
      });

      // Small handedness pill above wrist
      const wrist = hand.landmarks[HAND_LANDMARK_INDEX.WRIST];
      if (wrist) {
        const pw = toPoint(wrist, rect, options.mirror);
        ctx.save();
        ctx.font = '600 10px Inter, sans-serif';
        const label = `${hand.handedness} ${Math.round(hand.score * 100)}%`;
        const tw = ctx.measureText(label).width + 10;
        ctx.fillStyle = 'rgba(7, 11, 24, 0.78)';
        ctx.beginPath();
        ctx.roundRect(pw.x - tw / 2, Math.min(height - 20, pw.y + 12), tw, 17, 6);
        ctx.fill();
        ctx.fillStyle = '#e2e8f0';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, pw.x, Math.min(height - 11.5, pw.y + 20.5));
        ctx.restore();
      }
    });
  }
}

export const handLandmarkRenderer = new HandLandmarkRenderer();
