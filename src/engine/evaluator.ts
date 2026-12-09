import type {
  ActiveTestSession,
  CompletedTestResult,
  NatAnswerRange,
  PyqQuestion,
  QuestionEvaluation,
  Subject,
  SubjectBreakdown,
  UserAnswer,
} from '../types/pyq';

const ALL_SUBJECTS: Subject[] = [
  'Engineering Mathematics',
  'Discrete Mathematics',
  'General Aptitude',
];

export function roundMarks(value: number): number {
  const rounded = Math.round(value * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function isAnswerAttempted(
  questionType: PyqQuestion['questionType'],
  answer: UserAnswer | undefined
): boolean {
  if (answer === null || answer === undefined) return false;
  if (questionType === 'MCQ') {
    return typeof answer === 'number' && answer >= 0;
  }
  if (questionType === 'MSQ') {
    return Array.isArray(answer) && answer.length > 0;
  }
  if (questionType === 'NAT') {
    return typeof answer === 'string' && answer.trim().length > 0;
  }
  return false;
}

export function parseNatInput(raw: string): number | null {
  const cleaned = raw.trim().replace(/,/g, '');
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function isAnswerCorrect(question: PyqQuestion, answer: UserAnswer | undefined): boolean {
  if (!isAnswerAttempted(question.questionType, answer)) return false;

  if (question.questionType === 'MCQ') {
    return typeof answer === 'number' && answer === (question.correctAnswer as number);
  }

  if (question.questionType === 'MSQ') {
    if (!Array.isArray(answer)) return false;
    const expected = [...(question.correctAnswer as number[])].sort((a, b) => a - b);
    const actual = Array.from(new Set(answer)).sort((a, b) => a - b);
    if (expected.length !== actual.length) return false;
    return expected.every((val, idx) => val === actual[idx]);
  }

  if (question.questionType === 'NAT') {
    if (typeof answer !== 'string') return false;
    const val = parseNatInput(answer);
    if (val === null) return false;
    const range = question.correctAnswer as NatAnswerRange;
    const lo = Math.min(range.min, range.max);
    const hi = Math.max(range.min, range.max);
    // Small epsilon handles IEEE-754 decimal input representations cleanly
    const eps = 1e-6;
    return val >= lo - eps && val <= hi + eps;
  }

  return false;
}

export function getNegativePenalty(question: PyqQuestion): number {
  if (question.questionType !== 'MCQ') return 0;
  if (question.negativeMarking > 0) return question.negativeMarking;
  return question.marks / 3;
}

export function evaluateQuestion(
  question: PyqQuestion,
  userAnswer: UserAnswer | undefined,
  markedForReview = false
): QuestionEvaluation {
  const attempted = isAnswerAttempted(question.questionType, userAnswer);
  if (!attempted) {
    return {
      questionId: question.id,
      subject: question.subject,
      topic: question.topic,
      year: question.year,
      questionType: question.questionType,
      marks: question.marks,
      negativeMarking: getNegativePenalty(question),
      userAnswer: null,
      status: 'unattempted',
      marksAwarded: 0,
      markedForReview,
    };
  }

  const correct = isAnswerCorrect(question, userAnswer);
  // GATE rule: MCQ has -1/3 negative marking per mark; MSQ and NAT have NO negative marking.
  const exactPenalty = question.questionType === 'MCQ' ? question.marks / 3 : 0;
  const marksAwarded = correct ? question.marks : exactPenalty > 0 ? -exactPenalty : 0;

  return {
    questionId: question.id,
    subject: question.subject,
    topic: question.topic,
    year: question.year,
    questionType: question.questionType,
    marks: question.marks,
    negativeMarking: exactPenalty,
    userAnswer: userAnswer ?? null,
    status: correct ? 'correct' : 'incorrect',
    marksAwarded,
    markedForReview,
  };
}

export function evaluateTestSession(
  session: ActiveTestSession,
  questionMap: Map<string, PyqQuestion>
): CompletedTestResult {
  const evaluations: QuestionEvaluation[] = [];
  let maxMarks = 0;
  let rawMarksObtained = 0;
  let correct = 0;
  let incorrect = 0;
  let unattempted = 0;

  for (const qId of session.questionIds) {
    const q = questionMap.get(qId);
    if (!q) continue;
    maxMarks += q.marks;
    const ev = evaluateQuestion(
      q,
      session.answers[qId],
      Boolean(session.markedForReview[qId])
    );
    evaluations.push(ev);
    rawMarksObtained += ev.marksAwarded;
    if (ev.status === 'correct') correct += 1;
    else if (ev.status === 'incorrect') incorrect += 1;
    else unattempted += 1;
  }

  const totalQuestions = evaluations.length;
  const attempted = correct + incorrect;
  const accuracy = attempted > 0 ? Math.round((correct / attempted) * 1000) / 10 : 0;

  const subjectBreakdown: SubjectBreakdown[] = ALL_SUBJECTS.map((subject) => {
    const subEvals = evaluations.filter((e) => e.subject === subject);
    const subCorrect = subEvals.filter((e) => e.status === 'correct').length;
    const subIncorrect = subEvals.filter((e) => e.status === 'incorrect').length;
    const subUnattempted = subEvals.filter((e) => e.status === 'unattempted').length;
    const subAttempted = subCorrect + subIncorrect;
    const subMaxMarks = subEvals.reduce((acc, e) => acc + e.marks, 0);
    const subMarksObtained = roundMarks(
      subEvals.reduce((acc, e) => acc + e.marksAwarded, 0)
    );
    return {
      subject,
      totalQuestions: subEvals.length,
      attempted: subAttempted,
      correct: subCorrect,
      incorrect: subIncorrect,
      unattempted: subUnattempted,
      marksObtained: subMarksObtained,
      maxMarks: subMaxMarks,
      accuracy:
        subAttempted > 0 ? Math.round((subCorrect / subAttempted) * 1000) / 10 : 0,
    };
  }).filter((b) => b.totalQuestions > 0);

  const timeSpentSeconds = Math.max(0, session.durationSeconds - session.remainingSeconds);

  return {
    resultId: `res-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    sessionId: session.sessionId,
    title: session.title,
    mode: session.mode,
    completedAt: Date.now(),
    durationSeconds: session.durationSeconds,
    timeSpentSeconds,
    totalQuestions,
    attempted,
    correct,
    incorrect,
    unattempted,
    marksObtained: roundMarks(rawMarksObtained),
    maxMarks,
    accuracy,
    subjectBreakdown,
    evaluations,
  };
}

export function formatOptionLabel(index: number): string {
  return String.fromCharCode(65 + index);
}

export function formatCorrectAnswerText(question: PyqQuestion): string {
  if (question.questionType === 'MCQ') {
    return `Option ${formatOptionLabel(question.correctAnswer as number)}`;
  }
  if (question.questionType === 'MSQ') {
    const indices = question.correctAnswer as number[];
    return indices.map((i) => `Option ${formatOptionLabel(i)}`).join(', ');
  }
  const range = question.correctAnswer as NatAnswerRange;
  return range.min === range.max ? `${range.min}` : `${range.min} to ${range.max}`;
}

export function formatUserAnswerText(question: PyqQuestion, ans: UserAnswer | undefined): string {
  if (!isAnswerAttempted(question.questionType, ans)) return 'Unattempted';
  if (question.questionType === 'MCQ') {
    return `Option ${formatOptionLabel(ans as number)}`;
  }
  if (question.questionType === 'MSQ') {
    return [...(ans as number[])]
      .sort((a, b) => a - b)
      .map((i) => `Option ${formatOptionLabel(i)}`)
      .join(', ');
  }
  return String(ans);
}
