import { QBANK_W1_4 } from './server-qbank-w1-4';
import { QBANK_W5_8 } from './server-qbank-w5-8';
import { QBANK_W9_12 } from './server-qbank-w9-12';
import type { QuizBankQuestion } from './server-qbank-types';

export type { QuizBankQuestion };

export const WEEKLY_QUIZ_BANK: Record<number, QuizBankQuestion[]> = {
  ...QBANK_W1_4,
  ...QBANK_W5_8,
  ...QBANK_W9_12,
};

export function getQuizBankCounts() {
  let totalMcq = 0;
  let totalNum = 0;
  const byWeek: Array<{ week: number; mcq: number; numerical: number; total: number }> = [];
  for (let w = 1; w <= 12; w++) {
    const list = WEEKLY_QUIZ_BANK[w] || [];
    const mcqCount = list.filter((q) => q.kind === 'mcq').length;
    const numCount = list.filter((q) => q.kind === 'numerical').length;
    totalMcq += mcqCount;
    totalNum += numCount;
    byWeek.push({ week: w, mcq: mcqCount, numerical: numCount, total: list.length });
  }
  return { totalWeeks: 12, totalMcq, totalNum, totalQuestions: totalMcq + totalNum, byWeek };
}

export function gradeNumericalAnswer(
  submitted: unknown,
  correctValue: number,
  tolerance: number
): boolean {
  if (submitted === null || submitted === undefined || submitted === '') return false;
  const cleaned = String(submitted).replace(/,/g, '').trim();
  if (!cleaned) return false;
  const numVal = Number(cleaned);
  if (!Number.isFinite(numVal)) return false;
  return Math.abs(numVal - correctValue) <= Math.max(0, tolerance);
}

export function findQuizBankQuestion(week: number, qId: string): QuizBankQuestion | undefined {
  return (WEEKLY_QUIZ_BANK[week] || []).find((q) => q.id === qId);
}

export function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
