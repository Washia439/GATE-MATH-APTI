import type {
  PyqManifest,
  PyqQuestion,
  PyqYearFile,
  QuestionType,
  Subject,
  YearManifestEntry,
} from '../types/pyq';

const VALID_SUBJECTS: Subject[] = [
  'Engineering Mathematics',
  'Discrete Mathematics',
  'General Aptitude',
];

const VALID_TYPES: QuestionType[] = ['MCQ', 'MSQ', 'NAT'];

let manifestCache: PyqManifest | null = null;
const yearCache = new Map<number, PyqYearFile>();
let allQuestionsCache: PyqQuestion[] | null = null;

export async function fetchManifest(): Promise<PyqManifest> {
  if (manifestCache) return manifestCache;
  const res = await fetch('/pyq/manifest.json');
  if (!res.ok) {
    throw new Error(`Failed to load PYQ manifest (${res.status})`);
  }
  manifestCache = (await res.json()) as PyqManifest;
  return manifestCache;
}

export async function fetchYearFile(year: number): Promise<PyqYearFile> {
  const cached = yearCache.get(year);
  if (cached) return cached;
  const res = await fetch(`/pyq/years/${year}.json`);
  if (!res.ok) {
    throw new Error(`Failed to load PYQ data for year ${year} (${res.status})`);
  }
  const data = (await res.json()) as PyqYearFile;
  yearCache.set(year, data);
  return data;
}

export async function fetchAllQuestions(
  importedQuestions: PyqQuestion[] = []
): Promise<PyqQuestion[]> {
  if (!allQuestionsCache) {
    const manifest = await fetchManifest();
    const yearFiles = await Promise.all(
      manifest.years.map((entry) => fetchYearFile(entry.year))
    );
    allQuestionsCache = yearFiles.flatMap((yf) => yf.questions);
  }

  if (importedQuestions.length === 0) {
    return allQuestionsCache;
  }

  const byId = new Map<string, PyqQuestion>();
  for (const q of allQuestionsCache) {
    byId.set(q.id, q);
  }
  for (const q of importedQuestions) {
    byId.set(q.id, q);
  }
  return Array.from(byId.values());
}

export function buildMergedManifest(
  base: PyqManifest,
  importedQuestions: PyqQuestion[]
): PyqManifest {
  if (importedQuestions.length === 0) return base;

  const extraByYear = new Map<number, PyqQuestion[]>();
  for (const q of importedQuestions) {
    const list = extraByYear.get(q.year) ?? [];
    list.push(q);
    extraByYear.set(q.year, list);
  }

  const subjectTotals: Record<Subject, number> = { ...base.subjectTotals };
  const typeTotals: Record<QuestionType, number> = { ...base.typeTotals };
  let totalQuestions = base.totalQuestions;

  const years: YearManifestEntry[] = base.years.map((entry) => {
    const extras = extraByYear.get(entry.year);
    if (!extras || extras.length === 0) return entry;

    const subjectCounts = { ...entry.subjectCounts };
    const typeCounts = { ...entry.typeCounts };
    const sets = new Set(entry.sets);
    let totalMarks = entry.totalMarks;

    for (const q of extras) {
      subjectCounts[q.subject] = (subjectCounts[q.subject] ?? 0) + 1;
      typeCounts[q.questionType] = (typeCounts[q.questionType] ?? 0) + 1;
      subjectTotals[q.subject] = (subjectTotals[q.subject] ?? 0) + 1;
      typeTotals[q.questionType] = (typeTotals[q.questionType] ?? 0) + 1;
      totalMarks += q.marks;
      totalQuestions += 1;
      if (q.set) sets.add(q.set);
    }

    return {
      ...entry,
      status: 'available',
      sets: Array.from(sets).sort(),
      totalQuestions: entry.totalQuestions + extras.length,
      totalMarks,
      subjectCounts,
      typeCounts,
    };
  });

  return {
    ...base,
    totalQuestions,
    subjectTotals,
    typeTotals,
    years,
  };
}

export interface QuestionFilterCriteria {
  years?: number[];
  sets?: string[];
  subjects?: Subject[];
  topics?: string[];
  questionTypes?: QuestionType[];
  searchQuery?: string;
}

