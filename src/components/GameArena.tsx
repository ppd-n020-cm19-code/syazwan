import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Volume2,
  VolumeX,
  ArrowRight,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Sparkles,
  BookOpen,
  Camera,
} from 'lucide-react';
import { CameraStatus } from '../hooks/useMediaPipeTracker';
import {
  BasketOption,
  GamePhase,
  GameQuestion,
  GestureSnapshot,
  ThrowRecord,
} from '../types/game';
import { soundFx } from '../utils/soundFx';
import courtBgImg from '../assets/images/game_arena_resort_court_1795788159777.jpg';
import heroFamilyImg from '../assets/images/hero_family_vacation_1795788159769.jpg';

interface GameArenaProps {
  phase: GamePhase;
  playerName: string;
  playerClass: string;
  onPlayerInfoChange: (name: string, className: string) => void;
  currentQuestion: GameQuestion;
  questionIndex: number;
  totalQuestions: number;
  score: number;
  streak: number;
  maxStreak: number;
  lastThrow: ThrowRecord | null;
  cameraStatus: CameraStatus;
  snapshotRef: React.RefObject<GestureSnapshot>;
  snapshot: GestureSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onStartGame: () => void;
  onStartCamera: () => void;
  onAnswerSubmitted: (chosenOption: BasketOption, responseTimeSec: number, usedSmileBonus: boolean) => void;
  onNextQuestion: () => void;
  onRestart: () => void;
  onOpenReading: () => void;
  records: ThrowRecord[];
}

interface BallFlightState {
  active: boolean;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  chosenOption: BasketOption;
  isHit: boolean;
}

const BASKET_COLORS = [
  { rim: '#10B981', header: '#059669', boardBg: '#ECFDF5', text: '#065F46' },
  { rim: '#0EA5E9', header: '#0284C7', boardBg: '#F0F9FF', text: '#075985' },
  { rim: '#F59E0B', header: '#D97706', boardBg: '#FFFBEB', text: '#92400E' },
  { rim: '#8B5CF6', header: '#7C3AED', boardBg: '#F5F3FF', text: '#5B21B6' },
];

const COURT_BG_IMAGE = courtBgImg;
const HERO_FAMILY_IMAGE = heroFamilyImg;

