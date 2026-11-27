import { useCallback, useEffect, useMemo, useState } from 'react';
import { GameArena } from './components/GameArena';
import { InteractiveCharts } from './components/InteractiveCharts';
import { LeaderboardPanel } from './components/LeaderboardPanel';
import { MirrorTracker } from './components/MirrorTracker';
import { ReadingPassageView } from './components/ReadingPassageView';
import { GAME_QUESTIONS, INITIAL_LEADERBOARD } from './data/curriculumData';
import { useMediaPipeTracker } from './hooks/useMediaPipeTracker';
import {
  BasketOption,
  GamePhase,
  LeaderboardEntry,
  ThrowRecord,
} from './types/game';
import { soundFx } from './utils/soundFx';

type ActiveSection = 'arena' | 'reading' | 'charts' | 'leaderboard';

const LEADERBOARD_STORAGE_KEY = 'sp211_manfaat_percutian_leaderboard_v1';
const PLAYER_INFO_STORAGE_KEY = 'sp211_manfaat_percutian_player_v1';

export default function App() {
  const [activeSection, setActiveSection] = useState<ActiveSection>('arena');
  const [phase, setPhase] = useState<GamePhase>('INTRO');
  const [questionIndex, setQuestionIndex] = useState<number>(0);
  const [score, setScore] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [maxStreak, setMaxStreak] = useState<number>(0);
  const [records, setRecords] = useState<ThrowRecord[]>([]);
  const [lastThrow, setLastThrow] = useState<ThrowRecord | null>(null);
  const [muted, setMuted] = useState<boolean>(false);

  const [playerInfo, setPlayerInfo] = useState<{ name: string; className: string }>(() => {
    try {
      const saved = localStorage.getItem(PLAYER_INFO_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignore storage error
    }
    return { name: 'Murid Tahun 6', className: '6 Bestari' };
  });

  const [sessionPlayerId] = useState<string>('current-player-session');

  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => {
    try {
      const saved = localStorage.getItem(LEADERBOARD_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as LeaderboardEntry[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return INITIAL_LEADERBOARD;
  });

  const {
    videoRef,
    mirrorCanvasRef,
    cameraStatus,
    errorMessage,
    snapshot,
    snapshotRef,
    startCamera,
    stopCamera,
  } = useMediaPipeTracker();

  const currentQuestion = GAME_QUESTIONS[questionIndex] ?? GAME_QUESTIONS[0];

  const handlePlayerInfoChange = useCallback((name: string, className: string) => {
    const next = { name, className };
    setPlayerInfo(next);
    try {
      localStorage.setItem(PLAYER_INFO_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage error
    }
  }, []);

  const syncLeaderboard = useCallback(
    (nextScore: number, nextRecords: ThrowRecord[], nextMaxStreak: number) => {
      const correctCount = nextRecords.filter((r) => r.isCorrect).length;
      const accuracy =
        nextRecords.length > 0
          ? Math.round((correctCount / nextRecords.length) * 100)
          : 0;
      const avgTimeSec =
        nextRecords.length > 0
          ? Number(
              (
                nextRecords.reduce((s, r) => s + r.responseTimeSec, 0) /
                nextRecords.length
              ).toFixed(1)
            )
          : 0;

      setLeaderboard((prev) => {
        const cleanName = playerInfo.name.trim() || 'Murid Tahun 6';
        const existingIdx = prev.findIndex((e) => e.id === sessionPlayerId);
        const updatedEntry: LeaderboardEntry = {
          id: sessionPlayerId,
          name: cleanName,
          className: playerInfo.className,
          score: nextScore,
          accuracy,
          maxStreak: nextMaxStreak,
          avgTimeSec,
          isCurrentUser: true,
          updatedAt: 'Masa Sebenar',
        };

        const nextList =
          existingIdx >= 0
            ? prev.map((e, i) => (i === existingIdx ? updatedEntry : e))
            : [...prev, updatedEntry];

        try {
          localStorage.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify(nextList));
        } catch {
          // Ignore storage error
        }
        return nextList;
      });
    },
    [playerInfo.name, playerInfo.className, sessionPlayerId]
  );

  const handleStartGame = useCallback(() => {
    setActiveSection('arena');
    setQuestionIndex(0);
    setScore(0);
    setStreak(0);
    setMaxStreak(0);
    setRecords([]);
    setLastThrow(null);
    setPhase('PLAYING');
  }, []);

  const handleAnswerSubmitted = useCallback(
    (chosenOption: BasketOption, responseTimeSec: number, usedSmileBonus: boolean) => {
      const isCorrect = chosenOption.id === currentQuestion.correctOptionId;
      const correctOpt = currentQuestion.options.find(
        (o) => o.id === currentQuestion.correctOptionId
      );

      let nextStreak = 0;
      let basePoints = 0;
      let speedBonus = 0;
      let streakBonus = 0;
      let faceBonus = 0;

      if (isCorrect) {
        nextStreak = streak + 1;
        basePoints = 100;
        speedBonus = Math.min(50, Math.max(0, Math.round((8 - responseTimeSec) * 7)));
        streakBonus = Math.max(0, (nextStreak - 1) * 25);
        faceBonus = usedSmileBonus ? 15 : 0;
        soundFx.playScore(nextStreak);
      } else {
        nextStreak = 0;
        soundFx.playMiss();
      }

      const totalEarned = basePoints + speedBonus + streakBonus + faceBonus;
      const nextScore = score + totalEarned;
      const nextMaxStreak = Math.max(maxStreak, nextStreak);

      const newRecord: ThrowRecord = {
        questionId: currentQuestion.id,
        tier: currentQuestion.tier,
        skillFocus: currentQuestion.skillFocus,
        questionPrompt: currentQuestion.prompt,
        chosenOptionLabel: chosenOption.label,
        correctOptionLabel: correctOpt?.label ?? 'A',
        isCorrect,
        responseTimeSec,
        basePoints,
        speedBonus,
        streakBonus,
        faceBonus,
        totalEarned,
        cumulativeScore: nextScore,
        streakAfter: nextStreak,
      };

      const nextRecords = [...records, newRecord];
      setScore(nextScore);
      setStreak(nextStreak);
      setMaxStreak(nextMaxStreak);
      setRecords(nextRecords);
      setLastThrow(newRecord);
      setPhase('FEEDBACK');

      syncLeaderboard(nextScore, nextRecords, nextMaxStreak);
    },
    [currentQuestion, streak, score, maxStreak, records, syncLeaderboard]
  );

  const handleNextQuestion = useCallback(() => {
    if (questionIndex + 1 >= GAME_QUESTIONS.length) {
      soundFx.playVictory();
      setPhase('SUMMARY');
    } else {
      setQuestionIndex((prev) => prev + 1);
      setPhase('PLAYING');
    }
  }, [questionIndex]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundFx.muted = next;
      return next;
    });
  }, []);

  const handleResetCustomScores = useCallback(() => {
    setLeaderboard(INITIAL_LEADERBOARD);
    try {
      localStorage.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify(INITIAL_LEADERBOARD));
    } catch {
      // Ignore storage error
    }
  }, []);

  const handleNavClick = (section: ActiveSection) => {
    setActiveSection(section);
    if (section === 'charts') {
      document.getElementById('charts-section')?.scrollIntoView({ behavior: 'smooth' });
    } else if (section === 'leaderboard') {
      document.getElementById('leaderboard-section')?.scrollIntoView({ behavior: 'smooth' });
    } else if (section === 'arena') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    if (records.length > 0) {
      syncLeaderboard(score, records, maxStreak);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerInfo.name, playerInfo.className]);

  const summaryAccuracy = useMemo(() => {
    if (records.length === 0) return 0;
    return Math.round((records.filter((r) => r.isCorrect).length / records.length) * 100);
  }, [records]);

  return (
    <div className="min-h-screen flex flex-col text-slate-100">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 bg-[#0D2338]/95 backdrop-blur-md border-b border-sky-200/12">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('arena');
            }}
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Baling &amp; Baca
          </a>

          {/* Zone 2: 4 concise single-line navigation links */}
          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300"
          >
            <button
              type="button"
              onClick={() => handleNavClick('arena')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === 'arena' ? 'text-emerald-300 underline underline-offset-4' : ''
              }`}
            >
              Arena Permainan
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('reading')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === 'reading' ? 'text-emerald-300 underline underline-offset-4' : ''
              }`}
            >
              Nota Rencana
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('charts')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === 'charts' ? 'text-emerald-300 underline underline-offset-4' : ''
              }`}
            >
              Grafik Prestasi
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('leaderboard')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === 'leaderboard' ? 'text-emerald-300 underline underline-offset-4' : ''
              }`}
            >
              Papan Pendahulu
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleStartGame}
              className="px-4 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {phase === 'INTRO' ? 'Mula Main' : 'Main Semula'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main id="top" className="flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Clean unboxed context strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-white">Manfaat Percutian Keluarga</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span>Bahasa Melayu Tahun 6 (SP 2.1.1)</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span className="text-sky-300">Google MediaPipe Hand &amp; Face Tracking</span>
          </div>
          {records.length > 0 && (
            <div className="font-mono-num text-emerald-300">
              Kemajuan: {records.length}/{GAME_QUESTIONS.length} · Ketepatan: {summaryAccuracy}%
            </div>
          )}
        </div>

        {/* Two-Zone Split Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Primary Stage (8 cols) */}
          <div className="lg:col-span-8 space-y-6">
            {activeSection === 'reading' ? (
              <ReadingPassageView onBackToGame={() => setActiveSection('arena')} />
            ) : (
              <GameArena
                phase={phase}
                playerName={playerInfo.name}
                playerClass={playerInfo.className}
                onPlayerInfoChange={handlePlayerInfoChange}
                currentQuestion={currentQuestion}
                questionIndex={questionIndex}
                totalQuestions={GAME_QUESTIONS.length}
                score={score}
                streak={streak}
                maxStreak={maxStreak}
                lastThrow={lastThrow}
                cameraStatus={cameraStatus}
                snapshotRef={snapshotRef}
                snapshot={snapshot}
                muted={muted}
                onToggleMute={handleToggleMute}
                onStartGame={handleStartGame}
                onStartCamera={startCamera}
                onAnswerSubmitted={handleAnswerSubmitted}
                onNextQuestion={handleNextQuestion}
                onRestart={handleStartGame}
                onOpenReading={() => setActiveSection('reading')}
                records={records}
              />
            )}

            {/* Real-Time Interactive Charts */}
            <div id="charts-section">
              <InteractiveCharts
                records={records}
                totalQuestions={GAME_QUESTIONS.length}
              />
            </div>
          </div>

          {/* Right Control & Proof Deck (4 cols) */}
          <aside className="lg:col-span-4 space-y-6">
            <MirrorTracker
              videoRef={videoRef}
              mirrorCanvasRef={mirrorCanvasRef}
              cameraStatus={cameraStatus}
              errorMessage={errorMessage}
              snapshot={snapshot}
              onStartCamera={startCamera}
              onStopCamera={stopCamera}
            />

            <div id="leaderboard-section">
              <LeaderboardPanel
                entries={leaderboard}
                currentPlayerId={sessionPlayerId}
                onResetCustomScores={handleResetCustomScores}
              />
            </div>
          </aside>
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-sky-200/10 bg-[#081726] mt-8">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
          <span>Bahasa Melayu Tahun 6 · Unit 2: Ke Sana ke Sini (SP 2.1.1)</span>
          <button
            type="button"
            onClick={() => handleNavClick(activeSection === 'reading' ? 'arena' : 'reading')}
            className="text-emerald-300 hover:text-emerald-200 font-medium cursor-pointer"
          >
            {activeSection === 'reading' ? 'Buka Arena Permainan' : 'Lihat Teks Rencana'}
          </button>
        </div>
      </footer>
    </div>
  );
}