export function filterQuestions(
  questions: PyqQuestion[],
  criteria: QuestionFilterCriteria
): PyqQuestion[] {
  const query = criteria.searchQuery?.trim().toLowerCase() ?? '';
  const yearSet = criteria.years?.length ? new Set(criteria.years) : null;
  const setFilter = criteria.sets?.length ? new Set(criteria.sets) : null;
  const subjectSet = criteria.subjects?.length ? new Set(criteria.subjects) : null;
  const topicSet = criteria.topics?.length ? new Set(criteria.topics) : null;
  const typeSet = criteria.questionTypes?.length ? new Set(criteria.questionTypes) : null;

  return questions.filter((q) => {
    if (yearSet && !yearSet.has(q.year)) return false;
    if (setFilter && (!q.set || !setFilter.has(q.set))) return false;
    if (subjectSet && !subjectSet.has(q.subject)) return false;
    if (topicSet && !topicSet.has(q.topic)) return false;
    if (typeSet && !typeSet.has(q.questionType)) return false;
    if (query) {
      const haystack = `${q.exam} ${q.subject} ${q.topic} ${q.question} ${q.options.join(' ')} ${q.explanation}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

export function validateImportedQuestionsJson(raw: unknown): {
  valid: PyqQuestion[];
  errors: string[];
} {
  const arr = Array.isArray(raw)
    ? raw
    : typeof raw === 'object' && raw !== null && Array.isArray((raw as { questions?: unknown[] }).questions)
      ? (raw as { questions: unknown[] }).questions
      : null;

  if (!arr) {
    return { valid: [], errors: ['JSON must be an array of question objects or an object with a "questions" array.'] };
  }

  const valid: PyqQuestion[] = [];
  const errors: string[] = [];

  arr.forEach((item, index) => {
    if (typeof item !== 'object' || item === null) {
      errors.push(`Item #${index + 1}: must be an object.`);
      return;
    }
    const q = item as Record<string, unknown>;
    const year = Number(q.year);
    if (!Number.isInteger(year) || year < 2000 || year > 2026) {
      errors.push(`Item #${index + 1}: "year" must be an integer between 2000 and 2026.`);
      return;
    }
    if (!VALID_SUBJECTS.includes(q.subject as Subject)) {
      errors.push(`Item #${index + 1}: "subject" must be Engineering Mathematics, Discrete Mathematics, or General Aptitude.`);
      return;
    }
    if (!VALID_TYPES.includes(q.questionType as QuestionType)) {
      errors.push(`Item #${index + 1}: "questionType" must be MCQ, MSQ, or NAT.`);
      return;
    }
    if (typeof q.question !== 'string' || !q.question.trim()) {
      errors.push(`Item #${index + 1}: "question" text is required.`);
      return;
    }
    const marks = Number(q.marks);
    if (!Number.isFinite(marks) || marks <= 0) {
      errors.push(`Item #${index + 1}: "marks" must be a positive number.`);
      return;
    }

    const qtype = q.questionType as QuestionType;
    const options = Array.isArray(q.options) ? q.options.map(String) : [];
    if ((qtype === 'MCQ' || qtype === 'MSQ') && options.length < 2) {
      errors.push(`Item #${index + 1}: ${qtype} requires at least 2 options.`);
      return;
    }

    const id =
      typeof q.id === 'string' && q.id.trim()
        ? q.id.trim()
        : `imported-${year}-${Date.now()}-${index}`;

    const neg =
      typeof q.negativeMarking === 'number'
        ? q.negativeMarking
        : qtype === 'MCQ'
          ? Number((marks / 3).toFixed(4))
          : 0;

    const srcRef =
      typeof q.sourceReference === 'object' && q.sourceReference !== null
        ? (q.sourceReference as { provider?: string; url?: string; subjectUrl?: string; detailUrl?: string })
        : { provider: String(q.sourceReference || 'Verified Import'), url: '' };

    valid.push({
      id,
      sourceId: typeof q.sourceId === 'number' ? q.sourceId : 900000 + index,
      year,
      set: typeof q.set === 'string' ? q.set : null,
      exam: typeof q.exam === 'string' && q.exam.trim() ? q.exam : `GATE CSE ${year}`,
      subject: q.subject as Subject,
      topic: typeof q.topic === 'string' && q.topic.trim() ? q.topic.trim() : 'General',
      questionType: qtype,
      question: q.question,
      options,
      correctAnswer: q.correctAnswer as PyqQuestion['correctAnswer'],
      marks,
      negativeMarking: neg,
      explanation: typeof q.explanation === 'string' ? q.explanation : '',
      sourceReference: {
        provider: srcRef.provider || 'Verified Import',
        url: srcRef.url || '',
        subjectUrl: srcRef.subjectUrl ?? null,
        detailUrl: srcRef.detailUrl ?? null,
      },
    });
  });

  return { valid, errors };
}
