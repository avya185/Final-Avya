// Deterministic IST (Asia/Kolkata, UTC+05:30) cohort & weekly assignment scheduler.
// Rules:
// 1. Course Start Date = upcoming Monday 00:00:00 IST after enrollment date
//    (Sun -> +1d, Mon -> +7d, Tue -> +6d, Wed -> +5d, Thu -> +4d, Fri -> +3d, Sat -> +2d).
// 2. For every week w (1..12):
//    - Week starts on Monday 00:00:00 IST
//    - Weekly assignment delivered on Monday 00:00:00 IST (weekStart)
//    - Last date of submission is Sunday 23:59:59.999 IST ("Sunday midnight", weekStart + 6 days)
//    - After Sunday midnight, no submission is allowed and missed assignments are automatically marked 0.

const IST_OFFSET_MS = 330 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface IstDateParts {
  y: number;
  m: number; // 1..12
  d: number; // 1..31
  dow: number; // 0=Sun..6=Sat
}

export interface WeeklyScheduleSlot {
  week: number;
  weekStart: Date;
  releaseAt: Date; // Monday 00:00:00 IST
  deadlineAt: Date; // Sunday 23:59:59.999 IST
  status: 'upcoming' | 'open' | 'past_due';
}

export interface CourseScheduleInfo {
  enrolledAt: Date;
  cohortStart: Date;
  hasStarted: boolean;
  activeWeekNumber: number; // 0 before start, 1..12 once started
  weeks: WeeklyScheduleSlot[];
  countdownMode: 'course_start' | 'assignment_release' | 'assignment_deadline' | 'completed';
  countdownLabel: string;
  countdownTarget: Date | null;
  countdownMs: number;
}

export function getIstDateParts(input: Date | string | number): IstDateParts {
  const date = input instanceof Date ? input : new Date(input);
  const shifted = new Date(date.getTime() + IST_OFFSET_MS);
  return {
    y: shifted.getUTCFullYear(),
    m: shifted.getUTCMonth() + 1,
    d: shifted.getUTCDate(),
    dow: shifted.getUTCDay(),
  };
}

export function makeIstDate(
  y: number,
  m: number,
  d: number,
  hh = 0,
  mm = 0,
  ss = 0,
  ms = 0
): Date {
  return new Date(Date.UTC(y, m - 1, d, hh, mm, ss, ms) - IST_OFFSET_MS);
}

export function getUpcomingMondayStart(enrolledAtInput: Date | string): Date {
  const parts = getIstDateParts(enrolledAtInput);
  const daysToNextMonday = (8 - parts.dow) % 7 || 7;
  const startMidnightIst = makeIstDate(parts.y, parts.m, parts.d, 0, 0, 0, 0);
  return new Date(startMidnightIst.getTime() + daysToNextMonday * DAY_MS);
}

export function getCourseSchedule(
  enrolledAtIso: string,
  nowMs: number = Date.now(),
  totalWeeks = 12
): CourseScheduleInfo {
  const enrolledAt = new Date(enrolledAtIso);
  const validEnrolled = Number.isNaN(enrolledAt.getTime()) ? new Date(nowMs) : enrolledAt;
  const cohortStart = getUpcomingMondayStart(validEnrolled);
  const startMs = cohortStart.getTime();
  const hasStarted = nowMs >= startMs;

  const activeWeekNumber = hasStarted
    ? Math.min(totalWeeks, Math.floor((nowMs - startMs) / (7 * DAY_MS)) + 1)
    : 0;

  const weeks: WeeklyScheduleSlot[] = Array.from({ length: totalWeeks }, (_, idx) => {
    const week = idx + 1;
    const weekStart = new Date(startMs + idx * 7 * DAY_MS);
    const releaseAt = new Date(weekStart.getTime()); // Monday 00:00:00 IST
    const deadlineAt = new Date(weekStart.getTime() + 6 * DAY_MS + (DAY_MS - 1)); // Sunday 23:59:59.999 IST
    const status: WeeklyScheduleSlot['status'] =
      nowMs < releaseAt.getTime()
        ? 'upcoming'
        : nowMs <= deadlineAt.getTime()
        ? 'open'
        : 'past_due';
    return { week, weekStart, releaseAt, deadlineAt, status };
  });

  let countdownMode: CourseScheduleInfo['countdownMode'] = 'completed';
  let countdownLabel = 'All 12 weeks completed';
  let countdownTarget: Date | null = null;
  let countdownMs = 0;

  if (!hasStarted) {
    countdownMode = 'course_start';
    countdownLabel = 'Course starts in';
    countdownTarget = cohortStart;
    countdownMs = Math.max(0, startMs - nowMs);
  } else {
    const openSlot = weeks.find((w) => w.status === 'open');
    const nextUpcoming = weeks.find((w) => w.status === 'upcoming');
    if (openSlot) {
      countdownMode = 'assignment_deadline';
      countdownLabel = `Week ${openSlot.week} submission closes in`;
      countdownTarget = openSlot.deadlineAt;
      countdownMs = Math.max(0, openSlot.deadlineAt.getTime() - nowMs);
    } else if (nextUpcoming) {
      countdownMode = 'assignment_release';
      countdownLabel = `Week ${nextUpcoming.week} assignment delivers in`;
      countdownTarget = nextUpcoming.releaseAt;
      countdownMs = Math.max(0, nextUpcoming.releaseAt.getTime() - nowMs);
    }
  }

  return {
    enrolledAt: validEnrolled,
    cohortStart,
    hasStarted,
    activeWeekNumber,
    weeks,
    countdownMode,
    countdownLabel,
    countdownTarget,
    countdownMs,
  };
}

