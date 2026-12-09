import React, { useMemo } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Compass,
  FileCheck2,
  Layers,
  Play,
  Sparkles,
  Target,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import type {
  ActiveTestSession,
  NavSection,
  PyqManifest,
  PyqQuestion,
  Subject,
  UserProgressState,
} from '../types/pyq';
import { formatDurationClock } from '../engine/timer';

interface DashboardPageProps {
  manifest: PyqManifest;
  allQuestions: PyqQuestion[];
  progressState: UserProgressState;
  onNavigate: (section: NavSection) => void;
  onOpenYear: (year: number) => void;
  onResumeTest: (session: ActiveTestSession) => void;
  onStartQuickSubjectTest: (subject: Subject) => void;
}

const SUBJECT_META: Record<
  Subject,
  {
    nav: NavSection;
    icon: React.ComponentType<{ className?: string }>;
    gradient: string;
    pillBg: string;
    description: string;
  }
> = {
  'Engineering Mathematics': {
    nav: 'engineering-mathematics',
    icon: Compass,
    gradient: 'from-pink-500 to-rose-400',
    pillBg: 'bg-pink-50 text-pink-700',
    description: 'Linear Algebra, Calculus & Numerical Methods',
  },
  'Discrete Mathematics': {
    nav: 'discrete-mathematics',
    icon: Layers,
    gradient: 'from-rose-400 to-fuchsia-400',
    pillBg: 'bg-rose-50 text-rose-700',
    description: 'Logic, Sets, Graphs, Probability, Group Theory & Combinatorics',
  },
  'General Aptitude': {
    nav: 'general-aptitude',
    icon: BookOpen,
    gradient: 'from-pink-400 to-pink-600',
    pillBg: 'bg-pink-50 text-pink-700',
    description: 'Numerical Ability & Verbal Ability (GATE 2010–2026)',
  },
};

