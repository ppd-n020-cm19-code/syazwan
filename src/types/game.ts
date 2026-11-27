export type GamePhase = 'INTRO' | 'PLAYING' | 'FEEDBACK' | 'SUMMARY';

export type SkillCategory =
  | 'hubungan'
  | 'kenangan'
  | 'pengalaman'
  | 'ilmu';

export type CognitiveTier = 'Kenal Pasti Manfaat' | 'Fahami Tersurat' | 'Mentafsir KBAT';

export interface ReadingBenefit {
  id: SkillCategory;
  number: string;
  title: string;
  summary: string;
  keyPoints: string[];
  accentColor: string;
  surfaceTint: string;
  borderTint: string;
}

export interface BasketOption {
  id: string;
  label: string;
  shortTitle: string;
  category?: SkillCategory;
}

export interface GameQuestion {
  id: number;
  tier: CognitiveTier;
  skillFocus: SkillCategory;
  prompt: string;
  clue?: string;
  options: BasketOption[];
  correctOptionId: string;
  explanation: string;
}

export interface ThrowRecord {
  questionId: number;
  tier: CognitiveTier;
  skillFocus: SkillCategory;
  questionPrompt: string;
  chosenOptionLabel: string;
  correctOptionLabel: string;
  isCorrect: boolean;
  responseTimeSec: number;
  basePoints: number;
  speedBonus: number;
  streakBonus: number;
  faceBonus: number;
  totalEarned: number;
  cumulativeScore: number;
  streakAfter: number;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  className: string;
  score: number;
  accuracy: number;
  maxStreak: number;
  avgTimeSec: number;
  isCurrentUser?: boolean;
  updatedAt: string;
}

export interface GestureSnapshot {
  handDetected: boolean;
  faceDetected: boolean;
  /** Normalized 0..1 mirrored X (0 = left of arena, 1 = right of arena) */
  cursorX: number;
  /** Normalized 0..1 Y (0 = top, 1 = bottom) */
  cursorY: number;
  isPinching: boolean;
  isOpenPalm: boolean;
  /** Upward flick velocity (positive = fast upward flick) */
  upwardVelocity: number;
  isSmiling: boolean;
  smileScore: number;
  headTiltDeg: number;
  gestureLabel: string;
}
