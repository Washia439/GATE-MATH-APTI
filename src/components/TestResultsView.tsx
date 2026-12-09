import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Bookmark,
  CheckCircle2,
  Clock,
  ExternalLink,
  MinusCircle,
  RotateCcw,
  Target,
  XCircle,
} from 'lucide-react';
import type { CompletedTestResult, PyqQuestion } from '../types/pyq';
import {
  formatCorrectAnswerText,
  formatOptionLabel,
  formatUserAnswerText,
  roundMarks,
} from '../engine/evaluator';
import { formatDurationReadable } from '../engine/timer';
import { MathHtml } from './MathHtml';

interface TestResultsViewProps {
  result: CompletedTestResult;
  questionMap: Map<string, PyqQuestion>;
  bookmarks: string[];
  onToggleBookmark: (questionId: string) => void;
  onPracticeMistakes: (questionIds: string[], title: string) => void;
  onRetake: (questionIds: string[], title: string) => void;
  onBack: () => void;
}

type ReviewFilter = 'all' | 'incorrect' | 'unattempted' | 'correct' | 'marked';

export const TestResultsView: React.FC<TestResultsViewProps> = ({
  result,
  questionMap,
  bookmarks,
  onToggleBookmark,
  onPracticeMistakes,
  onRetake,
  onBack,
}) => {
  const [filter, setFilter] = useState<ReviewFilter>('all');

  const mistakeIds = useMemo(
    () =>
      result.evaluations
        .filter((e) => e.status === 'incorrect' || e.status === 'unattempted')
        .map((e) => e.questionId),
    [result.evaluations]
  );

  const markedCount = useMemo(
    () => result.evaluations.filter((e) => e.markedForReview).length,
    [result.evaluations]
  );

  const filteredEvals = useMemo(() => {
    return result.evaluations.filter((ev) => {
      if (filter === 'all') return true;
      if (filter === 'marked') return ev.markedForReview;
      return ev.status === filter;
    });
  }, [result.evaluations, filter]);

  const scorePct =
    result.maxMarks > 0
      ? Math.max(0, Math.round((result.marksObtained / result.maxMarks) * 1000) / 10)
      : 0;

  return (
    <div className="space-y-6">
      {/* Top Back & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-pink-100 text-sm font-medium text-[#5D3D4E] hover:bg-pink-50 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-pink-600" />
          <span>Back</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          {mistakeIds.length > 0 && (
            <button
              type="button"
              onClick={() =>
                onPracticeMistakes(mistakeIds, `Mistakes Review · ${result.title}`)
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 text-sm font-semibold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Retry Mistakes & Skipped ({mistakeIds.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              onRetake(
                result.evaluations.map((e) => e.questionId),
                result.title
              )
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-400 text-white text-sm font-semibold shadow-sm cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Retake Test</span>
          </button>
        </div>
      </div>

      {/* Hero Score Summary */}
      <section className="rounded-3xl bg-gradient-to-br from-[#FFF0F6] via-white to-[#FFF5F8] border border-pink-100 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink-100/80 text-pink-700 text-xs font-semibold mb-2">
              <Award className="w-3.5 h-3.5" />
              <span>Test Analysis Report</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B2430]">
              {result.title}
            </h1>
            <p className="text-xs text-[#7A5B6B] mt-1">
              Completed {new Date(result.completedAt).toLocaleString()}
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-pink-200 px-5 py-3.5 text-right shadow-xs">
            <div className="text-xs font-medium text-[#7A5B6B]">Marks Obtained</div>
            <div className="text-3xl font-mono-num font-bold text-pink-600">
              {result.marksObtained}{' '}
              <span className="text-base font-medium text-[#8E6D7E]">
                / {result.maxMarks}
              </span>
            </div>
            <div className="text-xs font-mono-num text-pink-700 mt-0.5">{scorePct}% Score</div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="rounded-2xl bg-white border border-pink-100 p-4">
            <div className="text-xs text-[#7A5B6B] flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Correct
            </div>
            <div className="text-2xl font-mono-num font-bold text-emerald-600 mt-1">
              {result.correct}
            </div>
          </div>
          <div className="rounded-2xl bg-white border border-pink-100 p-4">
            <div className="text-xs text-[#7A5B6B] flex items-center gap-1">
              <XCircle className="w-3.5 h-3.5 text-rose-600" /> Incorrect
            </div>
            <div className="text-2xl font-mono-num font-bold text-rose-600 mt-1">
              {result.incorrect}
            </div>
          </div>
          <div className="rounded-2xl bg-white border border-pink-100 p-4">
            <div className="text-xs text-[#7A5B6B] flex items-center gap-1">
              <MinusCircle className="w-3.5 h-3.5 text-amber-600" /> Unattempted
            </div>
            <div className="text-2xl font-mono-num font-bold text-[#7A5B6B] mt-1">
              {result.unattempted}
            </div>
          </div>
          <div className="rounded-2xl bg-white border border-pink-100 p-4">
            <div className="text-xs text-[#7A5B6B] flex items-center gap-1">
              <Target className="w-3.5 h-3.5 text-pink-600" /> Accuracy
            </div>
            <div className="text-2xl font-mono-num font-bold text-pink-600 mt-1">
              {result.accuracy}%
            </div>
          </div>
          <div className="rounded-2xl bg-white border border-pink-100 p-4">
            <div className="text-xs text-[#7A5B6B] flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-pink-500" /> Time Spent
            </div>
            <div className="text-lg sm:text-xl font-mono-num font-bold text-[#3B2430] mt-1">
              {formatDurationReadable(result.timeSpentSeconds)}
            </div>
          </div>
          <div className="rounded-2xl bg-white border border-pink-100 p-4">
            <div className="text-xs text-[#7A5B6B]">Attempted</div>
            <div className="text-2xl font-mono-num font-bold text-[#3B2430] mt-1">
              {result.attempted}
              <span className="text-sm font-normal text-[#8E6D7E]">/{result.totalQuestions}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Subject-wise Performance */}
      <section className="rounded-3xl bg-white border border-pink-100 p-6 shadow-sm">
        <h2 className="font-display text-xl font-bold text-[#3B2430] mb-4">
          Subject-wise Performance
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {result.subjectBreakdown.map((sub) => (
            <div
              key={sub.subject}
              className="rounded-2xl bg-[#FFF9FA] border border-pink-100 p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="font-semibold text-sm text-[#3B2430]">{sub.subject}</div>
                <span className="text-xs font-mono-num font-bold text-pink-600">
                  {sub.marksObtained}/{sub.maxMarks}M
                </span>
              </div>
              <div className="h-2 rounded-full bg-pink-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-pink-400 to-rose-500"
                  style={{ width: `${sub.accuracy}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-[#7A5B6B] font-mono-num">
                <span>
                  ✓ {sub.correct} · ✕ {sub.incorrect} · – {sub.unattempted}
                </span>
                <span>{sub.accuracy}% Acc</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Review Answers & Explanations */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold text-[#3B2430]">
            Question-wise Review & Solutions
          </h2>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['all', `All (${result.totalQuestions})`],
                ['incorrect', `Incorrect (${result.incorrect})`],
                ['unattempted', `Unattempted (${result.unattempted})`],
                ['correct', `Correct (${result.correct})`],
                ['marked', `Marked (${markedCount})`],
              ] as [ReviewFilter, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  filter === key
                    ? 'bg-pink-500 text-white shadow-xs'
                    : 'bg-white border border-pink-100 text-[#5D3D4E] hover:bg-pink-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {filteredEvals.length === 0 ? (
          <div className="rounded-2xl bg-white border border-pink-100 p-8 text-center text-sm text-[#7A5B6B]">
            No questions match this filter.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredEvals.map((ev) => {
              const q = questionMap.get(ev.questionId);
              if (!q) return null;
              const qIndex = result.evaluations.findIndex(
                (item) => item.questionId === ev.questionId
              );
              const isBookmarked = bookmarks.includes(q.id);
              const marksLabel =
                ev.marksAwarded > 0
                  ? `+${roundMarks(ev.marksAwarded)}`
                  : `${roundMarks(ev.marksAwarded)}`;

              return (
                <article
                  key={q.id}
                  className="rounded-2xl bg-white border border-pink-100 p-5 sm:p-6 shadow-xs space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-pink-500 text-white text-xs font-mono-num font-bold">
                        Q{qIndex + 1}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-pink-50 text-pink-700 text-xs font-semibold">
                        {q.exam}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-[#6D3B54] text-xs font-medium">
                        {q.subject} · {q.topic}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-pink-50/50 border border-pink-100 text-xs font-mono-num">
                        {q.questionType}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-xl text-xs font-mono-num font-bold ${
                          ev.status === 'correct'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : ev.status === 'incorrect'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {ev.status === 'correct' && <CheckCircle2 className="w-3.5 h-3.5" />}
                        {ev.status === 'incorrect' && <XCircle className="w-3.5 h-3.5" />}
                        {ev.status === 'unattempted' && <MinusCircle className="w-3.5 h-3.5" />}
                        <span>
                          {ev.status.toUpperCase()} ({marksLabel}M)
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleBookmark(q.id)}
                        className={`p-2 rounded-xl border cursor-pointer ${
                          isBookmarked
                            ? 'bg-pink-500 border-pink-500 text-white'
                            : 'bg-pink-50 border-pink-100 text-pink-600'
                        }`}
                      >
                        <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  </div>

                  <MathHtml content={q.question} className="text-[15px] text-[#3B2430]" />

                  {q.options.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, idx) => {
                        const isCorrectOpt =
                          q.questionType === 'MCQ'
                            ? q.correctAnswer === idx
                            : (q.correctAnswer as number[]).includes(idx);
                        const isUserOpt =
                          q.questionType === 'MCQ'
                            ? ev.userAnswer === idx
                            : Array.isArray(ev.userAnswer) && ev.userAnswer.includes(idx);

                        let style = 'border-pink-100 bg-[#FFFDFD]';
                        if (isCorrectOpt) style = 'border-emerald-300 bg-emerald-50/70';
                        else if (isUserOpt) style = 'border-rose-300 bg-rose-50/80';

                        return (
                          <div
                            key={idx}
                            className={`flex items-start gap-2.5 p-3 rounded-xl border ${style}`}
                          >
                            <span className="shrink-0 w-6 h-6 rounded-md bg-white border border-pink-200 text-pink-700 flex items-center justify-center text-xs font-mono-num font-bold">
                              {formatOptionLabel(idx)}
                            </span>
                            <MathHtml content={opt} className="text-xs sm:text-sm flex-1" />
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm bg-[#FFF7FA] border border-pink-100 rounded-xl px-4 py-2.5">
                    <div>
                      <span className="text-[#7A5B6B]">Your Answer: </span>
                      <span
                        className={`font-mono-num font-semibold ${
                          ev.status === 'correct'
                            ? 'text-emerald-700'
                            : ev.status === 'incorrect'
                              ? 'text-rose-700'
                              : 'text-[#7A5B6B]'
                        }`}
                      >
                        {formatUserAnswerText(q, ev.userAnswer)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#7A5B6B]">Correct Answer: </span>
                      <span className="font-mono-num font-semibold text-emerald-700">
                        {formatCorrectAnswerText(q)}
                      </span>
                    </div>
                  </div>

                  {/* Detailed Explanation */}
                  <div className="rounded-2xl bg-pink-50/40 border border-pink-100 p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-pink-700">
                        Detailed Explanation
                      </span>
                      <div className="flex items-center gap-3 text-xs">
                        {q.sourceReference.url && (
                          <a
                            href={q.sourceReference.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-pink-600 hover:underline"
                          >
                            <span>PracticePaper</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        {q.sourceReference.detailUrl && (
                          <a
                            href={q.sourceReference.detailUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-pink-600 hover:underline"
                          >
                            <span>GateOverflow</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                    {q.explanation ? (
                      <MathHtml content={q.explanation} className="text-sm text-[#4A303E]" />
                    ) : (
                      <p className="text-xs text-[#7A5B6B]">
                        Refer to the source link above for the community walkthrough.
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
