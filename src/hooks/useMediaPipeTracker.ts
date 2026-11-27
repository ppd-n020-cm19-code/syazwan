import { useCallback, useEffect, useRef, useState } from 'react';
import { GestureSnapshot } from '../types/game';

interface Landmark {
  x: number;
  y: number;
  z?: number;
}

interface BlendshapeCategory {
  categoryName: string;
  score: number;
}

interface HandLandmarkerResult {
  landmarks: Landmark[][];
}

interface FaceLandmarkerResult {
  faceLandmarks: Landmark[][];
  faceBlendshapes?: Array<{ categories: BlendshapeCategory[] }>;
}

interface MediaPipeVisionBundle {
  FilesetResolver: {
    forVisionTasks: (wasmPath: string) => Promise<unknown>;
  };
  HandLandmarker: {
    createFromOptions: (
      fileset: unknown,
      options: Record<string, unknown>
    ) => Promise<{
      detectForVideo: (video: HTMLVideoElement, timestampMs: number) => HandLandmarkerResult;
      close: () => void;
    }>;
  };
  FaceLandmarker: {
    createFromOptions: (
      fileset: unknown,
      options: Record<string, unknown>
    ) => Promise<{
      detectForVideo: (video: HTMLVideoElement, timestampMs: number) => FaceLandmarkerResult;
      close: () => void;
    }>;
  };
}

declare global {
  interface Window {
    MediaPipeVision?: MediaPipeVisionBundle;
  }
}

const HAND_CONNECTIONS: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [0, 17], [17, 18], [18, 19], [19, 20],
];

const FACE_OVAL_INDICES = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288,
  397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136,
  172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109, 10,
];

const LEFT_EYE_INDICES = [33, 160, 158, 133, 153, 144, 33];
const RIGHT_EYE_INDICES = [362, 385, 387, 263, 373, 380, 362];
const LIPS_OUTER_INDICES = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185, 61];

const INITIAL_SNAPSHOT: GestureSnapshot = {
  handDetected: false,
  faceDetected: false,
  cursorX: 0.5,
  cursorY: 0.72,
  isPinching: false,
  isOpenPalm: false,
  upwardVelocity: 0,
  isSmiling: false,
  smileScore: 0,
  headTiltDeg: 0,
  gestureLabel: 'Sedia',
};

export type CameraStatus = 'idle' | 'loading' | 'active' | 'error';

