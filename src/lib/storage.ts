import { reviewCards } from '../data/cards';

/* ──────────────────────────────────────────────────────────────
   Study · local progress store
   Everything is saved in localStorage under "study:state:v1".
   No account, no network, no tracking.
   ────────────────────────────────────────────────────────────── */

export type SkillLevel = 0 | 1 | 2;
export type Rating = 'again' | 'hard' | 'good' | 'easy';
export type TimerPreset = 25 | 50;

export type DailyGoal = { id: string; text: string; done: boolean };
export type DailyGoals = { date: string; items: DailyGoal[] };

export type ReviewItem = {
  due: string;
  interval: number;
  reps: number;
  lapses: number;
  lastRating?: Rating;
};

export type ReviewLog = { cardId: string; rating: Rating; date: string };

export type TimerState = {
  preset: TimerPreset;
  remainingSec: number;
  endAt: number | null;
  committedMin: number;
};

export type StudyState = {
  version: 1;
  activity: Record<string, number>;
  dailyGoals: DailyGoals;
  review: Record<string, ReviewItem>;
  reviewLog: ReviewLog[];
  skills: Record<string, SkillLevel>;
  readNotes: string[];
  lastRead: string | null;
  timer: TimerState;
};

export const STATE_KEY = 'study:state:v1';
export const THEME_KEY = 'study:theme';

const pad = (value: number) => String(value).padStart(2, '0');

/** Local calendar date, e.g. 2026-12-20. Never UTC (avoids off-by-one-day bugs). */
export function dayKey(offsetDays = 0, from = new Date()): string {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + offsetDays, 12, 0, 0, 0);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const todayKey = () => dayKey(0);

const DEFAULT_GOAL_TEXTS = [
  '精读一篇笔记，写下三句话总结',
  '完成一次主动回忆复习',
  '专注 25 分钟，不碰手机',
];

function makeDefaultGoals(): DailyGoal[] {
  return DEFAULT_GOAL_TEXTS.map((text, index) => ({
    id: `goal-${index + 1}`,
    text,
    done: false,
  }));
}

function emptyReview(now = new Date()): Record<string, ReviewItem> {
  const out: Record<string, ReviewItem> = {};
  for (const card of reviewCards) {
    out[card.id] = { due: dayKey(0, now), interval: 1, reps: 0, lapses: 0 };
  }
  return out;
}

function emptyState(now = new Date()): StudyState {
  return {
    version: 1,
    activity: {},
    dailyGoals: { date: dayKey(0, now), items: makeDefaultGoals() },
    review: emptyReview(now),
    reviewLog: [],
    skills: {},
    readNotes: [],
    lastRead: null,
    timer: { preset: 25, remainingSec: 25 * 60, endAt: null, committedMin: 0 },
  };
}

/** A gentle, clearly-labelled demo journey so the first visit feels alive. */
export function createDemoState(now = new Date()): StudyState {
  const state = emptyState(now);

  // Past six days of focus minutes (today starts at zero, ready for the timer).
  const sampleMinutes: Record<number, number> = { '-6': 20, '-5': 45, '-4': 0, '-3': 30, '-2': 60, '-1': 25 };
  for (const [offset, minutes] of Object.entries(sampleMinutes)) {
    if (minutes > 0) state.activity[dayKey(Number(offset), now)] = minutes;
  }

  // Six cards due today, the rest spread lightly into the following days.
  reviewCards.forEach((card, index) => {
    const offset = index < 6 ? 0 : index < 9 ? 1 : 4;
    state.review[card.id] = {
      due: dayKey(offset, now),
      interval: offset === 0 ? 1 : 3,
      reps: 0,
      lapses: 0,
    };
  });

  state.skills = {
    feynman: 2,
    pomodoro: 2,
    'active-recall': 1,
    zettelkasten: 1,
    'deep-work': 1,
    metacognition: 1,
  };
  state.readNotes = ['feynman-technique', 'active-recall'];
  state.lastRead = 'active-recall';
  return state;
}

export function createBlankState(now = new Date()): StudyState {
  return emptyState(now);
}

export function loadState(): StudyState {
  if (typeof localStorage === 'undefined') return createDemoState();
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) {
      const fresh = createDemoState();
      saveState(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw) as Partial<StudyState>;
    if (!parsed || parsed.version !== 1) throw new Error('Unknown state version');
    const base = createDemoState();
    const state: StudyState = {
      ...base,
      ...parsed,
      timer: { ...base.timer, ...(parsed.timer ?? {}) },
      dailyGoals: {
        date: parsed.dailyGoals?.date ?? base.dailyGoals.date,
        items: Array.isArray(parsed.dailyGoals?.items) ? parsed.dailyGoals.items : base.dailyGoals.items,
      },
      activity: parsed.activity && typeof parsed.activity === 'object' ? parsed.activity : {},
      review: parsed.review && typeof parsed.review === 'object' ? parsed.review : base.review,
      reviewLog: Array.isArray(parsed.reviewLog) ? parsed.reviewLog : [],
      skills: parsed.skills && typeof parsed.skills === 'object' ? parsed.skills : {},
      readNotes: Array.isArray(parsed.readNotes) ? parsed.readNotes : [],
      lastRead: typeof parsed.lastRead === 'string' ? parsed.lastRead : null,
    };
    // Make sure every card has a schedule entry.
    for (const card of reviewCards) {
      if (!state.review[card.id]) {
        state.review[card.id] = { due: todayKey(), interval: 1, reps: 0, lapses: 0 };
      }
    }
    return state;
  } catch {
    const fallback = createDemoState();
    saveState(fallback);
    return fallback;
  }
}