export const GameArena: React.FC<GameArenaProps> = ({
  phase,
  playerName,
  playerClass,
  onPlayerInfoChange,
  currentQuestion,
  questionIndex,
  totalQuestions,
  score,
  streak,
  maxStreak,
  lastThrow,
  cameraStatus,
  snapshotRef,
  snapshot,
  muted,
  onToggleMute,
  onStartGame,
  onStartCamera,
  onAnswerSubmitted,
  onNextQuestion,
  onRestart,
  onOpenReading,
  records,
}) => {
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const questionStartRef = useRef<number>(performance.now());
  const [elapsedSec, setElapsedSec] = useState<number>(0);

  const [isDragging, setIsDragging] = useState(false);
  const [gestureGrabbing, setGestureGrabbing] = useState(false);
  const [aimTargetIndex, setAimTargetIndex] = useState<number | null>(null);
  const [ballPos, setBallPos] = useState<{ x: number; y: number }>({ x: 50, y: 83 });
  const [flight, setFlight] = useState<BallFlightState | null>(null);
  const [netShakeIdx, setNetShakeIdx] = useState<number | null>(null);
  const [scorePop, setScorePop] = useState<{ id: number; text: string; positive: boolean } | null>(null);
  const [courtImgFailed, setCourtImgFailed] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const prevPinchRef = useRef<boolean>(false);
  const wasGrabbingRef = useRef<boolean>(false);
  const throwLockRef = useRef<boolean>(false);

  useEffect(() => {
    if (phase === 'PLAYING') {
      questionStartRef.current = performance.now();
      setElapsedSec(0);
      setBallPos({ x: 50, y: 83 });
      setAimTargetIndex(null);
      setFlight(null);
      setGestureGrabbing(false);
      setScorePop(null);
      wasGrabbingRef.current = false;
      throwLockRef.current = false;
    }
  }, [phase, currentQuestion.id]);

  useEffect(() => {
    if (phase !== 'PLAYING' || flight?.active) return;
    const id = window.setInterval(() => {
      setElapsedSec((performance.now() - questionStartRef.current) / 1000);
    }, 100);
    return () => window.clearInterval(id);
  }, [phase, flight?.active]);

  const basketCenters = useMemo(() => {
    return [14, 38, 62, 86].map((x) => ({ x, y: 42 }));
  }, []);

  const launchBallToBasket = useCallback(
    (basketIndex: number, fromX?: number, fromY?: number) => {
      if (phase !== 'PLAYING' || throwLockRef.current) return;
      const chosenOption = currentQuestion.options[basketIndex];
      if (!chosenOption) return;

      throwLockRef.current = true;
      soundFx.playThrow();

      const startX = fromX ?? ballPos.x;
      const startY = fromY ?? ballPos.y;
      const target = basketCenters[basketIndex];
      const isHit = chosenOption.id === currentQuestion.correctOptionId;

      setFlight({
        active: true,
        startX,
        startY,
        targetX: target.x,
        targetY: target.y,
        chosenOption,
        isHit,
      });
    },
    [phase, currentQuestion, ballPos.x, ballPos.y, basketCenters]
  );

  useEffect(() => {
    if (!flight?.active) return;

    let rafId: number;
    const durationMs = 520;
    const startTime = performance.now();

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      const ease = 1 - Math.pow(1 - t, 3);
      const midX = (flight.startX + flight.targetX) / 2;
      const peakY = Math.min(flight.startY, flight.targetY) - 26;

      const inv = 1 - ease;
      const curX = inv * inv * flight.startX + 2 * inv * ease * midX + ease * ease * flight.targetX;
      const curY = inv * inv * flight.startY + 2 * inv * ease * peakY + ease * ease * flight.targetY;

      setBallPos({ x: curX, y: curY });

      if (t < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        const basketIdx = currentQuestion.options.findIndex((o) => o.id === flight.chosenOption.id);
        setNetShakeIdx(basketIdx);
        window.setTimeout(() => setNetShakeIdx(null), 420);

        const responseTimeSec = Math.max(
          0.4,
          Number(((now - questionStartRef.current) / 1000).toFixed(1))
        );
        const snap = snapshotRef.current;
        const usedSmileBonus = cameraStatus === 'active' && snap.isSmiling;

        setScorePop({
          id: Date.now(),
          text: flight.isHit ? 'Jaringan Tepat!' : 'Cuba Lagi!',
          positive: flight.isHit,
        });

        setFlight(null);
        onAnswerSubmitted(flight.chosenOption, responseTimeSec, usedSmileBonus);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [flight, currentQuestion.options, onAnswerSubmitted, cameraStatus, snapshotRef]);

  // MediaPipe Hand Gesture Polling
  useEffect(() => {
    if (phase !== 'PLAYING' || cameraStatus !== 'active') return;

    let rafId: number;
    const pollGesture = () => {
      if (!throwLockRef.current) {
        const snap = snapshotRef.current;
        if (snap.handDetected) {
          const normX = snap.cursorX * 100;
          const normY = snap.cursorY * 100;

          let closestIdx = 0;
          let minDx = Infinity;
          basketCenters.forEach((b, idx) => {
            const dx = Math.abs(b.x - normX);
            if (dx < minDx) {
              minDx = dx;
              closestIdx = idx;
            }
          });

          if (snap.isPinching && !prevPinchRef.current) {
            soundFx.playGrab();
            wasGrabbingRef.current = true;
            setGestureGrabbing(true);
          }

          if (snap.isPinching || wasGrabbingRef.current) {
            setAimTargetIndex(closestIdx);
            setBallPos({
              x: Math.max(12, Math.min(88, normX)),
              y: Math.max(66, Math.min(88, normY)),
            });
          } else {
            setAimTargetIndex(closestIdx);
          }

          const releasedPinch = wasGrabbingRef.current && !snap.isPinching;
          const fastUpwardFlick = snap.upwardVelocity > 1.45 && snap.cursorY < 0.85;

          if (releasedPinch || fastUpwardFlick) {
            wasGrabbingRef.current = false;
            setGestureGrabbing(false);
            launchBallToBasket(closestIdx, normX, Math.max(68, Math.min(86, normY)));
          }

          prevPinchRef.current = snap.isPinching;
        }
      }
      rafId = requestAnimationFrame(pollGesture);
    };

    rafId = requestAnimationFrame(pollGesture);
    return () => cancelAnimationFrame(rafId);
  }, [phase, cameraStatus, snapshotRef, basketCenters, launchBallToBasket]);

  const updateAimFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const el = arenaRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      const px = Math.max(8, Math.min(92, ((clientX - rect.left) / rect.width) * 100));
      const py = Math.max(30, Math.min(90, ((clientY - rect.top) / rect.height) * 100));

      let closestIdx = 0;
      let minDx = Infinity;
      basketCenters.forEach((b, idx) => {
        const dx = Math.abs(b.x - px);
        if (dx < minDx) {
          minDx = dx;
          closestIdx = idx;
        }
      });

      setAimTargetIndex(closestIdx);
      setBallPos({
        x: Math.max(15, Math.min(85, px)),
        y: Math.max(64, Math.min(88, py)),
      });
      return { closestIdx, px, py };
    },
    [basketCenters]
  );

  const handleBallPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (phase !== 'PLAYING' || throwLockRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    soundFx.playGrab();
    updateAimFromPointer(e.clientX, e.clientY);
  };

  const handleArenaPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || phase !== 'PLAYING' || throwLockRef.current) return;
    updateAimFromPointer(e.clientX, e.clientY);
  };

  const handleArenaPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || phase !== 'PLAYING' || throwLockRef.current) return;
    setIsDragging(false);
    const res = updateAimFromPointer(e.clientX, e.clientY);
    if (res && res.py < 84) {
      launchBallToBasket(res.closestIdx, res.px, res.py);
    } else if (aimTargetIndex !== null) {
      launchBallToBasket(aimTargetIndex);
    } else {
      setBallPos({ x: 50, y: 83 });
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (phase === 'PLAYING' && !throwLockRef.current) {
        const keyMap: Record<string, number> = {
          '1': 0, '2': 1, '3': 2, '4': 3,
          a: 0, b: 1, c: 2, d: 3,
        };
        const idx = keyMap[e.key.toLowerCase()];
        if (idx !== undefined) launchBallToBasket(idx);
      } else if (phase === 'FEEDBACK' && e.key === 'Enter') {
        onNextQuestion();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, launchBallToBasket, onNextQuestion]);

  const speakPrompt = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(currentQuestion.prompt);
    utter.lang = 'ms-MY';
    utter.rate = 0.95;
    window.speechSynthesis.speak(utter);
  };

  const trajectoryPath = useMemo(() => {
    if (aimTargetIndex === null || phase !== 'PLAYING' || flight?.active) return null;
    const target = basketCenters[aimTargetIndex];
    if (!target) return null;
    const midX = (ballPos.x + target.x) / 2;
    const peakY = Math.min(ballPos.y, target.y) - 24;
    return `M ${ballPos.x} ${ballPos.y} Q ${midX} ${peakY} ${target.x} ${target.y}`;
  }, [aimTargetIndex, phase, flight?.active, basketCenters, ballPos]);

  const accuracyPct =
    records.length > 0
      ? Math.round((records.filter((r) => r.isCorrect).length / records.length) * 100)
      : 0;

  return (
    <div className="bg-[#122B44] border border-sky-200/15 rounded-2xl shadow-xl overflow-hidden flex flex-col">
      {/* Arena Top Scoreboard HUD */}
      <div className="px-5 py-3.5 border-b border-sky-200/12 bg-[#0D2136] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-xs">
          <span className="font-semibold text-white">
            {phase === 'INTRO'
              ? 'Sedia Bermula'
              : phase === 'SUMMARY'
              ? 'Tamat Pusingan'
              : `Soalan ${questionIndex + 1} / ${totalQuestions}`}
          </span>
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span className="text-sky-300 font-medium">{currentQuestion.tier}</span>
        </div>

        <div className="flex items-center gap-5">
          <div className="flex items-center gap-4 text-xs">
            <div>
              <span className="text-slate-400 mr-1.5">Skor</span>
              <span className="font-mono-num font-bold text-base text-emerald-400">
                {score.toLocaleString()}
              </span>
            </div>
            <div>
              <span className="text-slate-400 mr-1.5">Kombo</span>
              <span className="font-mono-num font-semibold text-sm text-amber-300">
                {streak}x
              </span>
            </div>
            {phase === 'PLAYING' && (
              <div>
                <span className="text-slate-400 mr-1.5">Masa</span>
                <span className="font-mono-num font-semibold text-sm text-sky-200">
                  {elapsedSec.toFixed(1)}s
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Aktifkan bunyi' : 'Senyapkan bunyi'}
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Illustrated Court Viewport */}
      <div
        ref={arenaRef}
        onPointerMove={handleArenaPointerMove}
        onPointerUp={handleArenaPointerUp}
        className="relative min-h-[560px] lg:min-h-[600px] select-none overflow-hidden flex flex-col justify-between bg-[#0E2942]"
      >
        {/* Illustrated Resort Basketball Court Backdrop */}
        {!courtImgFailed ? (
          <img
            src={COURT_BG_IMAGE}
            alt="Gelanggang bola keranjang di pusat peranginan tropika Malaysia"
            referrerPolicy="no-referrer"
            onError={() => setCourtImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
          />
        ) : (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(180deg, #0E4D6E 0%, #1C7293 52%, #9A5B25 52%, #7C4418 100%)',
            }}
          />
        )}

        {/* Measured Contrast Scrim for Crisp UI Readability */}
        <div
          className="absolute inset-0 pointer-events-none bg-gradient-to-b from-slate-950/50 via-slate-950/20 to-slate-950/65"
          aria-hidden="true"
        />

        {/* Trajectory Arc Overlay */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
          aria-hidden="true"
        >
          {trajectoryPath && (
            <path
              d={trajectoryPath}
              fill="none"
              stroke={gestureGrabbing || isDragging ? '#FBBF24' : '#38BDF8'}
              strokeWidth="0.85"
              strokeDasharray="1.8 1.6"
              strokeLinecap="round"
            />
          )}
        </svg>

        {/* INTRO STATE */}
        {phase === 'INTRO' && (
          <div className="relative z-20 m-auto max-w-2xl w-full p-5 sm:p-8">
            <div className="bg-[#0F2438]/95 backdrop-blur-md border border-sky-200/20 rounded-2xl overflow-hidden shadow-2xl">
              {/* Hero Family Vacation Illustration */}
              <div className="relative h-44 sm:h-52 w-full overflow-hidden bg-emerald-950">
                {!heroImgFailed ? (
                  <img
                    src={HERO_FAMILY_IMAGE}
                    alt="Ilustrasi keluarga Malaysia bercuti bersama di kawasan tanah tinggi dan air terjun"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover object-center"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-r from-emerald-800 via-teal-700 to-sky-800" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#0F2438] via-[#0F2438]/35 to-transparent" />
                <div className="absolute bottom-3 left-5 right-5">
                  <p className="text-xs font-semibold text-emerald-300 mb-0.5">
                    Bahasa Melayu Tahun 6 · Unit 2: Ke Sana ke Sini · SP 2.1.1
                  </p>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight text-balance">
                    Baling Bola dalam Bakul Jawapan
                  </h1>
                </div>
              </div>

              <div className="p-5 sm:p-6">
                <p className="text-sm text-slate-200 leading-relaxed mb-5">
                  Baca petikan <strong className="text-amber-300 font-semibold">Manfaat Percutian Keluarga</strong>, tafsir situasi dengan pantas, dan baling bola ke dalam bakul jawapan menggunakan gerakan tangan Google MediaPipe atau seretan tetikus.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-5">
                  <div>
                    <label htmlFor="player-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Nama Murid
                    </label>
                    <input
                      id="player-name"
                      type="text"
                      value={playerName}
                      onChange={(e) => onPlayerInfoChange(e.target.value, playerClass)}
                      placeholder="Contoh: Adam Darwish"
                      maxLength={28}
                      className="w-full px-3.5 py-2 text-sm text-white bg-[#17334E] border border-sky-200/20 rounded-xl placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    />
                  </div>
                  <div>
                    <label htmlFor="player-class" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Kelas
                    </label>
                    <select
                      id="player-class"
                      value={playerClass}
                      onChange={(e) => onPlayerInfoChange(playerName, e.target.value)}
                      className="w-full px-3.5 py-2 text-sm text-white bg-[#17334E] border border-sky-200/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    >
                      <option value="6 Bestari">6 Bestari</option>
                      <option value="6 Cemerlang">6 Cemerlang</option>
                      <option value="6 Bijak">6 Bijak</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={onStartGame}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Mula Bermain
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                  {cameraStatus !== 'active' && (
                    <button
                      type="button"
                      onClick={onStartCamera}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-500 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Camera className="w-4 h-4" aria-hidden="true" />
                      Aktifkan Kamera MediaPipe
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onOpenReading}
                    className="inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium text-amber-300 hover:text-amber-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" aria-hidden="true" />
                    Baca Rencana Dahulu
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PLAYING & FEEDBACK TOP QUESTION BANNER + 4 BASKETS */}
        {(phase === 'PLAYING' || phase === 'FEEDBACK') && (
          <>
            {/* Question Prompt Card */}
            <div className="relative z-20 px-4 sm:px-6 pt-4">
              <div className="max-w-3xl mx-auto bg-[#0E2236]/92 backdrop-blur-md border border-sky-200/20 rounded-xl px-5 py-3.5 shadow-lg">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-amber-300 mb-1">
                      {currentQuestion.clue ?? 'Soalan SP 2.1.1'} · Pilih Bakul Jawapan Tepat
                    </p>
                    <p className="text-sm sm:text-base font-semibold text-white leading-snug">
                      {currentQuestion.prompt}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={speakPrompt}
                    title="Dengar bacaan soalan"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sky-950 bg-sky-300 hover:bg-sky-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Dengar
                  </button>
                </div>
              </div>
            </div>

            {/* 4 Color-Coded Woven Basketball Baskets */}
            <div className="relative z-20 px-3 sm:px-6 my-auto pt-3 pb-4">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 max-w-4xl mx-auto">
                {currentQuestion.options.map((opt, idx) => {
                  const palette = BASKET_COLORS[idx % BASKET_COLORS.length];
                  const isTargeted = phase === 'PLAYING' && aimTargetIndex === idx;
                  const isCorrectOpt =
                    phase === 'FEEDBACK' && opt.id === currentQuestion.correctOptionId;
                  const isWrongChosen =
                    phase === 'FEEDBACK' &&
                    lastThrow &&
                    !lastThrow.isCorrect &&
                    lastThrow.chosenOptionLabel === opt.label;
                  const isShaking = netShakeIdx === idx;

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={phase !== 'PLAYING' || Boolean(flight?.active)}
                      onClick={() => launchBallToBasket(idx)}
                      className={`group relative flex flex-col items-center text-center rounded-xl overflow-hidden border transition-transform duration-150 cursor-pointer disabled:cursor-default shadow-lg ${
                        isTargeted
                          ? 'scale-[1.04] bg-white ring-4 ring-amber-400 border-amber-400'
                          : isCorrectOpt
                          ? 'bg-emerald-50 border-emerald-400 ring-4 ring-emerald-400'
                          : isWrongChosen
                          ? 'bg-rose-50 border-rose-400 ring-2 ring-rose-400'
                          : 'bg-white/95 border-white/60 hover:border-amber-300 hover:-translate-y-0.5'
                      } ${isShaking ? 'translate-y-1' : ''}`}
                    >
                      {/* Colored Backboard Header */}
                      <div
                        className="w-full py-1.5 px-2 flex items-center justify-center gap-1.5 text-white text-xs font-bold"
                        style={{ backgroundColor: palette.header }}
                      >
                        <span className="font-mono-num">BAKUL {opt.label}</span>
                      </div>

                      <div className="p-3 w-full flex flex-col items-center">
                        {/* Hoop Rim + Net SVG */}
                        <div className="w-full flex flex-col items-center mb-2">
                          <div
                            className="w-20 h-2.5 rounded-full shadow-xs"
                            style={{ backgroundColor: palette.rim }}
                          />
                          <svg
                            viewBox="0 0 80 30"
                            className={`w-16 h-6 transition-transform duration-200 ${
                              isShaking ? 'scale-y-120' : ''
                            }`}
                            aria-hidden="true"
                          >
                            <path
                              d="M 8 0 L 72 0 L 60 28 L 20 28 Z"
                              fill="rgba(241, 245, 249, 0.85)"
                              stroke="#94A3B8"
                              strokeWidth="2"
                            />
                            <line x1="20" y1="0" x2="28" y2="28" stroke="#94A3B8" strokeWidth="1.5" />
                            <line x1="40" y1="0" x2="40" y2="28" stroke="#94A3B8" strokeWidth="1.5" />
                            <line x1="60" y1="0" x2="52" y2="28" stroke="#94A3B8" strokeWidth="1.5" />
                            <line x1="14" y1="14" x2="66" y2="14" stroke="#94A3B8" strokeWidth="1.5" />
                          </svg>
                        </div>

                        <span className="text-xs sm:text-[13px] font-bold text-slate-900 leading-snug line-clamp-2">
                          {opt.shortTitle}
                        </span>

                        {isTargeted && (
                          <span className="mt-1.5 text-[11px] font-bold text-amber-700">
                            Sasaran Dikunci
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Score Pop Feedback */}
            {scorePop && (
              <div
                key={scorePop.id}
                className={`animate-pop-score pointer-events-none absolute left-1/2 top-[44%] z-30 px-4 py-1.5 rounded-lg font-display text-lg font-extrabold shadow-lg ${
                  scorePop.positive
                    ? 'bg-emerald-500 text-white'
                    : 'bg-rose-600 text-white'
                }`}
              >
                {scorePop.text}
              </div>
            )}

            {/* Bottom Launch Zone & Interactive Basketball */}
            {phase === 'PLAYING' && (
              <div className="relative h-36 w-full z-20">
                {/* MediaPipe Virtual Hand Aim Cursor */}
                {cameraStatus === 'active' && snapshot.handDetected && (
                  <div
                    className="absolute pointer-events-none z-20 -translate-x-1/2 -translate-y-1/2 transition-transform duration-75"
                    style={{
                      left: `${snapshot.cursorX * 100}%`,
                      top: `${Math.max(15, snapshot.cursorY * 100 - 30)}%`,
                    }}
                  >
                    <div
                      className={`w-9 h-9 rounded-full border-2 flex items-center justify-center shadow-md ${
                        snapshot.isPinching
                          ? 'border-amber-300 bg-amber-400/35 scale-90'
                          : 'border-emerald-300 bg-emerald-400/25'
                      }`}
                    >
                      <div className="w-2.5 h-2.5 rounded-full bg-white" />
                    </div>
                  </div>
                )}

                {/* Ground Shadow */}
                <div
                  className="absolute -translate-x-1/2 rounded-full bg-slate-950/45 blur-[3px] pointer-events-none"
                  style={{
                    left: `${ballPos.x}%`,
                    bottom: '22px',
                    width: flight?.active ? '36px' : '58px',
                    height: '12px',
                  }}
                />

                {/* Tactile Basketball */}
                <button
                  type="button"
                  onPointerDown={handleBallPointerDown}
                  aria-label="Bola Jawapan — seret atau guna isyarat tangan untuk membaling"
                  className={`absolute z-30 -translate-x-1/2 -translate-y-1/2 w-[68px] h-[68px] rounded-full shadow-xl flex items-center justify-center cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 ${
                    isDragging || gestureGrabbing ? 'scale-110 ring-4 ring-amber-400' : 'hover:scale-105'
                  }`}
                  style={{
                    left: `${ballPos.x}%`,
                    top: `${Math.min(70, Math.max(18, (ballPos.y - 60) * 2.2))}%`,
                    background:
                      'radial-gradient(circle at 30% 26%, #FED7AA 0%, #F97316 52%, #9A3412 100%)',
                  }}
                >
                  <svg viewBox="0 0 64 64" className="w-full h-full pointer-events-none" aria-hidden="true">
                    <circle cx="32" cy="32" r="30" fill="none" stroke="#7C2D12" strokeWidth="2.2" />
                    <path d="M 32 2 V 62" stroke="#7C2D12" strokeWidth="2.2" />
                    <path d="M 2 32 H 62" stroke="#7C2D12" strokeWidth="2.2" />
                    <path d="M 14 8 Q 28 32 14 56" fill="none" stroke="#7C2D12" strokeWidth="2.2" />
                    <path d="M 50 8 Q 36 32 50 56" fill="none" stroke="#7C2D12" strokeWidth="2.2" />
                  </svg>
                </button>

                <p className="absolute inset-x-0 bottom-2 text-center text-xs font-medium text-white drop-shadow pointer-events-none">
                  {cameraStatus === 'active'
                    ? 'Kepit jari untuk pegang bola dan lepas ke arah bakul · atau klik mana-mana bakul'
                    : 'Seret bola ke atas untuk membaling · atau klik terus pada bakul jawapan'}
                </p>
              </div>
            )}

            {/* FEEDBACK OVERLAY STRIP */}
            {phase === 'FEEDBACK' && lastThrow && (
              <div className="relative z-20 px-4 sm:px-6 pb-5">
                <div
                  className={`max-w-3xl mx-auto rounded-xl border p-4 sm:p-5 bg-[#0F2438]/95 backdrop-blur-md shadow-xl ${
                    lastThrow.isCorrect ? 'border-emerald-400/60' : 'border-rose-400/60'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        {lastThrow.isCorrect ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
                        ) : (
                          <XCircle className="w-5 h-5 text-rose-400 shrink-0" aria-hidden="true" />
                        )}
                        <h3 className="text-base font-bold text-white">
                          {lastThrow.isCorrect
                            ? `Jaringan Tepat! +${lastThrow.totalEarned} Mata`
                            : `Kurang Tepat · Jawapan Sebenar: Bakul ${lastThrow.correctOptionLabel}`}
                        </h3>
                      </div>

                      {lastThrow.isCorrect && (
                        <p className="text-xs font-mono-num text-emerald-300">
                          Asas +{lastThrow.basePoints} · Pantas +{lastThrow.speedBonus} · Kombo +{lastThrow.streakBonus}
                          {lastThrow.faceBonus > 0 ? ` · Senyuman Ceria +${lastThrow.faceBonus}` : ''}
                        </p>
                      )}

                      <p className="text-sm text-slate-200 leading-relaxed">
                        {currentQuestion.explanation}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={onNextQuestion}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {questionIndex + 1 >= totalQuestions ? 'Lihat Keputusan' : 'Soalan Seterusnya'}
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* SUMMARY STATE */}
        {phase === 'SUMMARY' && (
          <div className="relative z-20 m-auto max-w-xl w-full p-6 sm:p-8">
            <div className="bg-[#0F2438]/95 backdrop-blur-md border border-sky-200/20 rounded-2xl p-6 sm:p-7 shadow-2xl">
              <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold mb-1.5">
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>Tahniah, {playerName || 'Murid'} ({playerClass})</span>
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">
                Misi SP 2.1.1 Selesai
              </h2>
              <p className="text-sm text-slate-300 mb-5">
                Markah anda telah direkodkan secara langsung ke dalam Papan Pendahulu dan Grafik Prestasi.
              </p>

              <div className="grid grid-cols-3 gap-3 mb-6">
                <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-400/30">
                  <p className="text-xs text-emerald-200 mb-0.5">Jumlah Skor</p>
                  <p className="font-mono-num text-xl font-bold text-emerald-300">
                    {score.toLocaleString()}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-sky-500/15 border border-sky-400/30">
                  <p className="text-xs text-sky-200 mb-0.5">Ketepatan</p>
                  <p className="font-mono-num text-xl font-bold text-white">
                    {accuracyPct}%
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-400/30">
                  <p className="text-xs text-amber-200 mb-0.5">Kombo Terbaik</p>
                  <p className="font-mono-num text-xl font-bold text-amber-300">
                    {maxStreak}x
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onRestart}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  Main Semula
                </button>
                <button
                  type="button"
                  onClick={onOpenReading}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-500 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                  Semak Rencana
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