export function useMediaPipeTracker() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mirrorCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [snapshot, setSnapshot] = useState<GestureSnapshot>(INITIAL_SNAPSHOT);

  const snapshotRef = useRef<GestureSnapshot>(INITIAL_SNAPSHOT);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const handLandmarkerRef = useRef<{
    detectForVideo: (video: HTMLVideoElement, timestampMs: number) => HandLandmarkerResult;
    close: () => void;
  } | null>(null);
  const faceLandmarkerRef = useRef<{
    detectForVideo: (video: HTMLVideoElement, timestampMs: number) => FaceLandmarkerResult;
    close: () => void;
  } | null>(null);

  const prevCursorRef = useRef<{ x: number; y: number; t: number }>({
    x: 0.5,
    y: 0.72,
    t: performance.now(),
  });
  const lastVideoTimeRef = useRef<number>(-1);
  const frameCounterRef = useRef<number>(0);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraStatus('idle');
    snapshotRef.current = INITIAL_SNAPSHOT;
    setSnapshot(INITIAL_SNAPSHOT);
  }, []);

  const drawContour = (
    ctx: CanvasRenderingContext2D,
    landmarks: Landmark[],
    indices: number[],
    width: number,
    height: number,
    strokeStyle: string,
    lineWidth = 1.5
  ) => {
    if (!landmarks.length) return;
    ctx.beginPath();
    indices.forEach((idx, i) => {
      const lm = landmarks[idx];
      if (!lm) return;
      const x = (1 - lm.x) * width;
      const y = lm.y * height;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  };

  const startCamera = useCallback(async () => {
    if (cameraStatus === 'loading' || cameraStatus === 'active') return;
    setCameraStatus('loading');
    setErrorMessage('');

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Pelayar ini tidak menyokong capaian kamera web.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user',
        },
        audio: false,
      });
      streamRef.current = stream;

      const video = videoRef.current;
      if (!video) {
        throw new Error('Elemen video tidak dijumpai.');
      }
      video.srcObject = stream;
      await video.play();

      let visionBundle = window.MediaPipeVision;
      if (!visionBundle) {
        const cdnUrl =
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs';
        visionBundle = (await import(/* @vite-ignore */ cdnUrl)) as unknown as MediaPipeVisionBundle;
        window.MediaPipeVision = visionBundle;
      }

      if (!handLandmarkerRef.current || !faceLandmarkerRef.current) {
        const fileset = await visionBundle.FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
        );

        const createHandWithFallback = async () => {
          if (handLandmarkerRef.current) return handLandmarkerRef.current;
          const base = {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
          };
          const common = {
            runningMode: 'VIDEO',
            numHands: 1,
            minHandDetectionConfidence: 0.5,
            minHandPresenceConfidence: 0.5,
            minTrackingConfidence: 0.5,
          };
          try {
            return await visionBundle!.HandLandmarker.createFromOptions(fileset, {
              baseOptions: { ...base, delegate: 'GPU' },
              ...common,
            });
          } catch {
            return await visionBundle!.HandLandmarker.createFromOptions(fileset, {
              baseOptions: { ...base, delegate: 'CPU' },
              ...common,
            });
          }
        };

        const createFaceWithFallback = async () => {
          if (faceLandmarkerRef.current) return faceLandmarkerRef.current;
          const base = {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
          };
          const common = {
            runningMode: 'VIDEO',
            numFaces: 1,
            outputFaceBlendshapes: true,
            minFaceDetectionConfidence: 0.5,
            minFacePresenceConfidence: 0.5,
            minTrackingConfidence: 0.5,
          };
          try {
            return await visionBundle!.FaceLandmarker.createFromOptions(fileset, {
              baseOptions: { ...base, delegate: 'GPU' },
              ...common,
            });
          } catch {
            return await visionBundle!.FaceLandmarker.createFromOptions(fileset, {
              baseOptions: { ...base, delegate: 'CPU' },
              ...common,
            });
          }
        };

        const [handLm, faceLm] = await Promise.all([
          createHandWithFallback(),
          createFaceWithFallback(),
        ]);

        handLandmarkerRef.current = handLm;
        faceLandmarkerRef.current = faceLm;
      }

      setCameraStatus('active');

      const renderLoop = () => {
        const vid = videoRef.current;
        const canvas = mirrorCanvasRef.current;
        if (!vid || !streamRef.current) return;

        const nowMs = performance.now();
        if (vid.readyState >= 2 && vid.currentTime !== lastVideoTimeRef.current) {
          lastVideoTimeRef.current = vid.currentTime;

          let handRes: HandLandmarkerResult = { landmarks: [] };
          let faceRes: FaceLandmarkerResult = { faceLandmarks: [] };

          try {
            if (handLandmarkerRef.current) {
              handRes = handLandmarkerRef.current.detectForVideo(vid, nowMs);
            }
            if (faceLandmarkerRef.current) {
              faceRes = faceLandmarkerRef.current.detectForVideo(vid, nowMs);
            }
          } catch {
            // Skip isolated frame inference error
          }

          // Compute Hand State
          let handDetected = false;
          let nextX = snapshotRef.current.cursorX;
          let nextY = snapshotRef.current.cursorY;
          let isPinching = false;
          let isOpenPalm = false;
          let upwardVelocity = 0;

          if (handRes.landmarks && handRes.landmarks.length > 0) {
            handDetected = true;
            const lm = handRes.landmarks[0];
            const wrist = lm[0];
            const thumbTip = lm[4];
            const indexMcp = lm[5];
            const indexTip = lm[8];
            const middleMcp = lm[9];
            const middleTip = lm[12];
            const ringTip = lm[16];
            const pinkyTip = lm[20];

            // Mirrored palm-index midpoint for steady aiming
            const rawX = 1 - (indexTip.x * 0.6 + middleMcp.x * 0.4);
            const rawY = indexTip.y * 0.6 + middleMcp.y * 0.4;

            // Smooth cursor with EMA
            const alpha = 0.42;
            nextX = Math.max(0.05, Math.min(0.95, prevCursorRef.current.x * (1 - alpha) + rawX * alpha));
            nextY = Math.max(0.08, Math.min(0.94, prevCursorRef.current.y * (1 - alpha) + rawY * alpha));

            const dt = Math.max(8, nowMs - prevCursorRef.current.t);
            upwardVelocity = ((prevCursorRef.current.y - nextY) / dt) * 1000; // normalized units/sec upward

            prevCursorRef.current = { x: nextX, y: nextY, t: nowMs };

            // Scale-invariant pinch threshold
            const palmSize = Math.hypot(middleMcp.x - wrist.x, middleMcp.y - wrist.y) || 0.15;
            const pinchDist = Math.hypot(thumbTip.x - indexTip.x, thumbTip.y - indexTip.y);
            const pinchRatio = pinchDist / palmSize;

            // Check fist / open palm too
            const extendedFingers = [
              Math.hypot(indexTip.x - wrist.x, indexTip.y - wrist.y) > palmSize * 1.45,
              Math.hypot(middleTip.x - wrist.x, middleTip.y - wrist.y) > palmSize * 1.45,
              Math.hypot(ringTip.x - wrist.x, ringTip.y - wrist.y) > palmSize * 1.35,
              Math.hypot(pinkyTip.x - wrist.x, pinkyTip.y - wrist.y) > palmSize * 1.2,
            ].filter(Boolean).length;

            isPinching = pinchRatio < 0.48 || extendedFingers === 0;
            isOpenPalm = extendedFingers >= 3 && pinchRatio >= 0.48;
            void indexMcp;
          } else {
            upwardVelocity = 0;
          }

          // Compute Face State (smile + head tilt)
          let faceDetected = false;
          let isSmiling = false;
          let smileScore = 0;
          let headTiltDeg = 0;

          if (faceRes.faceLandmarks && faceRes.faceLandmarks.length > 0) {
            faceDetected = true;
            const flm = faceRes.faceLandmarks[0];
            const leftEye = flm[33];
            const rightEye = flm[263];
            if (leftEye && rightEye) {
              headTiltDeg = Math.round(
                (Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x) * 180) / Math.PI
              );
            }

            if (faceRes.faceBlendshapes && faceRes.faceBlendshapes.length > 0) {
              const cats = faceRes.faceBlendshapes[0].categories;
              const smileL = cats.find((c) => c.categoryName === 'mouthSmileLeft')?.score ?? 0;
              const smileR = cats.find((c) => c.categoryName === 'mouthSmileRight')?.score ?? 0;
              smileScore = (smileL + smileR) / 2;
              isSmiling = smileScore > 0.28;
            }
          }

          let gestureLabel = 'Menunggu Tangan';
          if (handDetected) {
            if (upwardVelocity > 1.35) gestureLabel = 'Balingan Dikesan!';
            else if (isPinching) gestureLabel = 'Bola Dipegang (Kepit)';
            else if (isOpenPalm) gestureLabel = 'Tangan Terbuka · Lepas';
            else gestureLabel = 'Tangan Dikesan';
          }

          const nextSnapshot: GestureSnapshot = {
            handDetected,
            faceDetected,
            cursorX: nextX,
            cursorY: nextY,
            isPinching,
            isOpenPalm,
            upwardVelocity,
            isSmiling,
            smileScore,
            headTiltDeg,
            gestureLabel,
          };
          snapshotRef.current = nextSnapshot;

          // Throttle React state updates to ~20fps while canvas + ref run at full 60fps
          frameCounterRef.current += 1;
          if (frameCounterRef.current % 2 === 0) {
            setSnapshot(nextSnapshot);
          }

          // Draw Mirror Kecil Canvas
          if (canvas) {
            const ctx = canvas.getContext('2d');
            if (ctx) {
              const w = canvas.width;
              const h = canvas.height;
              ctx.clearRect(0, 0, w, h);

              // Mirrored webcam feed
              ctx.save();
              ctx.translate(w, 0);
              ctx.scale(-1, 1);
              ctx.drawImage(vid, 0, 0, w, h);
              ctx.restore();

              // Subtle contrast vignette for clear landmark visibility
              ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
              ctx.fillRect(0, 0, w, h);

              // Draw Face Mesh Landmarks
              if (faceRes.faceLandmarks && faceRes.faceLandmarks.length > 0) {
                const flm = faceRes.faceLandmarks[0];
                const faceStroke = isSmiling ? 'rgba(16, 185, 129, 0.85)' : 'rgba(56, 189, 248, 0.78)';
                drawContour(ctx, flm, FACE_OVAL_INDICES, w, h, faceStroke, 1.5);
                drawContour(ctx, flm, LEFT_EYE_INDICES, w, h, 'rgba(255, 255, 255, 0.85)', 1.3);
                drawContour(ctx, flm, RIGHT_EYE_INDICES, w, h, 'rgba(255, 255, 255, 0.85)', 1.3);
                drawContour(
                  ctx,
                  flm,
                  LIPS_OUTER_INDICES,
                  w,
                  h,
                  isSmiling ? '#34D399' : 'rgba(251, 191, 36, 0.85)',
                  1.7
                );
              }

              // Draw Hand Skeleton (21 landmarks)
              if (handRes.landmarks && handRes.landmarks.length > 0) {
                const hlm = handRes.landmarks[0];
                ctx.lineWidth = 2.4;
                ctx.strokeStyle = isPinching ? '#F59E0B' : '#10B981';
                HAND_CONNECTIONS.forEach(([startIdx, endIdx]) => {
                  const a = hlm[startIdx];
                  const b = hlm[endIdx];
                  if (!a || !b) return;
                  ctx.beginPath();
                  ctx.moveTo((1 - a.x) * w, a.y * h);
                  ctx.lineTo((1 - b.x) * w, b.y * h);
                  ctx.stroke();
                });

                hlm.forEach((pt, idx) => {
                  const px = (1 - pt.x) * w;
                  const py = pt.y * h;
                  const isTip = idx === 4 || idx === 8;
                  ctx.beginPath();
                  ctx.arc(px, py, isTip ? 5 : 3, 0, Math.PI * 2);
                  ctx.fillStyle = isTip ? (isPinching ? '#FBBF24' : '#38BDF8') : '#ECFDF5';
                  ctx.fill();
                  ctx.lineWidth = 1.2;
                  ctx.strokeStyle = '#0F172A';
                  ctx.stroke();
                });

                // Draw pinch/aim ring
                const ringX = nextX * w;
                const ringY = nextY * h;
                ctx.beginPath();
                ctx.arc(ringX, ringY, isPinching ? 14 : 18, 0, Math.PI * 2);
                ctx.strokeStyle = isPinching ? '#FBBF24' : '#34D399';
                ctx.lineWidth = 2;
                ctx.stroke();
              }
            }
          }
        }

        rafRef.current = requestAnimationFrame(renderLoop);
      };

      rafRef.current = requestAnimationFrame(renderLoop);
    } catch (err) {
      stopCamera();
      const message =
        err instanceof Error
          ? err.message
          : 'Kamera tidak dapat diakses. Anda boleh terus bermain menggunakan tetikus atau skrin sentuh.';
      setErrorMessage(message);
      setCameraStatus('error');
    }
  }, [cameraStatus, stopCamera]);

  useEffect(() => {
    return () => {
      stopCamera();
      handLandmarkerRef.current?.close();
      faceLandmarkerRef.current?.close();
    };
  }, [stopCamera]);

  return {
    videoRef,
    mirrorCanvasRef,
    cameraStatus,
    errorMessage,
    snapshot,
    snapshotRef,
    startCamera,
    stopCamera,
  };
}
