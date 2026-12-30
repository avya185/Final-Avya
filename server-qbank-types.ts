export interface QuizBankQuestion {
  id: string;
  week: number;
  kind: 'mcq' | 'numerical';
  marks: number; // Default: MCQ = 2 (×20 = 40), Numerical = 12 (×5 = 60) -> Total = 100
  topic: string;
  prompt: string;
  options?: string[]; // Exactly 4 for MCQ
  correctIndex?: number; // 0..3 for MCQ
  correctValue?: number; // Exact numeric answer for numerical
  tolerance?: number; // +/- accepted tolerance
  unit?: string; // e.g., USD, ms, req/s, MB, %, tokens
  explanation: string;
}

export function mcq(
  week: number,
  n: number,
  topic: string,
  prompt: string,
  options: [string, string, string, string],
  correctIndex: 0 | 1 | 2 | 3,
  explanation: string
): QuizBankQuestion {
  return {
    id: `w${week}-mcq-${n}`,
    week,
    kind: 'mcq',
    marks: 2,
    topic,
    prompt,
    options,
    correctIndex,
    explanation,
  };
}

export function num(
  week: number,
  n: number,
  topic: string,
  prompt: string,
  correctValue: number,
  tolerance: number,
  unit: string,
  explanation: string
): QuizBankQuestion {
  return {
    id: `w${week}-num-${n}`,
    week,
    kind: 'numerical',
    marks: 12,
    topic,
    prompt,
    correctValue,
    tolerance,
    unit,
    explanation,
  };
}
