export interface LessonTextbookChapter {
  lessonId: string;
  prerequisites: string[];
  introduction: string;
  deepDive: string[];
  architectureNote: string;
  mathFormula?: {
    title: string;
    expression: string;
    explanation: string;
  };
  useCase: string;
  commonFailures: string[];
  bestPractices: string[];
  exercise: string;
  references: Array<{ label: string; url: string }>;
  projectLink: string;
}
