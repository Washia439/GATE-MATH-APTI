export type Subject =
  | 'Engineering Mathematics'
  | 'Discrete Mathematics'
  | 'General Aptitude';

export type QuestionType = 'MCQ' | 'MSQ' | 'NAT';

export interface NatAnswerRange {
  min: number;
  max: number;
}

export type CorrectAnswer = number | number[] | NatAnswerRange;

export interface SourceReference {
  provider: string;
  url: string;
  subjectUrl?: string | null;
  detailUrl?: string | null;
}

export interface PyqQuestion {
  id: string;
  sourceId: number;
  year: number;
  set: string | null;
  exam: string;
  subject: Subject;
  topic: string;
  questionType: QuestionType;
  question: string;
  options: string[];
  correctAnswer: CorrectAnswer;
  marks: number;
  negativeMarking: number;
  explanation: string;
  sourceReference: SourceReference;
}

export interface YearManifestEntry {
  year: number;
  status: 'available' | 'unavailable';
  note: string | null;
  sets: string[];
  totalQuestions: number;
  totalMarks: number;
  subjectCounts: Record<Subject, number>;
  typeCounts: Record<QuestionType, number>;
  file: string;
}

export interface PyqYearFile extends Omit<YearManifestEntry, 'file'> {
  questions: PyqQuestion[];
}

export interface PyqManifest {
  schemaVersion: string;
  source: {
    name: string;
    url: string;
    shareLink: string;
    extractedAt: string;
  };
  yearRange: { start: number; end: number };
  subjects: Subject[];
  totalQuestions: number;
  subjectTotals: Record<Subject, number>;
  typeTotals: Record<QuestionType, number>;
  years: YearManifestEntry[];
}

export type UserAnswer = number | number[] | string | null;

export type TestMode =
  | 'full-year'
  | 'engineering-mathematics'
  | 'discrete-mathematics'
  | 'general-aptitude'
  | 'custom'
  | 'bookmarks'
  | 'mistakes';

export interface ActiveTestSession {
  sessionId: string;
  title: string;
  mode: TestMode;
  yearLabel?: string;
  questionIds: string[];
  answers: Record<string, UserAnswer>;
  markedForReview: Record<string, boolean>;
  visited: Record<string, boolean>;
  currentIndex: number;
  durationSeconds: number;
  remainingSeconds: number;
  isPaused: boolean;
  hasStarted: boolean;
  startedAt: number;
  lastUpdatedAt: number;
}

export interface QuestionEvaluation {
  questionId: string;
  subject: Subject;
  topic: string;
  year: number;
  questionType: QuestionType;
  marks: number;
  negativeMarking: number;
  userAnswer: UserAnswer;
  status: 'correct' | 'incorrect' | 'unattempted';
  marksAwarded: number;
  markedForReview: boolean;
}

export interface SubjectBreakdown {
  subject: Subject;
  totalQuestions: number;
  attempted: number;
  correct: number;
  incorrect: number;
  unattempted: number;
  marksObtained: number;
  maxMarks: number;
  accuracy: number;
}

export interface CompletedTestResult {
  resultId: string;
  sessionId: string;
  title: string;
  mode: TestMode;
  completedAt: number;
  durationSeconds: number;
  timeSpentSeconds: number;
  totalQuestions: number;
  attempted: number;
  correct: number;
  incorrect: number;
  unattempted: number;
  marksObtained: number;
  maxMarks: number;
  accuracy: number;
  subjectBreakdown: SubjectBreakdown[];
  evaluations: QuestionEvaluation[];
}

export interface QuestionProgressRecord {
  questionId: string;
  attempts: number;
  correctCount: number;
  lastStatus: 'correct' | 'incorrect';
  lastAnswer: UserAnswer;
  lastAttemptedAt: number;
}

export interface UserProgressState {
  bookmarks: string[];
  questionProgress: Record<string, QuestionProgressRecord>;
  activeTests: Record<string, ActiveTestSession>;
  completedTests: CompletedTestResult[];
  importedQuestions: PyqQuestion[];
}

export type NavSection =
  | 'dashboard'
  | 'year-wise'
  | 'engineering-mathematics'
  | 'discrete-mathematics'
  | 'general-aptitude'
  | 'mock-tests'
  | 'analytics'
  | 'bookmarks';
