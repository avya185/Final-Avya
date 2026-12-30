import type { LessonTextbookChapter } from './lessonChaptersTypes';
import { CHAPTERS_W1_4 } from './lessonChaptersW1_4';
import { CHAPTERS_W5_8 } from './lessonChaptersW5_8';
import { CHAPTERS_W9_12 } from './lessonChaptersW9_12';

export type { LessonTextbookChapter } from './lessonChaptersTypes';

export const ALL_LESSON_CHAPTERS: LessonTextbookChapter[] = [
  ...CHAPTERS_W1_4,
  ...CHAPTERS_W5_8,
  ...CHAPTERS_W9_12,
];

const CHAPTER_MAP = new Map<string, LessonTextbookChapter>(
  ALL_LESSON_CHAPTERS.map((ch) => [ch.lessonId, ch])
);

export function getLessonChapter(lessonId: string): LessonTextbookChapter | undefined {
  return CHAPTER_MAP.get(lessonId);
}
