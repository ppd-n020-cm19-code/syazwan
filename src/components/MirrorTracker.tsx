import React from 'react';
import { Camera, CameraOff, Hand, Smile, MousePointerClick } from 'lucide-react';
import { CameraStatus } from '../hooks/useMediaPipeTracker';
import { GestureSnapshot } from '../types/game';

interface MirrorTrackerProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  mirrorCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  cameraStatus: CameraStatus;
  errorMessage: string;
  snapshot: GestureSnapshot;
  onStartCamera: () => void;
  onStopCamera: () => void;
}

export const MirrorTracker: React.FC<MirrorTrackerProps> = ({
  videoRef,
  mirrorCanvasRef,
  cameraStatus,
  errorMessage,
  snapshot,
  onStartCamera,
  onStopCamera,
}) => {
  return (
    <section
      aria-label="Cermin Pengesan Tangan dan Muka"
      className="bg-[#122B44] border border-sky-200/15 rounded-2xl overflow-hidden shadow-xl"
    >
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-sky-200/12 bg-[#0D2136]">
        <div>
          <h2 className="text-sm font-bold text-white">
            Cermin Kecil MediaPipe
          </h2>
          <p className="text-xs text-sky-300">
            {cameraStatus === 'active'
              ? 'Penjejakan langsung tangan & muka'
              : 'Kamera web atau mod tetikus'}
          </p>
        </div>

        {cameraStatus === 'active' ? (
          <button
            type="button"
            onClick={onStopCamera}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CameraOff className="w-3.5 h-3.5" aria-hidden="true" />
            Tutup Kamera
          </button>
        ) : (
          <button
            type="button"
            onClick={onStartCamera}
            disabled={cameraStatus === 'loading'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" aria-hidden="true" />
            {cameraStatus === 'loading' ? 'Memuatkan AI...' : 'Aktifkan Kamera'}
          </button>
        )}
      </div>

      <video ref={videoRef} playsInline muted className="hidden" />

      <div className="relative bg-[#071524] aspect-[4/3] w-full overflow-hidden">
        <canvas
          ref={mirrorCanvasRef}
          width={480}
          height={360}
          className={`w-full h-full object-cover ${cameraStatus === 'active' ? 'block' : 'hidden'}`}
        />

        {cameraStatus !== 'active' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-5 text-center bg-gradient-to-b from-[#0E2238] to-[#071524] text-slate-100">
            <div className="w-12 h-12 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center mb-3 text-emerald-300">
              {cameraStatus === 'loading' ? (
                <Camera className="w-5 h-5 animate-pulse" aria-hidden="true" />
              ) : (
                <MousePointerClick className="w-5 h-5" aria-hidden="true" />
              )}
            </div>
            <p className="text-sm font-bold text-white mb-1">
              {cameraStatus === 'loading'
                ? 'Menyediakan Google MediaPipe...'
                : 'Mod Tetikus / Sentuh Aktif'}
            </p>
            <p className="text-xs text-slate-300 leading-relaxed max-w-[27ch]">
              {cameraStatus === 'error' && errorMessage
                ? errorMessage
                : 'Klik Aktifkan Kamera untuk membaling bola dengan gerakan tangan dan senyuman muka anda.'}
            </p>
          </div>
        )}

        {cameraStatus === 'active' && (
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent px-3 pt-6 pb-2.5 text-white">
            <div className="flex items-center justify-between gap-2 text-[11px] font-medium">
              <span className="inline-flex items-center gap-1.5 truncate">
                <Hand
                  className={`w-3.5 h-3.5 shrink-0 ${
                    snapshot.handDetected ? 'text-emerald-400' : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">
                  {snapshot.handDetected ? snapshot.gestureLabel : 'Tangan: Tidak dikesan'}
                </span>
              </span>
              <span className="inline-flex items-center gap-1 shrink-0 font-mono-num">
                <Smile
                  className={`w-3.5 h-3.5 ${
                    snapshot.isSmiling
                      ? 'text-amber-300'
                      : snapshot.faceDetected
                      ? 'text-sky-300'
                      : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                {snapshot.faceDetected
                  ? snapshot.isSmiling
                    ? 'Senyum +15'
                    : 'Muka Aktif'
                  : 'Muka: Tiada'}
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="px-4 py-3.5 bg-[#0E2236] border-t border-sky-200/10 text-xs text-slate-300 space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-medium text-sky-300">
          <span>Tangan: {snapshot.handDetected ? 'Dikesan' : 'Menunggu'}</span>
          <span aria-hidden="true">·</span>
          <span>Muka: {snapshot.faceDetected ? (snapshot.isSmiling ? 'Ceria (+15)' : 'Fokus') : 'Menunggu'}</span>
        </div>
        <p className="leading-relaxed text-slate-300">
          <strong className="font-semibold text-white">Cara Gerakan:</strong> Kepit ibu jari &amp; telunjuk untuk pegang bola, halakan ke bakul jawapan, kemudian buka jari atau hayun ke atas untuk membaling.
        </p>
      </div>
    </section>
  );
};
