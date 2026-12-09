import React, { useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  HelpCircle,
  XCircle,
} from 'lucide-react';
import type { PyqQuestion, QuestionProgressRecord, UserAnswer } from '../types/pyq';
import {
  formatCorrectAnswerText,
  formatOptionLabel,
  isAnswerAttempted,
  isAnswerCorrect,
} from '../engine/evaluator';
import { MathHtml } from './MathHtml';

interface QuestionCardProps {
  question: PyqQuestion;
  indexNumber?: number;
  isBookmarked: boolean;
  onToggleBookmark: (questionId: string) => void;
  progress?: QuestionProgressRecord;
  onRecordAttempt?: (questionId: string, isCorrect: boolean, answer: UserAnswer) => void;
}

export const QuestionCard: React.FC<QuestionCardProps> = ({
  question,
  indexNumber,
  isBookmarked,
  onToggleBookmark,
  progress,
  onRecordAttempt,
}) => {
  const [selectedMcq, setSelectedMcq] = useState<number | null>(null);
  const [selectedMsq, setSelectedMsq] = useState<number[]>([]);
  const [natValue, setNatValue] = useState<string>('');
  const [checked, setChecked] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);

  const currentAnswer: UserAnswer =
    question.questionType === 'MCQ'
      ? selectedMcq
      : question.questionType === 'MSQ'
        ? selectedMsq
        : natValue;

  const hasAttempt = isAnswerAttempted(question.questionType, currentAnswer);
  const isCorrectNow = checked ? isAnswerCorrect(question, currentAnswer) : false;

  const handleCheck = () => {
    if (!hasAttempt) return;
    const correct = isAnswerCorrect(question, currentAnswer);
    setChecked(true);
    setShowExplanation(true);
    onRecordAttempt?.(question.id, correct, currentAnswer);
  };

  const handleToggleMsq = (optIdx: number) => {
    if (checked) setChecked(false);
    setSelectedMsq((prev) =>
      prev.includes(optIdx) ? prev.filter((x) => x !== optIdx) : [...prev, optIdx]
    );
  };

  const negLabel =
    question.questionType === 'MCQ'
      ? `-${question.marks === 1 ? '1/3' : '2/3'}`
      : 'No negative';

  return (
    <article className="rounded-2xl bg-white border border-pink-100/90 shadow-[0_6px_24px_rgba(244,114,182,0.06)] p-5 sm:p-6 transition-all hover:border-pink-200">
      {/* Header Metadata Row */}
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div className="flex flex-wrap items-center gap-2">
          {indexNumber !== undefined && (
            <span className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-pink-500 to-rose-400 text-white text-xs font-mono-num font-semibold">
              Q{indexNumber}
            </span>
          )}
          <span className="px-2.5 py-1 rounded-lg bg-pink-50 border border-pink-200/80 text-pink-700 text-xs font-semibold">
            {question.exam}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-rose-50/70 text-[#6D3B54] text-xs font-medium">
            {question.subject}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-pink-50/40 border border-pink-100 text-[#7A5B6B] text-xs">
            {question.topic}
          </span>
          <span
            className={`px-2 py-0.5 rounded-md text-[11px] font-mono-num font-semibold ${
              question.questionType === 'MCQ'
                ? 'bg-sky-50 text-sky-700 border border-sky-200/70'
                : question.questionType === 'MSQ'
                  ? 'bg-purple-50 text-purple-700 border border-purple-200/70'
                  : 'bg-amber-50 text-amber-700 border border-amber-200/70'
            }`}
          >
            {question.questionType}
          </span>
          <span className="px-2 py-0.5 rounded-md bg-emerald-50/80 text-emerald-700 border border-emerald-200/60 text-[11px] font-mono-num font-medium">
            +{question.marks} {question.marks === 1 ? 'Mark' : 'Marks'} · {negLabel}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {progress && (
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${
                progress.lastStatus === 'correct'
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-rose-50 text-rose-700'
              }`}
              title={`Attempted ${progress.attempts} time(s)`}
            >
              {progress.lastStatus === 'correct' ? (
                <CheckCircle2 className="w-3.5 h-3.5" />
              ) : (
                <XCircle className="w-3.5 h-3.5" />
              )}
              {progress.lastStatus === 'correct' ? 'Solved' : 'Needs Review'}
            </span>
          )}
          <button
            type="button"
            onClick={() => onToggleBookmark(question.id)}
            aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark question'}
            className={`p-2 rounded-xl border transition-colors cursor-pointer ${
              isBookmarked
                ? 'bg-pink-500 border-pink-500 text-white shadow-sm'
                : 'bg-pink-50/60 border-pink-100 text-pink-600 hover:bg-pink-100'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      {/* Question Text */}
      <MathHtml
        content={question.question}
        className="text-[15px] sm:text-base text-[#3B2430] mb-5"
      />

      {/* Interactive Input Area */}
      {question.questionType === 'NAT' ? (
        <div className="mb-4 max-w-sm">
          <label className="block text-xs font-medium text-[#7A5B6B] mb-1.5">
            Numerical Answer (NAT)
          </label>
          <input
            type="text"
            inputMode="decimal"
            value={natValue}
            onChange={(e) => {
              if (checked) setChecked(false);
              setNatValue(e.target.value);
            }}
            placeholder="Enter numerical value..."
            className="w-full px-4 py-2.5 rounded-xl border border-pink-200 bg-[#FFF9FA] font-mono-num text-sm focus:outline-none focus:ring-2 focus:ring-pink-400 focus:border-pink-400"
          />
        </div>
      ) : (
        <div className="space-y-2.5 mb-5">
          {question.options.map((opt, idx) => {
            const isSelected =
              question.questionType === 'MCQ'
                ? selectedMcq === idx
                : selectedMsq.includes(idx);

            const isCorrectOption =
              question.questionType === 'MCQ'
                ? question.correctAnswer === idx
                : (question.correctAnswer as number[]).includes(idx);

            let optStyle =
              'border-pink-100 bg-[#FFFDFD] hover:bg-pink-50/60 hover:border-pink-200';
            if (checked || showExplanation) {
              if (isCorrectOption) {
                optStyle = 'border-emerald-300 bg-emerald-50/70';
              } else if (isSelected && !isCorrectOption) {
                optStyle = 'border-rose-300 bg-rose-50/80';
              }
            } else if (isSelected) {
              optStyle = 'border-pink-400 bg-pink-50 shadow-xs';
            }

            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  if (question.questionType === 'MCQ') {
                    if (checked) setChecked(false);
                    setSelectedMcq(idx);
                  } else {
                    handleToggleMsq(idx);
                  }
                }}
                className={`w-full text-left flex items-start gap-3 p-3.5 rounded-xl border transition-all cursor-pointer ${optStyle}`}
              >
                <span
                  className={`shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-xs font-mono-num font-semibold border ${
                    isSelected
                      ? 'bg-pink-500 text-white border-pink-500'
                      : 'bg-white text-pink-700 border-pink-200'
                  }`}
                >
                  {formatOptionLabel(idx)}
                </span>
                <MathHtml content={opt} className="text-sm sm:text-[15px] flex-1 pt-0.5" />
              </button>
            );
          })}
        </div>
      )}

      {/* Action Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-pink-50">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={!hasAttempt}
            onClick={handleCheck}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-400 text-white text-xs sm:text-sm font-semibold shadow-sm hover:opacity-95 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity cursor-pointer"
          >
            Check Answer
          </button>
          <button
            type="button"
            onClick={() => setShowExplanation((s) => !s)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-pink-50 text-pink-700 hover:bg-pink-100 text-xs sm:text-sm font-medium transition-colors cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
            <span>{showExplanation ? 'Hide Solution' : 'Show Answer & Solution'}</span>
            {showExplanation ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {checked && (
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold ${
              isCorrectNow
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-rose-50 text-rose-700 border border-rose-200'
            }`}
          >
            {isCorrectNow ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Correct! (+{question.marks})</span>
              </>
            ) : (
              <>
                <XCircle className="w-4 h-4" />
                <span>
                  Incorrect ({question.questionType === 'MCQ' ? `-${question.marks === 1 ? '1/3' : '2/3'}` : '0'})
                </span>
              </>
            )}
          </div>
        )}
      </div>

      {/* Answer Key & Explanation Drawer */}
      {showExplanation && (
        <div className="mt-4 rounded-2xl bg-[#FFF7FA] border border-pink-100 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs sm:text-sm font-semibold text-pink-800">
              Verified Answer:{' '}
              <span className="font-mono-num text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                {formatCorrectAnswerText(question)}
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs">
              {question.sourceReference.url && (
                <a
                  href={question.sourceReference.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-pink-600 hover:text-pink-800 font-medium"
                >
                  <span>PracticePaper</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {question.sourceReference.detailUrl && (
                <a
                  href={question.sourceReference.detailUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-pink-600 hover:text-pink-800 font-medium"
                >
                  <span>GateOverflow</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>

          {question.explanation ? (
            <MathHtml
              content={question.explanation}
              className="text-sm text-[#4A303E] leading-relaxed"
            />
          ) : (
            <p className="text-xs text-[#7A5B6B]">
              No written explanation was provided on PracticePaper for this item. Check the source reference link above.
            </p>
          )}
        </div>
      )}
    </article>
  );
};
