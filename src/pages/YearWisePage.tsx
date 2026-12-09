import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Play,
  Search,
} from 'lucide-react';
import type {
  PyqManifest,
  PyqQuestion,
  QuestionType,
  Subject,
  TestMode,
  UserAnswer,
  UserProgressState,
} from '../types/pyq';
import { fetchYearFile, filterQuestions } from '../db/questionDatabase';
import { QuestionCard } from '../components/QuestionCard';

interface YearWisePageProps {
  manifest: PyqManifest;
  selectedYear: number;
  onSelectYear: (year: number) => void;
  progressState: UserProgressState;
  onToggleBookmark: (questionId: string) => void;
  onRecordAttempt: (questionId: string, isCorrect: boolean, answer: UserAnswer) => void;
  onStartTest: (options: {
    title: string;
    mode: TestMode;
    questionIds: string[];
    yearLabel?: string;
  }) => void;
}

export const YearWisePage: React.FC<YearWisePageProps> = ({
  manifest,
  selectedYear,
  onSelectYear,
  progressState,
  onToggleBookmark,
  onRecordAttempt,
  onStartTest,
}) => {
  const [yearQuestions, setYearQuestions] = useState<PyqQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedSet, setSelectedSet] = useState<string>('ALL');
  const [subjectFilter, setSubjectFilter] = useState<Subject | 'ALL'>('ALL');
  const [typeFilter, setTypeFilter] = useState<QuestionType | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const yearEntry = useMemo(
    () => manifest.years.find((y) => y.year === selectedYear) ?? manifest.years[manifest.years.length - 1],
    [manifest.years, selectedYear]
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setSelectedSet('ALL');
    setSubjectFilter('ALL');
    setTypeFilter('ALL');

    fetchYearFile(selectedYear)
      .then((yf) => {
        if (cancelled) return;
        const importedForYear = progressState.importedQuestions.filter(
          (q) => q.year === selectedYear
        );
        const map = new Map<string, PyqQuestion>();
        for (const q of yf.questions) map.set(q.id, q);
        for (const q of importedForYear) map.set(q.id, q);
        setYearQuestions(Array.from(map.values()));
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load year data');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedYear, progressState.importedQuestions]);

  const setFilteredQuestions = useMemo(() => {
    if (selectedSet === 'ALL') return yearQuestions;
    return yearQuestions.filter((q) => q.set === selectedSet);
  }, [yearQuestions, selectedSet]);

  const filteredQuestions = useMemo(() => {
    return filterQuestions(setFilteredQuestions, {
      subjects: subjectFilter === 'ALL' ? undefined : [subjectFilter],
      questionTypes: typeFilter === 'ALL' ? undefined : [typeFilter],
      searchQuery,
    });
  }, [setFilteredQuestions, subjectFilter, typeFilter, searchQuery]);

  const launchYearTest = (mode: TestMode, subject?: Subject) => {
    const pool = subject
      ? setFilteredQuestions.filter((q) => q.subject === subject)
      : setFilteredQuestions;
    if (pool.length === 0) return;
    const setSuffix = selectedSet !== 'ALL' ? ` (${selectedSet})` : '';
    const title = subject
      ? `GATE CSE ${selectedYear}${setSuffix} · ${subject}`
      : `GATE CSE ${selectedYear}${setSuffix} · Full Math & Aptitude`;
    onStartTest({
      title,
      mode,
      questionIds: pool.map((q) => q.id),
      yearLabel: `${selectedYear}${setSuffix}`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-pink-600 uppercase tracking-wider">
            <CalendarDays className="w-3.5 h-3.5" />
            <span>27 Year-wise Practice Sets (2000–2026)</span>
          </div>
          <h1 className="font-display text-3xl font-bold text-[#3B2430] mt-1">
            Year-wise GATE CSE PYQs
          </h1>
        </div>
      </div>

      {/* Year Selector Strip (Descending 2026 -> 2000 for rapid access) */}
      <div className="rounded-3xl bg-white border border-pink-100 p-4 sm:p-5 shadow-xs">
        <div className="text-xs font-semibold text-[#7A5B6B] mb-3">
          Select Exam Year (2026 down to 2000)
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-7 md:grid-cols-9 lg:grid-cols-14 gap-2">
          {[...manifest.years].reverse().map((entry) => {
            const active = entry.year === selectedYear;
            const attemptedInYear = Object.keys(progressState.questionProgress).filter((id) =>
              id.includes(`gate-cse-${entry.year}`)
            ).length;

            return (
              <button
                key={entry.year}
                type="button"
                onClick={() => onSelectYear(entry.year)}
                className={`relative rounded-xl px-2 py-2 text-center transition-all cursor-pointer border ${
                  active
                    ? 'bg-gradient-to-br from-pink-500 to-rose-400 border-pink-500 text-white shadow-sm'
                    : entry.status === 'unavailable'
                      ? 'bg-gray-50 border-gray-200 text-gray-400'
                      : 'bg-[#FFF9FA] border-pink-100 text-[#3B2430] hover:border-pink-300 hover:bg-pink-50'
                }`}
              >
                <div className="font-mono-num text-xs sm:text-sm font-bold">{entry.year}</div>
                <div
                  className={`text-[10px] font-mono-num ${
                    active ? 'text-pink-50' : 'text-[#8E6D7E]'
                  }`}
                >
                  {entry.status === 'unavailable' ? 'N/A' : `${entry.totalQuestions}Q`}
                </div>
                {attemptedInYear > 0 && !active && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Year Summary & Test Launchers */}
      <section className="rounded-3xl bg-gradient-to-br from-[#FFF0F6] via-white to-[#FFF7FA] border border-pink-100 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#3B2430]">
                GATE CSE {selectedYear}
              </h2>
              {yearEntry.status === 'available' ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Available ({setFilteredQuestions.length} Qs)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Unavailable from Source
                </span>
              )}
            </div>

            {yearEntry.note && (
              <p className="text-xs text-[#7A5B6B] mt-2 max-w-2xl">{yearEntry.note}</p>
            )}
          </div>

          {/* Multi-Set Selector (for 2014, 2015, 2016, 2017, 2021, 2024, 2025, 2026) */}
          {yearEntry.sets.length > 0 && (
            <div className="flex items-center gap-1.5 bg-white border border-pink-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setSelectedSet('ALL')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  selectedSet === 'ALL'
                    ? 'bg-pink-500 text-white'
                    : 'text-[#5D3D4E] hover:bg-pink-50'
                }`}
              >
                All Sets
              </button>
              {yearEntry.sets.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSelectedSet(s)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    selectedSet === s
                      ? 'bg-pink-500 text-white'
                      : 'text-[#5D3D4E] hover:bg-pink-50'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Subject Counts + Timed Practice Buttons */}
        {setFilteredQuestions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => launchYearTest('full-year')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-400 text-white text-xs sm:text-sm font-semibold shadow-sm hover:opacity-95 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Start Full Year Test ({setFilteredQuestions.length} Qs)</span>
            </button>

            {(
              [
                ['Engineering Mathematics', 'engineering-mathematics'],
                ['Discrete Mathematics', 'discrete-mathematics'],
                ['General Aptitude', 'general-aptitude'],
              ] as [Subject, TestMode][]
            ).map(([subj, mode]) => {
              const cnt = setFilteredQuestions.filter((q) => q.subject === subj).length;
              if (cnt === 0) return null;
              return (
                <button
                  key={subj}
                  type="button"
                  onClick={() => launchYearTest(mode, subj)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-pink-200 hover:bg-pink-50 text-pink-700 text-xs font-semibold cursor-pointer"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>
                    {subj} Only ({cnt})
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Filter & Search Bar */}
      {setFilteredQuestions.length > 0 && (
        <div className="rounded-2xl bg-white border border-pink-100 p-4 flex flex-col sm:flex-row flex-wrap gap-3 items-stretch sm:items-center">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-pink-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search GATE CSE ${selectedYear} questions or topics...`}
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-pink-100 bg-[#FFF9FA] text-sm focus:outline-none focus:ring-2 focus:ring-pink-300"
            />
          </div>

          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value as Subject | 'ALL')}
            className="px-3 py-2 rounded-xl border border-pink-100 bg-[#FFF9FA] text-xs sm:text-sm font-medium text-[#5D3D4E]"
          >
            <option value="ALL">All Subjects</option>
            <option value="Engineering Mathematics">Engineering Mathematics</option>
            <option value="Discrete Mathematics">Discrete Mathematics</option>
            <option value="General Aptitude">General Aptitude</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as QuestionType | 'ALL')}
            className="px-3 py-2 rounded-xl border border-pink-100 bg-[#FFF9FA] text-xs sm:text-sm font-medium text-[#5D3D4E]"
          >
            <option value="ALL">All Types (MCQ/MSQ/NAT)</option>
            <option value="MCQ">MCQ Only</option>
            <option value="MSQ">MSQ Only</option>
            <option value="NAT">NAT Only</option>
          </select>
        </div>
      )}

      {/* Questions List */}
      {loading ? (
        <div className="rounded-2xl bg-white border border-pink-100 p-10 text-center text-sm text-[#7A5B6B]">
          Loading GATE CSE {selectedYear} questions...
        </div>
      ) : error ? (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-6 text-sm text-rose-700">
          {error}
        </div>
      ) : yearEntry.status === 'unavailable' && yearQuestions.length === 0 ? (
        <div className="rounded-3xl bg-white border border-pink-100 p-10 text-center space-y-2">
          <AlertCircle className="w-8 h-8 text-amber-500 mx-auto" />
          <div className="font-display text-xl font-bold text-[#3B2430]">
            GATE CSE {selectedYear} Unavailable
          </div>
          <p className="text-sm text-[#7A5B6B] max-w-md mx-auto">
            {yearEntry.note ||
              'No verified questions were available for this year from PracticePaper. No placeholder or fabricated questions are shown.'}
          </p>
        </div>
      ) : filteredQuestions.length === 0 ? (
        <div className="rounded-2xl bg-white border border-pink-100 p-8 text-center text-sm text-[#7A5B6B]">
          No questions match the selected filters for {selectedYear}.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredQuestions.map((q, idx) => (
            <QuestionCard
              key={q.id}
              question={q}
              indexNumber={idx + 1}
              isBookmarked={progressState.bookmarks.includes(q.id)}
              onToggleBookmark={onToggleBookmark}
              progress={progressState.questionProgress[q.id]}
              onRecordAttempt={onRecordAttempt}
            />
          ))}
        </div>
      )}
    </div>
  );
};