export const DashboardPage: React.FC<DashboardPageProps> = ({
  manifest,
  allQuestions,
  progressState,
  onNavigate,
  onOpenYear,
  onResumeTest,
  onStartQuickSubjectTest,
}) => {
  const activeTestsList = useMemo(
    () =>
      Object.values(progressState.activeTests).sort(
        (a, b) => b.lastUpdatedAt - a.lastUpdatedAt
      ),
    [progressState.activeTests]
  );

  const summary = useMemo(() => {
    const qMap = new Map(allQuestions.map((q) => [q.id, q]));
    const progressEntries = Object.values(progressState.questionProgress);

    let completedUnique = 0;
    let totalAttempts = 0;
    let totalCorrect = 0;
    let totalIncorrect = 0;

    const subjectSolved: Record<Subject, number> = {
      'Engineering Mathematics': 0,
      'Discrete Mathematics': 0,
      'General Aptitude': 0,
    };

    const yearSolved = new Map<number, number>();

    for (const rec of progressEntries) {
      const q = qMap.get(rec.questionId);
      if (!q) continue;
      completedUnique += 1;
      totalAttempts += rec.attempts;
      totalCorrect += rec.correctCount;
      totalIncorrect += rec.attempts - rec.correctCount;

      if (rec.lastStatus === 'correct') {
        subjectSolved[q.subject] += 1;
      }
      yearSolved.set(q.year, (yearSolved.get(q.year) ?? 0) + 1);
    }

    const overallAccuracy =
      totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 1000) / 10 : 0;

    return {
      completedUnique,
      totalAttempts,
      totalCorrect,
      totalIncorrect,
      overallAccuracy,
      subjectSolved,
      yearSolved,
    };
  }, [allQuestions, progressState.questionProgress]);

  return (
    <div className="space-y-7">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#FFE4EE] via-[#FFF4F8] to-white border border-pink-100 p-6 sm:p-8 shadow-sm">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl space-y-2.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 border border-pink-200 text-pink-700 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>GATE CSE 2027 Preparation Hub</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#3B2430] tracking-tight">
              Master GATE CSE Mathematics & General Aptitude
            </h1>
            <p className="text-sm sm:text-base text-[#6E4F60]">
              Practice <strong className="text-pink-700">{manifest.totalQuestions}</strong>{' '}
              verified previous year questions from <strong>2000 to 2026</strong> across
              Engineering Mathematics, Discrete Mathematics, and General Aptitude.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('mock-tests')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-pink-500 to-rose-400 text-white text-sm font-semibold shadow-md shadow-pink-200 hover:opacity-95 cursor-pointer"
            >
              <FileCheck2 className="w-4 h-4" />
              <span>Launch Mock Test</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('year-wise')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white border border-pink-200 text-pink-700 hover:bg-pink-50 text-sm font-semibold cursor-pointer"
            >
              <CalendarDays className="w-4 h-4" />
              <span>Browse 2000–2026</span>
            </button>
          </div>
        </div>
      </section>

      {/* Unfinished Test Resume Banner */}
      {activeTestsList.length > 0 && (
        <section className="rounded-2xl bg-gradient-to-r from-pink-500 to-rose-400 text-white p-4 sm:p-5 shadow-md shadow-pink-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-pink-100">
              Unfinished Test In Progress
            </div>
            <div className="text-base sm:text-lg font-bold mt-0.5">
              {activeTestsList[0].title}
            </div>
            <div className="text-xs text-pink-50 font-mono-num mt-0.5">
              {Object.keys(activeTestsList[0].answers).length} /{' '}
              {activeTestsList[0].questionIds.length} answered · Time left{' '}
              {formatDurationClock(activeTestsList[0].remainingSeconds)}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onResumeTest(activeTestsList[0])}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white text-pink-600 font-semibold text-sm shadow-sm hover:bg-pink-50 shrink-0 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Resume Test</span>
          </button>
        </section>
      )}

      {/* 6 Core Dashboard Metric Cards */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="rounded-2xl bg-white border border-pink-100 p-4 shadow-xs">
          <div className="text-xs text-[#7A5B6B] font-medium">Available PYQs</div>
          <div className="text-2xl font-mono-num font-bold text-[#3B2430] mt-1">
            {manifest.totalQuestions}
          </div>
          <div className="text-[11px] text-pink-600 mt-0.5">2000–2026 Verified</div>
        </div>

        <div className="rounded-2xl bg-white border border-pink-100 p-4 shadow-xs">
          <div className="text-xs text-[#7A5B6B] font-medium">Completed Qs</div>
          <div className="text-2xl font-mono-num font-bold text-pink-600 mt-1">
            {summary.completedUnique}
          </div>
          <div className="text-[11px] text-[#7A5B6B] mt-0.5">
            {manifest.totalQuestions > 0
              ? `${Math.round((summary.completedUnique / manifest.totalQuestions) * 100)}% of bank`
              : '0%'}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-pink-100 p-4 shadow-xs">
          <div className="text-xs text-[#7A5B6B] font-medium">Total Attempts</div>
          <div className="text-2xl font-mono-num font-bold text-[#3B2430] mt-1">
            {summary.totalAttempts}
          </div>
          <div className="text-[11px] text-[#7A5B6B] mt-0.5">
            {progressState.completedTests.length} tests finished
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-pink-100 p-4 shadow-xs">
          <div className="text-xs text-[#7A5B6B] font-medium flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Correct
          </div>
          <div className="text-2xl font-mono-num font-bold text-emerald-600 mt-1">
            {summary.totalCorrect}
          </div>
          <div className="text-[11px] text-emerald-700/80 mt-0.5">Accurate solves</div>
        </div>

        <div className="rounded-2xl bg-white border border-pink-100 p-4 shadow-xs">
          <div className="text-xs text-[#7A5B6B] font-medium flex items-center gap-1">
            <XCircle className="w-3.5 h-3.5 text-rose-600" /> Incorrect
          </div>
          <div className="text-2xl font-mono-num font-bold text-rose-600 mt-1">
            {summary.totalIncorrect}
          </div>
          <div className="text-[11px] text-rose-700/80 mt-0.5">To revisit</div>
        </div>

        <div className="rounded-2xl bg-white border border-pink-100 p-4 shadow-xs">
          <div className="text-xs text-[#7A5B6B] font-medium flex items-center gap-1">
            <Target className="w-3.5 h-3.5 text-pink-600" /> Accuracy
          </div>
          <div className="text-2xl font-mono-num font-bold text-pink-600 mt-1">
            {summary.overallAccuracy}%
          </div>
          <div className="text-[11px] text-[#7A5B6B] mt-0.5">Overall rate</div>
        </div>
      </section>

      {/* Three Main Subject Cards */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-[#3B2430]">
            Core Focus Subjects
          </h2>
          <span className="text-xs text-[#7A5B6B]">
            Strictly Engineering Math, Discrete Math & General Aptitude
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {manifest.subjects.map((subject) => {
            const meta = SUBJECT_META[subject];
            const Icon = meta.icon;
            const total = manifest.subjectTotals[subject] ?? 0;
            const solved = summary.subjectSolved[subject] ?? 0;
            const pct = total > 0 ? Math.round((solved / total) * 100) : 0;

            return (
              <div
                key={subject}
                className="rounded-3xl bg-white border border-pink-100 p-5 sm:p-6 shadow-[0_6px_24px_rgba(244,114,182,0.06)] flex flex-col justify-between gap-4 hover:border-pink-200 transition-all"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div
                      className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${meta.gradient} text-white flex items-center justify-center shadow-sm`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-mono-num font-semibold ${meta.pillBg}`}
                    >
                      {total} PYQs
                    </span>
                  </div>

                  <h3 className="font-display text-xl font-bold text-[#3B2430]">
                    {subject}
                  </h3>
                  <p className="text-xs text-[#7A5B6B] mt-1">{meta.description}</p>
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-[#7A5B6B]">Completion Progress</span>
                      <span className="font-mono-num font-semibold text-pink-600">
                        {solved}/{total} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-pink-100/80 overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${meta.gradient} transition-all duration-500`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onNavigate(meta.nav)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-700 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <span>Browse</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartQuickSubjectTest(subject)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-400 text-white text-xs font-semibold shadow-xs hover:opacity-95 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Timed Test</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Year-wise Progress Tracking (2000–2026) */}
      <section className="rounded-3xl bg-white border border-pink-100 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#3B2430] flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-pink-500" />
              <span>Year-wise Progress (2000–2026)</span>
            </h2>
            <p className="text-xs text-[#7A5B6B] mt-0.5">
              Click any year to inspect its Engineering Math, Discrete Math, and General Aptitude set.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('year-wise')}
            className="text-xs font-semibold text-pink-600 hover:text-pink-800 cursor-pointer"
          >
            View All Years →
          </button>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-9 gap-2.5">
          {manifest.years.map((entry) => {
            const done = summary.yearSolved.get(entry.year) ?? 0;
            const pct =
              entry.totalQuestions > 0
                ? Math.min(100, Math.round((done / entry.totalQuestions) * 100))
                : 0;
            const isComplete = entry.totalQuestions > 0 && done >= entry.totalQuestions;

            return (
              <button
                key={entry.year}
                type="button"
                onClick={() => onOpenYear(entry.year)}
                className={`rounded-2xl border p-2.5 text-left transition-all cursor-pointer ${
                  entry.status === 'unavailable'
                    ? 'bg-gray-50 border-gray-200 text-gray-400'
                    : isComplete
                      ? 'bg-emerald-50/70 border-emerald-200 hover:border-emerald-300'
                      : done > 0
                        ? 'bg-pink-50/80 border-pink-200 hover:border-pink-300'
                        : 'bg-[#FFFDFD] border-pink-100 hover:border-pink-300 hover:bg-pink-50/40'
                }`}
              >
                <div className="font-mono-num font-bold text-sm text-[#3B2430]">
                  {entry.year}
                </div>
                <div className="text-[11px] text-[#7A5B6B] font-mono-num mt-0.5">
                  {done}/{entry.totalQuestions} Qs
                </div>
                <div className="mt-1.5 h-1.5 rounded-full bg-pink-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      isComplete ? 'bg-emerald-500' : 'bg-pink-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