export function saveState(state: StudyState): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    /* Storage could be full or disabled — the page still works for this visit. */
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<StudyState>('study:state', { detail: state }));
  }
}

/** If the day rolled over while the tab stayed open, refresh today's checklist. */
export function ensureToday(state: StudyState, now = new Date()): void {
  const today = dayKey(0, now);
  if (state.dailyGoals.date !== today) {
    state.dailyGoals = { date: today, items: makeDefaultGoals() };
    saveState(state);
  }
}

/* ── Derived readings ───────────────────────────────────────── */

export function getTodayMinutes(state: StudyState, now = new Date()): number {
  return Math.round(state.activity[dayKey(0, now)] ?? 0);
}

export function getWeek(state: StudyState, now = new Date()) {
  const labels = ['日', '一', '二', '三', '四', '五', '六'];
  const days: { key: string; label: string; dateLabel: string; minutes: number; isToday: boolean }[] = [];
  for (let offset = -6; offset <= 0; offset++) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, 12);
    const key = dayKey(offset, now);
    days.push({
      key,
      label: labels[date.getDay()],
      dateLabel: `${date.getMonth() + 1}/${date.getDate()}`,
      minutes: Math.round(state.activity[key] ?? 0),
      isToday: offset === 0,
    });
  }
  return days;
}

export function getWeekTotal(state: StudyState, now = new Date()): number {
  return getWeek(state, now).reduce((sum, day) => sum + day.minutes, 0);
}

export function getStreak(state: StudyState, now = new Date()): number {
  // If today already has activity, count from today; otherwise keep yesterday's streak alive.
  let offset = (state.activity[dayKey(0, now)] ?? 0) > 0 ? 0 : -1;
  let streak = 0;
  while (streak < 3650 && (state.activity[dayKey(offset, now)] ?? 0) > 0) {
    streak++;
    offset--;
  }
  return streak;
}

/** Adds focus minutes to today's activity and returns how many were newly added. */
export function addFocusMinutes(state: StudyState, minutes: number, now = new Date()): number {
  const amount = Math.max(0, Math.floor(minutes));
  if (!amount) return 0;
  const key = dayKey(0, now);
  state.activity[key] = (state.activity[key] ?? 0) + amount;
  return amount;
}

export function getSkillCounts(state: StudyState) {
  const values = Object.values(state.skills);
  return {
    mastered: values.filter((level) => level === 2).length,
    lit: values.filter((level) => level > 0).length,
  };
}

export function setSkillLevel(state: StudyState, skillId: string, level: SkillLevel): void {
  if (level === 0) delete state.skills[skillId];
  else state.skills[skillId] = level;
  saveState(state);
}

export function getDueCards(state: StudyState, now = new Date()) {
  const today = dayKey(0, now);
  return reviewCards
    .filter((card) => (state.review[card.id]?.due ?? today) <= today)
    .sort((a, b) => {
      const dueCompare = (state.review[a.id]?.due ?? '').localeCompare(state.review[b.id]?.due ?? '');
      return dueCompare !== 0 ? dueCompare : a.id.localeCompare(b.id);
    });
}

export function getReviewedToday(state: StudyState, now = new Date()): number {
  const today = dayKey(0, now);
  return state.reviewLog.filter((entry) => entry.date === today).length;
}

export function previewInterval(item: ReviewItem | undefined, rating: Rating): number {
  const current = item ?? { due: todayKey(), interval: 1, reps: 0, lapses: 0 };
  switch (rating) {
    case 'again':
      return 1;
    case 'hard':
      return current.reps === 0 ? 1 : Math.max(1, Math.round(current.interval * 1.2));
    case 'good':
      return current.reps === 0 ? 3 : Math.max(2, Math.round(current.interval * 2.2));
    case 'easy':
      return current.reps === 0 ? 7 : Math.max(4, Math.round(current.interval * 3.2));
  }
}

export function rateCard(state: StudyState, cardId: string, rating: Rating, now = new Date()): ReviewItem {
  const prev = state.review[cardId] ?? { due: dayKey(0, now), interval: 1, reps: 0, lapses: 0 };
  const interval = previewInterval(prev, rating);
  const item: ReviewItem = {
    due: dayKey(interval, now),
    interval,
    reps: rating === 'again' ? 0 : prev.reps + 1,
    lapses: prev.lapses + (rating === 'again' ? 1 : 0),
    lastRating: rating,
  };
  state.review[cardId] = item;
  state.reviewLog.push({ cardId, rating, date: dayKey(0, now) });
  if (state.reviewLog.length > 300) state.reviewLog = state.reviewLog.slice(-300);
  saveState(state);
  return item;
}

export function markNoteRead(state: StudyState, slug: string, read: boolean): void {
  const set = new Set(state.readNotes);
  if (read) set.add(slug);
  else set.delete(slug);
  state.readNotes = Array.from(set);
  saveState(state);
}

export function noteStatusLabel(due?: ReviewItem, today = todayKey()): string {
  if (!due) return '今天到期';
  const diff = Math.round(
    (new Date(`${due}T12:00:00`).getTime() - new Date(`${today}T12:00:00`).getTime()) / 86400000,
  );
  if (diff <= 0) return diff === 0 ? '今天到期' : '待复习';
  if (diff === 1) return '明天复习';
  return `${diff} 天后`;
}
