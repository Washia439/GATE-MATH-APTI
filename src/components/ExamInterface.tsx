import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  Eraser,
  Flag,
  Grid,
  Pause,
  Play,
  Send,
  X,
} from 'lucide-react';
import type { ActiveTestSession, PyqQuestion, UserAnswer } from '../types/pyq';
import { formatOptionLabel, isAnswerAttempted } from '../engine/evaluator';
import { formatDurationClock, useExamTimer } from '../engine/timer';
import { MathHtml } from './MathHtml';

interface ExamInterfaceProps {
  session: ActiveTestSession;
  questionMap: Map<string, PyqQuestion>;
  bookmarks: string[];
  onToggleBookmark: (questionId: string) => void;
  onUpdateSession: (next: ActiveTestSession) => void;
  onSubmitTest: (finalSession: ActiveTestSession) => void;
  onExitTest: () => void;
}

export const ExamInterface: React.FC<ExamInterfaceProps> = ({
  session,
  questionMap,
  bookmarks,
  onToggleBookmark,
  onUpdateSession,
  onSubmitTest,
  onExitTest,
}) => {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);

  const questions = useMemo(
    () =>
      session.questionIds
        .map((id) => questionMap.get(id))
        .filter((q): q is PyqQuestion => Boolean(q)),
    [session.questionIds, questionMap]
  );

  const currentQuestion = questions[session.currentIndex] ?? questions[0];

  useExamTimer({
    active: session.hasStarted && !confirmSubmitOpen,
    isPaused: session.isPaused,
    remainingSeconds: session.remainingSeconds,
    onTick: (nextSeconds) => {
      onUpdateSession({ ...session, remainingSeconds: nextSeconds });
    },
    onTimeUp: () => {
      onSubmitTest({ ...session, remainingSeconds: 0, isPaused: false });
    },
  });

  const stats = useMemo(() => {
    let answered = 0;
    let marked = 0;
    let answeredAndMarked = 0;
    let notAnswered = 0;
    let notVisited = 0;

    for (const q of questions) {
      const isAtt = isAnswerAttempted(q.questionType, session.answers[q.id]);
      const isMark = Boolean(session.markedForReview[q.id]);
      const isVis = Boolean(session.visited[q.id]);
      if (isAtt && isMark) answeredAndMarked += 1;
      else if (isAtt) answered += 1;
      else if (isMark) marked += 1;
      else if (isVis) notAnswered += 1;
      else notVisited += 1;
    }

    const totalMarks = questions.reduce((s, q) => s + q.marks, 0);
    return { answered, marked, answeredAndMarked, notAnswered, notVisited, totalMarks };
  }, [questions, session.answers, session.markedForReview, session.visited]);

  if (!currentQuestion) {
    return (
      <div className="rounded-2xl bg-white border border-pink-100 p-8 text-center">
        <p className="text-sm text-[#7A5B6B] mb-4">No questions found for this test session.</p>
        <button
          type="button"
          onClick={onExitTest}
          className="px-4 py-2 rounded-xl bg-pink-500 text-white text-sm font-semibold"
        >
          Go Back
        </button>
      </div>
    );
  }

  const goToIndex = (idx: number) => {
    const safeIdx = Math.max(0, Math.min(questions.length - 1, idx));
    const targetQ = questions[safeIdx];
    onUpdateSession({
      ...session,
      currentIndex: safeIdx,
      visited: {
        ...session.visited,
        [targetQ.id]: true,
      },
    });
    setPaletteOpen(false);
  };

  const handleStart = () => {
    onUpdateSession({
      ...session,
      hasStarted: true,
      isPaused: false,
      visited: {
        ...session.visited,
        [currentQuestion.id]: true,
      },
    });
  };

  const setAnswer = (qId: string, answer: UserAnswer) => {
    onUpdateSession({
      ...session,
      answers: {
        ...session.answers,
        [qId]: answer,
      },
      visited: {
        ...session.visited,
        [qId]: true,
      },
    });
  };

  const handleToggleMsqOption = (qId: string, optIdx: number) => {
    const current = Array.isArray(session.answers[qId])
      ? (session.answers[qId] as number[])
      : [];
    const next = current.includes(optIdx)
      ? current.filter((x) => x !== optIdx)
      : [...current, optIdx].sort((a, b) => a - b);
    setAnswer(qId, next);
  };

  const handleToggleMark = () => {
    const qId = currentQuestion.id;
    onUpdateSession({
      ...session,
      markedForReview: {
        ...session.markedForReview,
        [qId]: !session.markedForReview[qId],
      },
    });
  };

  const handleClearResponse = () => {
    setAnswer(currentQuestion.id, null);
  };

  // Pre-start Instructions Screen
  if (!session.hasStarted) {
    return (
      <div className="max-w-3xl mx-auto rounded-3xl bg-white border border-pink-100 shadow-lg shadow-pink-100/50 p-6 sm:p-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pink-50 border border-pink-200 text-pink-700 text-xs font-semibold mb-4">
          <Clock className="w-3.5 h-3.5" />
          <span>GATE Exam Practice Mode</span>
        </div>

        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B2430] mb-2">
          {session.title}
        </h1>
        <p className="text-sm text-[#7A5B6B] mb-6">
          Your progress is auto-saved after every action so you can pause or resume anytime.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mb-6">
          <div className="rounded-2xl bg-[#FFF7FA] border border-pink-100 p-4">
            <div className="text-xs text-[#7A5B6B]">Total Questions</div>
            <div className="text-2xl font-mono-num font-bold text-pink-600 mt-1">
              {questions.length}
            </div>
          </div>
          <div className="rounded-2xl bg-[#FFF7FA] border border-pink-100 p-4">
            <div className="text-xs text-[#7A5B6B]">Maximum Marks</div>
            <div className="text-2xl font-mono-num font-bold text-pink-600 mt-1">
              {stats.totalMarks}
            </div>
          </div>
          <div className="rounded-2xl bg-[#FFF7FA] border border-pink-100 p-4">
            <div className="text-xs text-[#7A5B6B]">Duration</div>
            <div className="text-2xl font-mono-num font-bold text-pink-600 mt-1">
              {formatDurationClock(session.durationSeconds)}
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-pink-50/60 border border-pink-100 p-4 sm:p-5 text-xs sm:text-sm text-[#5D3D4E] space-y-2 mb-7">
          <div className="font-semibold text-pink-800">GATE Marking Scheme</div>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>MCQ (Multiple Choice):</strong> +1 or +2 marks for correct answer;{' '}
              <span className="text-rose-700 font-medium">-1/3</span> (for 1-mark) or{' '}
              <span className="text-rose-700 font-medium">-2/3</span> (for 2-mark) negative marking for wrong answers.
            </li>
            <li>
              <strong>MSQ (Multiple Select):</strong> Full marks only if all correct options and no wrong options are chosen. <strong>No negative marking.</strong>
            </li>
            <li>
              <strong>NAT (Numerical Answer Type):</strong> Full marks if your entered numerical value matches the official answer key range. <strong>No negative marking.</strong>
            </li>
          </ul>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onExitTest}
            className="px-4 py-2.5 rounded-xl border border-pink-200 text-[#5D3D4E] hover:bg-pink-50 text-sm font-medium cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleStart}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-pink-500 to-rose-400 text-white text-sm font-semibold shadow-md shadow-pink-200 hover:opacity-95 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Start Test</span>
          </button>
        </div>
      </div>
    );
  }

  const isLowTime = session.remainingSeconds <= 300;
  const isCurrentMarked = Boolean(session.markedForReview[currentQuestion.id]);
  const isCurrentBookmarked = bookmarks.includes(currentQuestion.id);
  const currentAns = session.answers[currentQuestion.id];

  const palettePanel = (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-sm text-[#3B2430]">Question Palette</h3>
        <span className="text-xs font-mono-num text-[#7A5B6B]">
          {stats.answered + stats.answeredAndMarked}/{questions.length} Done
        </span>
      </div>

      {/* Legend */}
      <div className="grid grid-cols-2 gap-2 text-[11px] text-[#5D3D4E] mb-4 bg-[#FFF9FA] p-3 rounded-xl border border-pink-100">
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded bg-emerald-500 inline-block shrink-0" />
          <span>Answered ({stats.answered})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded bg-purple-500 inline-block shrink-0" />
          <span>Marked ({stats.marked})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded bg-purple-600 ring-2 ring-emerald-400 inline-block shrink-0" />
          <span>Ans & Marked ({stats.answeredAndMarked})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded bg-rose-100 border border-rose-300 inline-block shrink-0" />
          <span>Skipped ({stats.notAnswered})</span>
        </div>
        <div className="flex items-center gap-1.5 col-span-2">
          <span className="w-3.5 h-3.5 rounded bg-white border border-pink-200 inline-block shrink-0" />
          <span>Not Visited ({stats.notVisited})</span>
        </div>
      </div>

      {/* Number Grid */}
      <div className="grid grid-cols-5 gap-2 overflow-y-auto pr-1 flex-1 content-start">
        {questions.map((q, idx) => {
          const isAtt = isAnswerAttempted(q.questionType, session.answers[q.id]);
          const isMark = Boolean(session.markedForReview[q.id]);
          const isVis = Boolean(session.visited[q.id]);
          const isCurr = idx === session.currentIndex;

          let btnStyle = 'bg-white border-pink-200 text-[#5D3D4E] hover:bg-pink-50';
          if (isAtt && isMark) {
            btnStyle = 'bg-purple-600 border-purple-600 text-white ring-2 ring-emerald-400';
          } else if (isAtt) {
            btnStyle = 'bg-emerald-500 border-emerald-500 text-white';
          } else if (isMark) {
            btnStyle = 'bg-purple-500 border-purple-500 text-white';
          } else if (isVis) {
            btnStyle = 'bg-rose-100 border-rose-300 text-rose-800';
          }

          return (
            <button
              key={q.id}
              type="button"
              onClick={() => goToIndex(idx)}
              className={`h-9 rounded-lg border text-xs font-mono-num font-semibold transition-all cursor-pointer ${btnStyle} ${
                isCurr ? 'ring-2 ring-offset-1 ring-pink-500 scale-105' : ''
              }`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Top Sticky Exam Bar */}
      <div className="sticky top-14 lg:top-3 z-20 rounded-2xl bg-white/95 backdrop-blur-md border border-pink-100 shadow-md shadow-pink-100/40 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onExitTest}
            title="Save and return later"
            className="p-2 rounded-xl bg-pink-50 text-pink-700 hover:bg-pink-100 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="font-semibold text-sm sm:text-base text-[#3B2430] truncate">
              {session.title}
            </div>
            <div className="text-xs text-[#7A5B6B] font-mono-num">
              Question {session.currentIndex + 1} of {questions.length}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          {/* Countdown Timer */}
          <div
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl font-mono-num text-sm font-bold border ${
              isLowTime
                ? 'bg-rose-50 border-rose-300 text-rose-700 animate-pulse'
                : 'bg-pink-50/80 border-pink-200 text-pink-800'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>{formatDurationClock(session.remainingSeconds)}</span>
          </div>

          {/* Pause / Resume */}
          <button
            type="button"
            onClick={() =>
              onUpdateSession({ ...session, isPaused: !session.isPaused })
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-pink-200 bg-white hover:bg-pink-50 text-xs sm:text-sm font-medium text-[#5D3D4E] cursor-pointer"
          >
            {session.isPaused ? (
              <>
                <Play className="w-4 h-4 text-pink-600" />
                <span>Resume</span>
              </>
            ) : (
              <>
                <Pause className="w-4 h-4 text-pink-600" />
                <span>Pause</span>
              </>
            )}
          </button>

          {/* Mobile Palette Toggle */}
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="xl:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-pink-200 bg-pink-50 text-pink-700 text-xs sm:text-sm font-medium cursor-pointer"
          >
            <Grid className="w-4 h-4" />
            <span>Palette</span>
          </button>

          {/* Submit Test */}
          <button
            type="button"
            onClick={() => setConfirmSubmitOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-400 text-white text-xs sm:text-sm font-semibold shadow-sm hover:opacity-95 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Submit Test</span>
          </button>
        </div>
      </div>

      {/* Main Split Grid: Question Area + Desktop Palette */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_290px] gap-5 items-start">
        {/* Question Card */}
        <div className="relative rounded-3xl bg-white border border-pink-100 shadow-sm p-5 sm:p-7">
          {session.isPaused ? (
            <div className="py-16 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-pink-50 text-pink-600 flex items-center justify-center">
                <Pause className="w-7 h-7" />
              </div>
              <h2 className="font-display text-2xl font-bold text-[#3B2430]">Test Paused</h2>
              <p className="text-sm text-[#7A5B6B] max-w-md mx-auto">
                The countdown timer is paused and your progress is safely saved. Resume whenever you are ready.
              </p>
              <button
                type="button"
                onClick={() => onUpdateSession({ ...session, isPaused: false })}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-pink-500 to-rose-400 text-white text-sm font-semibold shadow-md cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Resume Test</span>
              </button>
            </div>
          ) : (
            <>
              {/* Question Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-pink-100">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-xl bg-gradient-to-r from-pink-500 to-rose-400 text-white text-xs font-mono-num font-bold">
                    Q{session.currentIndex + 1} / {questions.length}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-pink-50 text-pink-700 text-xs font-semibold">
                    {currentQuestion.exam}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-[#6D3B54] text-xs font-medium">
                    {currentQuestion.subject} · {currentQuestion.topic}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-mono-num font-semibold">
                    +{currentQuestion.marks}M
                    {currentQuestion.questionType === 'MCQ'
                      ? ` / -${currentQuestion.marks === 1 ? '1/3' : '2/3'}`
                      : ' / No Neg'}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-pink-50 text-pink-700 text-xs font-mono-num font-semibold">
                    {currentQuestion.questionType}
                  </span>
                  <button
                    type="button"
                    onClick={() => onToggleBookmark(currentQuestion.id)}
                    aria-label="Bookmark question"
                    className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                      isCurrentBookmarked
                        ? 'bg-pink-500 border-pink-500 text-white'
                        : 'bg-pink-50/70 border-pink-100 text-pink-600 hover:bg-pink-100'
                    }`}
                  >
                    <Bookmark className={`w-4 h-4 ${isCurrentBookmarked ? 'fill-current' : ''}`} />
                  </button>
                </div>
              </div>

              {/* Question Body */}
              <MathHtml
                content={currentQuestion.question}
                className="text-base text-[#3B2430] mb-6"
              />

              {/* Answer Input */}
              {currentQuestion.questionType === 'NAT' ? (
                <div className="mb-7 max-w-sm">
                  <label className="block text-xs font-semibold text-[#7A5B6B] mb-2">
                    Enter Numerical Answer (NAT)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={typeof currentAns === 'string' ? currentAns : ''}
                    onChange={(e) => setAnswer(currentQuestion.id, e.target.value)}
                    placeholder="Type integer or decimal..."
                    className="w-full px-4 py-3 rounded-xl border-2 border-pink-200 bg-[#FFF9FA] font-mono-num text-base focus:outline-none focus:border-pink-500"
                  />
                  {/* Quick numeric keypad helpful on touch devices */}
                  <div className="grid grid-cols-4 gap-1.5 mt-3">
                    {['7', '8', '9', '-', '4', '5', '6', '.', '1', '2', '3', '0'].map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          const prev = typeof currentAns === 'string' ? currentAns : '';
                          if (key === '-') {
                            setAnswer(
                              currentQuestion.id,
                              prev.startsWith('-') ? prev.slice(1) : `-${prev}`
                            );
                          } else {
                            setAnswer(currentQuestion.id, prev + key);
                          }
                        }}
                        className="py-2 rounded-lg bg-pink-50 hover:bg-pink-100 text-[#3B2430] font-mono-num text-sm font-semibold cursor-pointer"
                      >
                        {key}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-3 mb-7">
                  {currentQuestion.questionType === 'MSQ' && (
                    <div className="text-xs font-medium text-purple-700 bg-purple-50 border border-purple-100 px-3 py-1.5 rounded-lg inline-block">
                      Multiple Select Question — select all correct options
                    </div>
                  )}
                  {currentQuestion.options.map((opt, idx) => {
                    const isSelected =
                      currentQuestion.questionType === 'MCQ'
                        ? currentAns === idx
                        : Array.isArray(currentAns) && currentAns.includes(idx);

                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          if (currentQuestion.questionType === 'MCQ') {
                            setAnswer(currentQuestion.id, idx);
                          } else {
                            handleToggleMsqOption(currentQuestion.id, idx);
                          }
                        }}
                        className={`w-full text-left flex items-start gap-3.5 p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                          isSelected
                            ? 'border-pink-500 bg-pink-50/80 shadow-xs'
                            : 'border-pink-100 bg-white hover:border-pink-200 hover:bg-pink-50/30'
                        }`}
                      >
                        <span
                          className={`shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-xs font-mono-num font-bold border ${
                            isSelected
                              ? 'bg-pink-500 text-white border-pink-500'
                              : 'bg-[#FFF9FA] text-pink-700 border-pink-200'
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

              {/* Bottom Navigation Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-pink-100">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleMark}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                      isCurrentMarked
                        ? 'bg-purple-600 border-purple-600 text-white'
                        : 'bg-purple-50 border-purple-200 text-purple-700 hover:bg-purple-100'
                    }`}
                  >
                    <Flag className="w-4 h-4" />
                    <span>{isCurrentMarked ? 'Marked for Review' : 'Mark for Review'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleClearResponse}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-pink-200 bg-white hover:bg-pink-50 text-xs sm:text-sm font-medium text-[#5D3D4E] cursor-pointer"
                  >
                    <Eraser className="w-4 h-4" />
                    <span>Clear</span>
                  </button>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={session.currentIndex === 0}
                    onClick={() => goToIndex(session.currentIndex - 1)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-pink-200 bg-white hover:bg-pink-50 text-sm font-medium text-[#5D3D4E] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Previous</span>
                  </button>

                  {session.currentIndex < questions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => goToIndex(session.currentIndex + 1)}
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-400 text-white text-sm font-semibold shadow-sm hover:opacity-95 cursor-pointer"
                    >
                      <span>Next</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmSubmitOpen(true)}
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-sm font-semibold shadow-sm hover:opacity-95 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Finish & Submit</span>
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Desktop Palette Sidebar */}
        <aside className="hidden xl:block sticky top-24 rounded-3xl bg-white border border-pink-100 shadow-sm p-5 max-h-[calc(100vh-7rem)] overflow-hidden">
          {palettePanel}
        </aside>
      </div>

      {/* Mobile Palette Slide-Over */}
      {paletteOpen && (
        <div className="xl:hidden fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-[#3B2430]/30 backdrop-blur-xs"
            onClick={() => setPaletteOpen(false)}
          />
          <div className="relative w-80 max-w-[88vw] h-full bg-white border-l border-pink-100 p-5 shadow-2xl flex flex-col">
            <div className="flex justify-end mb-2">
              <button
                type="button"
                onClick={() => setPaletteOpen(false)}
                className="p-1.5 rounded-lg bg-pink-50 text-pink-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 min-h-0">{palettePanel}</div>
          </div>
        </div>
      )}

      {/* Confirm Submit Modal */}
      {confirmSubmitOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#3B2430]/35 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-white border border-pink-100 p-6 shadow-2xl">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-2xl bg-pink-50 text-pink-600 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-xl font-bold text-[#3B2430]">
                  Submit Test?
                </h3>
                <p className="text-xs text-[#7A5B6B]">
                  Time remaining: {formatDurationClock(session.remainingSeconds)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 my-5 text-center">
              <div className="rounded-xl bg-emerald-50 p-3 border border-emerald-100">
                <div className="text-lg font-mono-num font-bold text-emerald-700">
                  {stats.answered + stats.answeredAndMarked}
                </div>
                <div className="text-[11px] text-emerald-700">Answered</div>
              </div>
              <div className="rounded-xl bg-purple-50 p-3 border border-purple-100">
                <div className="text-lg font-mono-num font-bold text-purple-700">
                  {stats.marked + stats.answeredAndMarked}
                </div>
                <div className="text-[11px] text-purple-700">Marked</div>
              </div>
              <div className="rounded-xl bg-rose-50 p-3 border border-rose-100">
                <div className="text-lg font-mono-num font-bold text-rose-700">
                  {stats.notAnswered + stats.notVisited}
                </div>
                <div className="text-[11px] text-rose-700">Unanswered</div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(false)}
                className="px-4 py-2 rounded-xl border border-pink-200 text-sm font-medium text-[#5D3D4E] hover:bg-pink-50 cursor-pointer"
              >
                Continue Test
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmSubmitOpen(false);
                  onSubmitTest({ ...session, isPaused: false });
                }}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-400 text-white text-sm font-semibold shadow-sm cursor-pointer"
              >
                Confirm Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
