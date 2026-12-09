import React, { useMemo, useState } from 'react';
import { Filter, Play, Search } from 'lucide-react';
import type {
  PyqQuestion,
  QuestionType,
  Subject,
  TestMode,
  UserAnswer,
  UserProgressState,
} from '../types/pyq';
import { filterQuestions } from '../db/questionDatabase';
import { QuestionCard } from '../components/QuestionCard';

interface SubjectPageProps {
  subject: Subject;
  allQuestions: PyqQuestion[];
  progressState: UserProgressState;
  onToggleBookmark: (questionId: string) => void;
  onRecordAttempt: (questionId: string, isCorrect: boolean, answer: UserAnswer) => void;
  onStartTest: (options: {
    title: string;
    mode: TestMode;
    questionIds: string[];
  }) => void;
}

const PAGE_STEP = 20;

export const SubjectPage: React.FC<SubjectPageProps> = ({
  subject,
  allQuestions,
  progressState,
  onToggleBookmark,
  onRecordAttempt,
  onStartTest,
}) => {
  const [selectedTopic, setSelectedTopic] = useState<string>('ALL');
  const [selectedYear, setSelectedYear] = useState<string>('ALL');
  const [selectedType, setSelectedType] = useState<QuestionType | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'UNSOLVED' | 'SOLVED' | 'INCORRECT'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_STEP);

  const subjectQuestions = useMemo(
    () =>
      allQuestions
        .filter((q) => q.subject === subject)
        .sort((a, b) => b.year - a.year || a.sourceId - b.sourceId),
    [allQuestions, subject]
  );

  const topicCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const q of subjectQuestions) {
      map.set(q.topic, (map.get(q.topic) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [subjectQuestions]);

  const yearsAvailable = useMemo(() => {
    return Array.from(new Set(subjectQuestions.map((q) => q.year))).sort((a, b) => b - a);
  }, [subjectQuestions]);

  const filteredQuestions = useMemo(() => {
    const base = filterQuestions(subjectQuestions, {
      years: selectedYear === 'ALL' ? undefined : [Number(selectedYear)],
      topics: selectedTopic === 'ALL' ? undefined : [selectedTopic],
      questionTypes: selectedType === 'ALL' ? undefined : [selectedType],
      searchQuery,
    });

    if (statusFilter === 'ALL') return base;
    return base.filter((q) => {
      const rec = progressState.questionProgress[q.id];
      if (statusFilter === 'UNSOLVED') return !rec;
      if (statusFilter === 'SOLVED') return rec?.lastStatus === 'correct';
      if (statusFilter === 'INCORRECT') return rec?.lastStatus === 'incorrect';
      return true;
    });
  }, [
    subjectQuestions,
    selectedYear,
    selectedTopic,
    selectedType,
    searchQuery,
    statusFilter,
    progressState.questionProgress,
  ]);

  const solvedCount = useMemo(
    () =>
      subjectQuestions.filter(
        (q) => progressState.questionProgress[q.id]?.lastStatus === 'correct'
      ).length,
    [subjectQuestions, progressState.questionProgress]
  );

  const testMode: TestMode =
    subject === 'Engineering Mathematics'
      ? 'engineering-mathematics'
      : subject === 'Discrete Mathematics'
        ? 'discrete-mathematics'
        : 'general-aptitude';

  const handlePracticeFiltered = () => {
    if (filteredQuestions.length === 0) return;
    const topicLabel = selectedTopic === 'ALL' ? 'All Topics' : selectedTopic;
    onStartTest({
      title: `${subject} · ${topicLabel} (${filteredQuestions.length} Qs)`,
      mode: testMode,
      questionIds: filteredQuestions.map((q) => q.id),
    });
  };

  return (
    <div className="space-y-6">
      {/* Subject Header */}
      <section className="rounded-3xl bg-gradient-to-br from-[#FFF0F6] via-white to-[#FFF8FA] border border-pink-100 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-pink-600 uppercase tracking-wider">
            Subject Question Bank · 2000–2026
          </div>
          <h1 className="font-display text-3xl font-bold text-[#3B2430] mt-1">{subject}</h1>
          <p className="text-xs sm:text-sm text-[#7A5B6B] mt-1 font-mono-num">
            {subjectQuestions.length} Verified PYQs · {solvedCount} Solved (
            {subjectQuestions.length > 0
              ? Math.round((solvedCount / subjectQuestions.length) * 100)
              : 0}
            %)
          </p>
        </div>

        <button
          type="button"
          disabled={filteredQuestions.length === 0}
          onClick={handlePracticeFiltered}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-pink-500 to-rose-400 text-white text-sm font-semibold shadow-md shadow-pink-200 hover:opacity-95 disabled:opacity-40 cursor-pointer shrink-0"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>Practice Filtered ({filteredQuestions.length} Qs)</span>
        </button>
      </section>

      {/* Topic Chips */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setSelectedTopic('ALL');
            setVisibleCount(PAGE_STEP);
          }}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
            selectedTopic === 'ALL'
              ? 'bg-pink-500 text-white shadow-xs'
              : 'bg-white border border-pink-100 text-[#5D3D4E] hover:bg-pink-50'
          }`}
        >
          All Topics ({subjectQuestions.length})
        </button>
        {topicCounts.map(([topic, count]) => (
          <button
            key={topic}
            type="button"
            onClick={() => {
              setSelectedTopic(topic);
              setVisibleCount(PAGE_STEP);
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              selectedTopic === topic
                ? 'bg-pink-500 text-white shadow-xs'
                : 'bg-white border border-pink-100 text-[#5D3D4E] hover:bg-pink-50'
            }`}
          >
            {topic} ({count})
          </button>
        ))}
      </div>

      {/* Search & Multi-Filters */}
      <div className="rounded-2xl bg-white border border-pink-100 p-4 flex flex-col md:flex-row flex-wrap gap-3 items-stretch md:items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-pink-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setVisibleCount(PAGE_STEP);
            }}
            placeholder={`Search ${subject} questions, formulas, keywords...`}
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-pink-100 bg-[#FFF9FA] text-sm focus:outline-none focus:ring-2 focus:ring-pink-300"
          />
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          <Filter className="w-4 h-4 text-pink-400 hidden sm:block" />
          <select
            value={selectedYear}
            onChange={(e) => {
              setSelectedYear(e.target.value);
              setVisibleCount(PAGE_STEP);
            }}
            className="px-3 py-2 rounded-xl border border-pink-100 bg-[#FFF9FA] text-xs sm:text-sm font-medium text-[#5D3D4E]"
          >
            <option value="ALL">All Years</option>
            {yearsAvailable.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>

          <select
            value={selectedType}
            onChange={(e) => {
              setSelectedType(e.target.value as QuestionType | 'ALL');
              setVisibleCount(PAGE_STEP);
            }}
            className="px-3 py-2 rounded-xl border border-pink-100 bg-[#FFF9FA] text-xs sm:text-sm font-medium text-[#5D3D4E]"
          >
            <option value="ALL">All Types</option>
            <option value="MCQ">MCQ</option>
            <option value="MSQ">MSQ</option>
            <option value="NAT">NAT</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as typeof statusFilter);
              setVisibleCount(PAGE_STEP);
            }}
            className="px-3 py-2 rounded-xl border border-pink-100 bg-[#FFF9FA] text-xs sm:text-sm font-medium text-[#5D3D4E]"
          >
            <option value="ALL">All Status</option>
            <option value="UNSOLVED">Unsolved Only</option>
            <option value="SOLVED">Solved Correctly</option>
            <option value="INCORRECT">Needs Review</option>
          </select>
        </div>
      </div>

      {/* Question Feed */}
      {filteredQuestions.length === 0 ? (
        <div className="rounded-2xl bg-white border border-pink-100 p-10 text-center text-sm text-[#7A5B6B]">
          No questions match the current filters.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredQuestions.slice(0, visibleCount).map((q, idx) => (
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

          {visibleCount < filteredQuestions.length && (
            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_STEP)}
                className="px-6 py-2.5 rounded-xl bg-white border border-pink-200 text-pink-700 hover:bg-pink-50 text-sm font-semibold shadow-xs cursor-pointer"
              >
                Load More ({filteredQuestions.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
