import React, { useMemo, useState } from 'react';
import { Bookmark, Play, Search } from 'lucide-react';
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

interface BookmarksPageProps {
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

export const BookmarksPage: React.FC<BookmarksPageProps> = ({
  allQuestions,
  progressState,
  onToggleBookmark,
  onRecordAttempt,
  onStartTest,
}) => {
  const [subjectFilter, setSubjectFilter] = useState<Subject | 'ALL'>('ALL');
  const [typeFilter, setTypeFilter] = useState<QuestionType | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const bookmarkedQuestions = useMemo(() => {
    const qMap = new Map(allQuestions.map((q) => [q.id, q]));
    return progressState.bookmarks
      .map((id) => qMap.get(id))
      .filter((q): q is PyqQuestion => Boolean(q));
  }, [allQuestions, progressState.bookmarks]);

  const filtered = useMemo(() => {
    return filterQuestions(bookmarkedQuestions, {
      subjects: subjectFilter === 'ALL' ? undefined : [subjectFilter],
      questionTypes: typeFilter === 'ALL' ? undefined : [typeFilter],
      searchQuery,
    });
  }, [bookmarkedQuestions, subjectFilter, typeFilter, searchQuery]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-pink-600 uppercase tracking-wider">
            <Bookmark className="w-3.5 h-3.5" />
            <span>Revision Vault</span>
          </div>
          <h1 className="font-display text-3xl font-bold text-[#3B2430] mt-1">
            Bookmarked Questions ({bookmarkedQuestions.length})
          </h1>
        </div>

        {filtered.length > 0 && (
          <button
            type="button"
            onClick={() =>
              onStartTest({
                title: `Bookmarked Questions Practice (${filtered.length} Qs)`,
                mode: 'bookmarks',
                questionIds: filtered.map((q) => q.id),
              })
            }
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-pink-500 to-rose-400 text-white text-sm font-semibold shadow-sm cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Practice Bookmarks ({filtered.length})</span>
          </button>
        )}
      </div>

      {bookmarkedQuestions.length > 0 && (
        <div className="rounded-2xl bg-white border border-pink-100 p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-pink-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search bookmarked questions..."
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
            <option value="ALL">All Types</option>
            <option value="MCQ">MCQ</option>
            <option value="MSQ">MSQ</option>
            <option value="NAT">NAT</option>
          </select>
        </div>
      )}

      {bookmarkedQuestions.length === 0 ? (
        <div className="rounded-3xl bg-white border border-pink-100 p-12 text-center space-y-2">
          <Bookmark className="w-8 h-8 text-pink-400 mx-auto" />
          <div className="font-display text-xl font-bold text-[#3B2430]">
            No Bookmarked Questions Yet
          </div>
          <p className="text-sm text-[#7A5B6B] max-w-md mx-auto">
            Tap the bookmark icon on any tricky question during browsing, mock tests, or result review to save it here for targeted revision.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-pink-100 p-8 text-center text-sm text-[#7A5B6B]">
          No bookmarked questions match the selected filters.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((q, idx) => (
            <QuestionCard
              key={q.id}
              question={q}
              indexNumber={idx + 1}
              isBookmarked={true}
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
