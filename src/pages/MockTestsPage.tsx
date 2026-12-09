import React, { useMemo, useState } from 'react';
import {
  Clock,
  FileCheck2,
  Play,
  Shuffle,
  Sliders,
  Trash2,
} from 'lucide-react';
import type {
  ActiveTestSession,
  PyqManifest,
  PyqQuestion,
  QuestionType,
  Subject,
  TestMode,
  UserProgressState,
} from '../types/pyq';
import { formatDurationClock, suggestDurationMinutes } from '../engine/timer';

interface MockTestsPageProps {
  manifest: PyqManifest;
  allQuestions: PyqQuestion[];
  progressState: UserProgressState;
  onStartTest: (options: {
    title: string;
    mode: TestMode;
    questionIds: string[];
    durationMinutes?: number;
  }) => void;
  onResumeTest: (session: ActiveTestSession) => void;
  onDiscardTest: (sessionId: string) => void;
}

const ALL_SUBJECTS: Subject[] = [
  'Engineering Mathematics',
  'Discrete Mathematics',
  'General Aptitude',
];
const ALL_TYPES: QuestionType[] = ['MCQ', 'MSQ', 'NAT'];

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const MockTestsPage: React.FC<MockTestsPageProps> = ({
  manifest,
  allQuestions,
  progressState,
  onStartTest,
  onResumeTest,
  onDiscardTest,
}) => {
  const [selectedMode, setSelectedMode] = useState<TestMode>('full-year');
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [selectedSet, setSelectedSet] = useState<string>('ALL');

  // Subject-only options
  const [subjectYearScope, setSubjectYearScope] = useState<'ALL' | number>('ALL');
  const [subjectCount, setSubjectCount] = useState<number>(25);

  // Custom Practice Test options
  const [yearFrom, setYearFrom] = useState<number>(2015);
  const [yearTo, setYearTo] = useState<number>(2026);
  const [customSubjects, setCustomSubjects] = useState<Subject[]>([...ALL_SUBJECTS]);
  const [customTypes, setCustomTypes] = useState<QuestionType[]>([...ALL_TYPES]);
  const [customCount, setCustomCount] = useState<number>(25);
  const [customMinutes, setCustomMinutes] = useState<number>(60);
  const [shuffleOrder, setShuffleOrder] = useState<boolean>(true);
  const [unattemptedOnly, setUnattemptedOnly] = useState<boolean>(false);

  const activeSessions = useMemo(
    () =>
      Object.values(progressState.activeTests).sort(
        (a, b) => b.lastUpdatedAt - a.lastUpdatedAt
      ),
    [progressState.activeTests]
  );

  const selectedYearEntry = useMemo(
    () => manifest.years.find((y) => y.year === selectedYear),
    [manifest.years, selectedYear]
  );

  const fullYearPool = useMemo(() => {
    return allQuestions.filter((q) => {
      if (q.year !== selectedYear) return false;
      if (selectedSet !== 'ALL' && q.set !== selectedSet) return false;
      return true;
    });
  }, [allQuestions, selectedYear, selectedSet]);

  const subjectModeSubject: Subject | null =
    selectedMode === 'engineering-mathematics'
      ? 'Engineering Mathematics'
      : selectedMode === 'discrete-mathematics'
        ? 'Discrete Mathematics'
        : selectedMode === 'general-aptitude'
          ? 'General Aptitude'
          : null;

  const subjectPool = useMemo(() => {
    if (!subjectModeSubject) return [];
    return allQuestions.filter((q) => {
      if (q.subject !== subjectModeSubject) return false;
      if (subjectYearScope !== 'ALL' && q.year !== subjectYearScope) return false;
      return true;
    });
  }, [allQuestions, subjectModeSubject, subjectYearScope]);

  const customPool = useMemo(() => {
    const lo = Math.min(yearFrom, yearTo);
    const hi = Math.max(yearFrom, yearTo);
    return allQuestions.filter((q) => {
      if (q.year < lo || q.year > hi) return false;
      if (!customSubjects.includes(q.subject)) return false;
      if (!customTypes.includes(q.questionType)) return false;
      if (unattemptedOnly && progressState.questionProgress[q.id]) return false;
      return true;
    });
  }, [
    allQuestions,
    yearFrom,
    yearTo,
    customSubjects,
    customTypes,
    unattemptedOnly,
    progressState.questionProgress,
  ]);

  const toggleCustomSubject = (subj: Subject) => {
    setCustomSubjects((prev) =>
      prev.includes(subj) ? prev.filter((s) => s !== subj) : [...prev, subj]
    );
  };

  const toggleCustomType = (type: QuestionType) => {
    setCustomTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  const handleLaunchFullYear = () => {
    if (fullYearPool.length === 0) return;
    const setSuffix = selectedSet !== 'ALL' ? ` (${selectedSet})` : '';
    onStartTest({
      title: `GATE CSE ${selectedYear}${setSuffix} · Full Year Test`,
      mode: 'full-year',
      questionIds: fullYearPool.map((q) => q.id),
      durationMinutes: suggestDurationMinutes(fullYearPool.length),
    });
  };

  const handleLaunchSubjectTest = () => {
    if (!subjectModeSubject || subjectPool.length === 0) return;
    const chosen =
      subjectYearScope === 'ALL'
        ? shuffleArray(subjectPool).slice(0, Math.min(subjectCount, subjectPool.length))
        : subjectPool;
    const scopeLabel = subjectYearScope === 'ALL' ? `${chosen.length} Qs` : `${subjectYearScope}`;
    onStartTest({
      title: `${subjectModeSubject} Only · ${scopeLabel}`,
      mode: selectedMode,
      questionIds: chosen.map((q) => q.id),
      durationMinutes: suggestDurationMinutes(chosen.length),
    });
  };

  const handleLaunchCustom = () => {
    if (customPool.length === 0) return;
    const ordered = shuffleOrder ? shuffleArray(customPool) : customPool;
    const picked = ordered.slice(0, Math.min(customCount, ordered.length));
    onStartTest({
      title: `Custom Practice Test (${picked.length} Qs · ${Math.min(yearFrom, yearTo)}–${Math.max(yearFrom, yearTo)})`,
      mode: 'custom',
      questionIds: picked.map((q) => q.id),
      durationMinutes: Math.max(5, customMinutes),
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-pink-600 uppercase tracking-wider">
          <FileCheck2 className="w-3.5 h-3.5" />
          <span>Exam Simulator & Custom Builder</span>
        </div>
        <h1 className="font-display text-3xl font-bold text-[#3B2430] mt-1">
          Mock Tests & Timed Practice
        </h1>
        <p className="text-sm text-[#7A5B6B] mt-1">
          Choose a full year-wise paper, a single-subject drill, or build a custom timed test with authentic GATE marking.
        </p>
      </div>

      {/* Saved / Unfinished Tests */}
      {activeSessions.length > 0 && (
        <section className="rounded-3xl bg-white border border-pink-200 p-5 shadow-xs space-y-3">
          <h2 className="font-display text-xl font-bold text-[#3B2430]">
            Unfinished Tests (Auto-Saved)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {activeSessions.map((sess) => {
              const answeredCount = Object.keys(sess.answers).length;
              return (
                <div
                  key={sess.sessionId}
                  className="rounded-2xl bg-[#FFF7FA] border border-pink-100 p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-[#3B2430] truncate">
                      {sess.title}
                    </div>
                    <div className="text-xs text-[#7A5B6B] font-mono-num mt-0.5">
                      {answeredCount}/{sess.questionIds.length} answered ·{' '}
                      {formatDurationClock(sess.remainingSeconds)} left
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onDiscardTest(sess.sessionId)}
                      title="Discard unfinished test"
                      className="p-2 rounded-xl border border-pink-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onResumeTest(sess)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-pink-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Resume</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Mode Selector Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {(
          [
            ['full-year', 'Full Year-wise Test', '2000–2026 sets'],
            ['engineering-mathematics', 'Engineering Math Only', '135 verified Qs'],
            ['discrete-mathematics', 'Discrete Math Only', '300 verified Qs'],
            ['general-aptitude', 'General Aptitude Only', '270 verified Qs'],
            ['custom', 'Custom Practice Test', 'Filter & build'],
          ] as [TestMode, string, string][]
        ).map(([mode, title, sub]) => {
          const active = selectedMode === mode;
          return (
            <button
              key={mode}
              type="button"
              onClick={() => setSelectedMode(mode)}
              className={`rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                active
                  ? 'bg-gradient-to-br from-pink-500 to-rose-400 border-pink-500 text-white shadow-md shadow-pink-200/70'
                  : 'bg-white border-pink-100 text-[#3B2430] hover:border-pink-300'
              }`}
            >
              <div className="font-semibold text-xs sm:text-sm leading-snug">{title}</div>
              <div
                className={`text-[11px] mt-1 ${
                  active ? 'text-pink-100' : 'text-[#7A5B6B]'
                }`}
              >
                {sub}
              </div>
            </button>
          );
        })}
      </div>

      {/* Mode Configuration Panel */}
      <section className="rounded-3xl bg-white border border-pink-100 p-6 shadow-xs space-y-5">
        {selectedMode === 'full-year' && (
          <>
            <div>
              <h2 className="font-display text-2xl font-bold text-[#3B2430]">
                Full Year-wise Practice Test
              </h2>
              <p className="text-xs sm:text-sm text-[#7A5B6B]">
                Includes all available Engineering Mathematics, Discrete Mathematics, and General Aptitude questions for the chosen GATE CSE year.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#5D3D4E] mb-1.5">
                  Select Year (2000–2026)
                </label>
                <select
                  value={selectedYear}
                  onChange={(e) => {
                    setSelectedYear(Number(e.target.value));
                    setSelectedSet('ALL');
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-pink-200 bg-[#FFF9FA] text-sm font-medium"
                >
                  {[...manifest.years].reverse().map((y) => (
                    <option key={y.year} value={y.year}>
                      GATE CSE {y.year} ({y.totalQuestions} Qs)
                    </option>
                  ))}
                </select>
              </div>

              {selectedYearEntry && selectedYearEntry.sets.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-[#5D3D4E] mb-1.5">
                    Select Paper Set
                  </label>
                  <select
                    value={selectedSet}
                    onChange={(e) => setSelectedSet(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-pink-200 bg-[#FFF9FA] text-sm font-medium"
                  >
                    <option value="ALL">All Sets Combined</option>
                    {selectedYearEntry.sets.map((s) => (
                      <option key={s} value={s}>
                        {s} Only
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-[#FFF7FA] border border-pink-100 p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-sm font-semibold text-[#3B2430]">
                  {fullYearPool.length} Questions Selected
                </div>
                <div className="text-xs text-[#7A5B6B] font-mono-num">
                  EM: {fullYearPool.filter((q) => q.subject === 'Engineering Mathematics').length} ·
                  DM: {fullYearPool.filter((q) => q.subject === 'Discrete Mathematics').length} ·
                  GA: {fullYearPool.filter((q) => q.subject === 'General Aptitude').length} ·
                  Timer: {suggestDurationMinutes(fullYearPool.length)} mins
                </div>
              </div>
              <button
                type="button"
                disabled={fullYearPool.length === 0}
                onClick={handleLaunchFullYear}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-400 text-white text-sm font-semibold shadow-sm disabled:opacity-40 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Proceed to Test</span>
              </button>
            </div>
          </>
        )}

        {subjectModeSubject && (
          <>
            <div>
              <h2 className="font-display text-2xl font-bold text-[#3B2430]">
                {subjectModeSubject} Only Test
              </h2>
              <p className="text-xs sm:text-sm text-[#7A5B6B]">
                Focus exclusively on {subjectModeSubject} PYQs from a specific year or a randomized mix across 2000–2026.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#5D3D4E] mb-1.5">
                  Year Scope
                </label>
                <select
                  value={subjectYearScope}
                  onChange={(e) =>
                    setSubjectYearScope(
                      e.target.value === 'ALL' ? 'ALL' : Number(e.target.value)
                    )
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-pink-200 bg-[#FFF9FA] text-sm font-medium"
                >
                  <option value="ALL">All Years (2000–2026 Mix)</option>
                  {[...manifest.years]
                    .reverse()
                    .filter((y) => y.subjectCounts[subjectModeSubject] > 0)
                    .map((y) => (
                      <option key={y.year} value={y.year}>
                        GATE CSE {y.year} ({y.subjectCounts[subjectModeSubject]} Qs)
                      </option>
                    ))}
                </select>
              </div>

              {subjectYearScope === 'ALL' && (
                <div>
                  <label className="block text-xs font-semibold text-[#5D3D4E] mb-1.5">
                    Number of Questions (max {subjectPool.length})
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={subjectPool.length || 100}
                    value={subjectCount}
                    onChange={(e) => setSubjectCount(Math.max(1, Number(e.target.value)))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-pink-200 bg-[#FFF9FA] text-sm font-mono-num"
                  />
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-[#FFF7FA] border border-pink-100 p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="text-xs sm:text-sm text-[#5D3D4E] font-mono-num">
                Pool: {subjectPool.length} questions · Duration:{' '}
                {suggestDurationMinutes(
                  subjectYearScope === 'ALL'
                    ? Math.min(subjectCount, subjectPool.length)
                    : subjectPool.length
                )}{' '}
                mins
              </div>
              <button
                type="button"
                disabled={subjectPool.length === 0}
                onClick={handleLaunchSubjectTest}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-400 text-white text-sm font-semibold shadow-sm disabled:opacity-40 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Proceed to Test</span>
              </button>
            </div>
          </>
        )}

        {selectedMode === 'custom' && (
          <>
            <div className="flex items-center gap-2">
              <Sliders className="w-5 h-5 text-pink-500" />
              <h2 className="font-display text-2xl font-bold text-[#3B2430]">
                Custom Practice Test Builder
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Year Range */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#5D3D4E]">
                  Year Range
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <select
                    value={yearFrom}
                    onChange={(e) => setYearFrom(Number(e.target.value))}
                    className="px-3 py-2 rounded-xl border border-pink-200 bg-[#FFF9FA] text-sm font-mono-num"
                  >
                    {manifest.years.map((y) => (
                      <option key={y.year} value={y.year}>
                        From {y.year}
                      </option>
                    ))}
                  </select>
                  <select
                    value={yearTo}
                    onChange={(e) => setYearTo(Number(e.target.value))}
                    className="px-3 py-2 rounded-xl border border-pink-200 bg-[#FFF9FA] text-sm font-mono-num"
                  >
                    {[...manifest.years].reverse().map((y) => (
                      <option key={y.year} value={y.year}>
                        To {y.year}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Count & Timer */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[#5D3D4E] mb-2">
                    Max Questions
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={customCount}
                    onChange={(e) => setCustomCount(Math.max(1, Number(e.target.value)))}
                    className="w-full px-3 py-2 rounded-xl border border-pink-200 bg-[#FFF9FA] text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5D3D4E] mb-2">
                    Timer (Minutes)
                  </label>
                  <div className="relative">
                    <Clock className="w-4 h-4 text-pink-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="number"
                      min={5}
                      max={240}
                      value={customMinutes}
                      onChange={(e) => setCustomMinutes(Math.max(5, Number(e.target.value)))}
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-pink-200 bg-[#FFF9FA] text-sm font-mono-num"
                    />
                  </div>
                </div>
              </div>

              {/* Subjects */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#5D3D4E]">
                  Subjects Included
                </label>
                <div className="flex flex-wrap gap-2">
                  {ALL_SUBJECTS.map((subj) => {
                    const on = customSubjects.includes(subj);
                    return (
                      <button
                        key={subj}
                        type="button"
                        onClick={() => toggleCustomSubject(subj)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                          on
                            ? 'bg-pink-500 border-pink-500 text-white'
                            : 'bg-[#FFF9FA] border-pink-200 text-[#5D3D4E]'
                        }`}
                      >
                        {subj}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Question Types & Toggles */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#5D3D4E]">
                  Question Types & Options
                </label>
                <div className="flex flex-wrap gap-2">
                  {ALL_TYPES.map((t) => {
                    const on = customTypes.includes(t);
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => toggleCustomType(t)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-mono-num font-semibold border cursor-pointer ${
                          on
                            ? 'bg-pink-500 border-pink-500 text-white'
                            : 'bg-[#FFF9FA] border-pink-200 text-[#5D3D4E]'
                        }`}
                      >
                        {t}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setShuffleOrder((s) => !s)}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                      shuffleOrder
                        ? 'bg-rose-100 border-rose-300 text-rose-800'
                        : 'bg-[#FFF9FA] border-pink-200 text-[#5D3D4E]'
                    }`}
                  >
                    <Shuffle className="w-3 h-3" />
                    Shuffle
                  </button>
                  <button
                    type="button"
                    onClick={() => setUnattemptedOnly((s) => !s)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                      unattemptedOnly
                        ? 'bg-rose-100 border-rose-300 text-rose-800'
                        : 'bg-[#FFF9FA] border-pink-200 text-[#5D3D4E]'
                    }`}
                  >
                    Unsolved Only
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#FFF7FA] border border-pink-100 p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="text-xs sm:text-sm text-[#5D3D4E] font-mono-num">
                Matching pool: <strong>{customPool.length}</strong> Qs · Will include{' '}
                <strong>{Math.min(customCount, customPool.length)}</strong> Qs ({customMinutes}m)
              </div>
              <button
                type="button"
                disabled={customPool.length === 0}
                onClick={handleLaunchCustom}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-400 text-white text-sm font-semibold shadow-sm disabled:opacity-40 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Build & Start Test</span>
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
};