export function formatCountdownParts(ms: number) {
  const clamped = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(clamped / 86400);
  const hours = Math.floor((clamped % 86400) / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;
  return {
    days,
    hours: String(hours).padStart(2, '0'),
    minutes: String(minutes).padStart(2, '0'),
    seconds: String(seconds).padStart(2, '0'),
  };
}

export function formatIstDate(date: Date | string, includeWeekday = true): string {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    ...(includeWeekday ? { weekday: 'short' } : {}),
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export interface SundayExamWindowInfo {
  isOpen: boolean;
  windowStart: Date; // Sunday 10:00:00.000 IST
  windowEnd: Date; // Sunday 13:00:00.000 IST
  nextWindowStart: Date;
  nextWindowEnd: Date;
  msUntilOpen: number;
  msUntilClose: number;
  label: string;
}

/**
 * Computes the formal Major Examination live slot:
 *   Every Sunday from 10:00 AM IST to 1:00 PM IST (exact 3 hours).
 */
export function getSundayExamWindow(nowMs: number = Date.now()): SundayExamWindowInfo {
  const parts = getIstDateParts(nowMs);
  const sundayStartIst = makeIstDate(parts.y, parts.m, parts.d, 10, 0, 0, 0);
  const sundayEndIst = makeIstDate(parts.y, parts.m, parts.d, 13, 0, 0, 0);

  if (parts.dow === 0 && nowMs >= sundayStartIst.getTime() && nowMs < sundayEndIst.getTime()) {
    return {
      isOpen: true,
      windowStart: sundayStartIst,
      windowEnd: sundayEndIst,
      nextWindowStart: sundayStartIst,
      nextWindowEnd: sundayEndIst,
      msUntilOpen: 0,
      msUntilClose: Math.max(0, sundayEndIst.getTime() - nowMs),
      label: 'OPEN NOW · Sunday 10:00 AM – 1:00 PM IST (3 Hours)',
    };
  }

  let daysUntilSunday = (7 - parts.dow) % 7;
  if (parts.dow === 0 && nowMs >= sundayEndIst.getTime()) {
    daysUntilSunday = 7;
  }
  const nextWindowStart = new Date(sundayStartIst.getTime() + daysUntilSunday * DAY_MS);
  const nextWindowEnd = new Date(sundayEndIst.getTime() + daysUntilSunday * DAY_MS);

  return {
    isOpen: false,
    windowStart: nextWindowStart,
    windowEnd: nextWindowEnd,
    nextWindowStart,
    nextWindowEnd,
    msUntilOpen: Math.max(0, nextWindowStart.getTime() - nowMs),
    msUntilClose: 0,
    label: `Sunday 10:00 AM – 1:00 PM IST (3 Hours)`,
  };
}

export function formatIstDateTime(date: Date | string): string {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '—';
  return (
    d.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }) + ' IST'
  );
}
