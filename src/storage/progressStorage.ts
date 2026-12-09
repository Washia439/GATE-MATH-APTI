import type {
  ActiveTestSession,
  CompletedTestResult,
  PyqQuestion,
  QuestionProgressRecord,
  UserAnswer,
  UserProgressState,
} from '../types/pyq';

const STORAGE_KEY = 'rosette_gate_pyq_v1';

const DEFAULT_STATE: UserProgressState = {
  bookmarks: [],
  questionProgress: {},
  activeTests: {},
  completedTests: [],
  importedQuestions: [],
};

export function loadProgressState(): UserProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw) as Partial<UserProgressState>;
    return {
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      questionProgress: parsed.questionProgress ?? {},
      activeTests: parsed.activeTests ?? {},
      completedTests: Array.isArray(parsed.completedTests) ? parsed.completedTests : [],
      importedQuestions: Array.isArray(parsed.importedQuestions) ? parsed.importedQuestions : [],
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export function saveProgressState(state: UserProgressState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function toggleBookmarkInState(
  state: UserProgressState,
  questionId: string
): UserProgressState {
  const exists = state.bookmarks.includes(questionId);
  const bookmarks = exists
    ? state.bookmarks.filter((id) => id !== questionId)
    : [questionId, ...state.bookmarks];
  return { ...state, bookmarks };
}

export function upsertActiveTestInState(
  state: UserProgressState,
  session: ActiveTestSession
): UserProgressState {
  return {
    ...state,
    activeTests: {
      ...state.activeTests,
      [session.sessionId]: {
        ...session,
        lastUpdatedAt: Date.now(),
      },
    },
  };
}

export function removeActiveTestFromState(
  state: UserProgressState,
  sessionId: string
): UserProgressState {
  const next = { ...state.activeTests };
  delete next[sessionId];
  return { ...state, activeTests: next };
}

export function recordSingleQuestionAttempt(
  state: UserProgressState,
  questionId: string,
  isCorrect: boolean,
  answer: UserAnswer
): UserProgressState {
  const prev: QuestionProgressRecord | undefined = state.questionProgress[questionId];
  const nextRecord: QuestionProgressRecord = {
    questionId,
    attempts: (prev?.attempts ?? 0) + 1,
    correctCount: (prev?.correctCount ?? 0) + (isCorrect ? 1 : 0),
    lastStatus: isCorrect ? 'correct' : 'incorrect',
    lastAnswer: answer,
    lastAttemptedAt: Date.now(),
  };
  return {
    ...state,
    questionProgress: {
      ...state.questionProgress,
      [questionId]: nextRecord,
    },
  };
}

export function recordCompletedTestInState(
  state: UserProgressState,
  result: CompletedTestResult
): UserProgressState {
  const nextActive = { ...state.activeTests };
  delete nextActive[result.sessionId];

  const nextProgress = { ...state.questionProgress };
  for (const ev of result.evaluations) {
    if (ev.status === 'unattempted') continue;
    const prev = nextProgress[ev.questionId];
    nextProgress[ev.questionId] = {
      questionId: ev.questionId,
      attempts: (prev?.attempts ?? 0) + 1,
      correctCount: (prev?.correctCount ?? 0) + (ev.status === 'correct' ? 1 : 0),
      lastStatus: ev.status,
      lastAnswer: ev.userAnswer,
      lastAttemptedAt: result.completedAt,
    };
  }

  return {
    ...state,
    activeTests: nextActive,
    questionProgress: nextProgress,
    completedTests: [result, ...state.completedTests],
  };
}

export function appendImportedQuestionsInState(
  state: UserProgressState,
  questions: PyqQuestion[]
): UserProgressState {
  const map = new Map<string, PyqQuestion>();
  for (const q of state.importedQuestions) map.set(q.id, q);
  for (const q of questions) map.set(q.id, q);
  return {
    ...state,
    importedQuestions: Array.from(map.values()),
  };
}
