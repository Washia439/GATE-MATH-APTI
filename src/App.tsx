import { useCallback, useEffect, useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import type {
  ActiveTestSession,
  CompletedTestResult,
  NavSection,
  PyqManifest,
  PyqQuestion,
  Subject,
  TestMode,
  UserAnswer,
  UserProgressState,
} from './types/pyq';
import {
  buildMergedManifest,
  fetchAllQuestions,
  fetchManifest,
} from './db/questionDatabase';
import {
  appendImportedQuestionsInState,
  loadProgressState,
  recordCompletedTestInState,
  recordSingleQuestionAttempt,
  removeActiveTestFromState,
  saveProgressState,
  toggleBookmarkInState,
  upsertActiveTestInState,
} from './storage/progressStorage';
import { evaluateTestSession } from './engine/evaluator';
import { suggestDurationMinutes } from './engine/timer';
import { Layout } from './components/Layout';
import { ExamInterface } from './components/ExamInterface';
import { TestResultsView } from './components/TestResultsView';
import { DashboardPage } from './pages/DashboardPage';
import { YearWisePage } from './pages/YearWisePage';
import { SubjectPage } from './pages/SubjectPage';
import { MockTestsPage } from './pages/MockTestsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { BookmarksPage } from './pages/BookmarksPage';

export function App() {
  const [baseManifest, setBaseManifest] = useState<PyqManifest | null>(null);
  const [baseQuestions, setBaseQuestions] = useState<PyqQuestion[]>([]);
  const [loadingDb, setLoadingDb] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);

  const [progressState, setProgressState] = useState<UserProgressState>(() =>
    loadProgressState()
  );

  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [viewingResult, setViewingResult] = useState<CompletedTestResult | null>(null);

  // Load separated JSON PYQ database on boot
  useEffect(() => {
    let cancelled = false;
    setLoadingDb(true);
    Promise.all([fetchManifest(), fetchAllQuestions()])
      .then(([manifestData, questionsData]) => {
        if (cancelled) return;
        setBaseManifest(manifestData);
        setBaseQuestions(questionsData);
      })
      .catch((err) => {
        if (!cancelled) {
          setDbError(err instanceof Error ? err.message : 'Failed to load PYQ database');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingDb(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Auto-save progress to LocalStorage
  useEffect(() => {
    saveProgressState(progressState);
  }, [progressState]);

  const allQuestions = useMemo(() => {
    if (progressState.importedQuestions.length === 0) return baseQuestions;
    const map = new Map<string, PyqQuestion>();
    for (const q of baseQuestions) map.set(q.id, q);
    for (const q of progressState.importedQuestions) map.set(q.id, q);
    return Array.from(map.values());
  }, [baseQuestions, progressState.importedQuestions]);

  const manifest = useMemo(() => {
    if (!baseManifest) return null;
    return buildMergedManifest(baseManifest, progressState.importedQuestions);
  }, [baseManifest, progressState.importedQuestions]);

  const questionMap = useMemo(
    () => new Map(allQuestions.map((q) => [q.id, q])),
    [allQuestions]
  );

  const activeSession = activeSessionId
    ? progressState.activeTests[activeSessionId] ?? null
    : null;

  const handleNavigate = (section: NavSection) => {
    // If leaving an active running test via sidebar, pause it automatically
    if (activeSession && !activeSession.isPaused) {
      setProgressState((prev) =>
        upsertActiveTestInState(prev, { ...activeSession, isPaused: true })
      );
    }
    setActiveSessionId(null);
    setViewingResult(null);
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleBookmark = useCallback((questionId: string) => {
    setProgressState((prev) => toggleBookmarkInState(prev, questionId));
  }, []);

  const handleRecordAttempt = useCallback(
    (questionId: string, isCorrect: boolean, answer: UserAnswer) => {
      setProgressState((prev) =>
        recordSingleQuestionAttempt(prev, questionId, isCorrect, answer)
      );
    },
    []
  );

  const startNewTest = useCallback(
    (options: {
      title: string;
      mode: TestMode;
      questionIds: string[];
      durationMinutes?: number;
      yearLabel?: string;
    }) => {
      if (options.questionIds.length === 0) return;
      const mins =
        options.durationMinutes ?? suggestDurationMinutes(options.questionIds.length);
      const durationSeconds = mins * 60;
      const sessionId = `test-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const newSession: ActiveTestSession = {
        sessionId,
        title: options.title,
        mode: options.mode,
        yearLabel: options.yearLabel,
        questionIds: options.questionIds,
        answers: {},
        markedForReview: {},
        visited: {},
        currentIndex: 0,
        durationSeconds,
        remainingSeconds: durationSeconds,
        isPaused: false,
        hasStarted: false,
        startedAt: Date.now(),
        lastUpdatedAt: Date.now(),
      };
      setProgressState((prev) => upsertActiveTestInState(prev, newSession));
      setViewingResult(null);
      setActiveSessionId(sessionId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const handleResumeTest = useCallback((session: ActiveTestSession) => {
    setProgressState((prev) =>
      upsertActiveTestInState(prev, { ...session, isPaused: false })
    );
    setViewingResult(null);
    setActiveSessionId(session.sessionId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleUpdateSession = useCallback((next: ActiveTestSession) => {
    setProgressState((prev) => upsertActiveTestInState(prev, next));
  }, []);

  const handleSubmitTest = useCallback(
    (finalSession: ActiveTestSession) => {
      const result = evaluateTestSession(finalSession, questionMap);
      setProgressState((prev) => recordCompletedTestInState(prev, result));
      setActiveSessionId(null);
      setViewingResult(result);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [questionMap]
  );

  const handleExitTest = useCallback(() => {
    if (activeSession && !activeSession.hasStarted) {
      setProgressState((prev) =>
        removeActiveTestFromState(prev, activeSession.sessionId)
      );
    } else if (activeSession && !activeSession.isPaused) {
      setProgressState((prev) =>
        upsertActiveTestInState(prev, { ...activeSession, isPaused: true })
      );
    }
    setActiveSessionId(null);
  }, [activeSession]);

  const handleStartQuickSubjectTest = useCallback(
    (subject: Subject) => {
      const pool = allQuestions.filter((q) => q.subject === subject);
      const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 25);
      const mode: TestMode =
        subject === 'Engineering Mathematics'
          ? 'engineering-mathematics'
          : subject === 'Discrete Mathematics'
            ? 'discrete-mathematics'
            : 'general-aptitude';
      startNewTest({
        title: `${subject} Quick Mock (${shuffled.length} Qs)`,
        mode,
        questionIds: shuffled.map((q) => q.id),
      });
    },
    [allQuestions, startNewTest]
  );

  if (loadingDb) {
    return (
      <div className="min-h-screen bg-[#FFF9FA] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-pink-500 to-rose-400 text-white flex items-center justify-center shadow-lg shadow-pink-200 animate-pulse mb-4">
          <Sparkles className="w-7 h-7" />
        </div>
        <h1 className="font-display text-2xl font-bold text-[#3B2430]">
          Loading GATE CSE PYQ Database...
        </h1>
        <p className="text-xs text-[#7A5B6B] mt-1">
          Preparing Engineering Math, Discrete Math & General Aptitude (2000–2026)
        </p>
      </div>
    );
  }

  if (dbError || !manifest) {
    return (
      <div className="min-h-screen bg-[#FFF9FA] flex items-center justify-center p-6">
        <div className="max-w-md rounded-3xl bg-white border border-rose-200 p-6 text-center space-y-2">
          <h2 className="font-display text-xl font-bold text-rose-700">
            Could Not Load Question Database
          </h2>
          <p className="text-sm text-[#7A5B6B]">{dbError || 'Unknown error'}</p>
        </div>
      </div>
    );
  }

  const completedCount = Object.keys(progressState.questionProgress).length;
  const activeTestCount = Object.keys(progressState.activeTests).length;

  return (
    <Layout
      activeSection={activeSection}
      onNavigate={handleNavigate}
      bookmarkCount={progressState.bookmarks.length}
      activeTestCount={activeTestCount}
      totalQuestions={manifest.totalQuestions}
      completedCount={completedCount}
    >
      {activeSession ? (
        <ExamInterface
          session={activeSession}
          questionMap={questionMap}
          bookmarks={progressState.bookmarks}
          onToggleBookmark={handleToggleBookmark}
          onUpdateSession={handleUpdateSession}
          onSubmitTest={handleSubmitTest}
          onExitTest={handleExitTest}
        />
      ) : viewingResult ? (
        <TestResultsView
          result={viewingResult}
          questionMap={questionMap}
          bookmarks={progressState.bookmarks}
          onToggleBookmark={handleToggleBookmark}
          onPracticeMistakes={(qIds, title) =>
            startNewTest({ title, mode: 'mistakes', questionIds: qIds })
          }
          onRetake={(qIds, title) =>
            startNewTest({ title, mode: viewingResult.mode, questionIds: qIds })
          }
          onBack={() => setViewingResult(null)}
        />
      ) : (
        <>
          {activeSection === 'dashboard' && (
            <DashboardPage
              manifest={manifest}
              allQuestions={allQuestions}
              progressState={progressState}
              onNavigate={handleNavigate}
              onOpenYear={(year) => {
                setSelectedYear(year);
                handleNavigate('year-wise');
              }}
              onResumeTest={handleResumeTest}
              onStartQuickSubjectTest={handleStartQuickSubjectTest}
            />
          )}

          {activeSection === 'year-wise' && (
            <YearWisePage
              manifest={manifest}
              selectedYear={selectedYear}
              onSelectYear={setSelectedYear}
              progressState={progressState}
              onToggleBookmark={handleToggleBookmark}
              onRecordAttempt={handleRecordAttempt}
              onStartTest={startNewTest}
            />
          )}

          {activeSection === 'engineering-mathematics' && (
            <SubjectPage
              key="Engineering Mathematics"
              subject="Engineering Mathematics"
              allQuestions={allQuestions}
              progressState={progressState}
              onToggleBookmark={handleToggleBookmark}
              onRecordAttempt={handleRecordAttempt}
              onStartTest={startNewTest}
            />
          )}

          {activeSection === 'discrete-mathematics' && (
            <SubjectPage
              key="Discrete Mathematics"
              subject="Discrete Mathematics"
              allQuestions={allQuestions}
              progressState={progressState}
              onToggleBookmark={handleToggleBookmark}
              onRecordAttempt={handleRecordAttempt}
              onStartTest={startNewTest}
            />
          )}

          {activeSection === 'general-aptitude' && (
            <SubjectPage
              key="General Aptitude"
              subject="General Aptitude"
              allQuestions={allQuestions}
              progressState={progressState}
              onToggleBookmark={handleToggleBookmark}
              onRecordAttempt={handleRecordAttempt}
              onStartTest={startNewTest}
            />
          )}

          {activeSection === 'mock-tests' && (
            <MockTestsPage
              manifest={manifest}
              allQuestions={allQuestions}
              progressState={progressState}
              onStartTest={startNewTest}
              onResumeTest={handleResumeTest}
              onDiscardTest={(id) =>
                setProgressState((prev) => removeActiveTestFromState(prev, id))
              }
            />
          )}

          {activeSection === 'analytics' && (
            <AnalyticsPage
              allQuestions={allQuestions}
              progressState={progressState}
              onViewResult={(res) => {
                setViewingResult(res);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onDeleteResult={(resId) =>
                setProgressState((prev) => ({
                  ...prev,
                  completedTests: prev.completedTests.filter(
                    (r) => r.resultId !== resId
                  ),
                }))
              }
              onImportQuestions={(qs) =>
                setProgressState((prev) => appendImportedQuestionsInState(prev, qs))
              }
              onRestoreBackup={(nextState) => setProgressState(nextState)}
              onResetProgress={() =>
                setProgressState({
                  bookmarks: [],
                  questionProgress: {},
                  activeTests: {},
                  completedTests: [],
                  importedQuestions: progressState.importedQuestions,
                })
              }
            />
          )}

          {activeSection === 'bookmarks' && (
            <BookmarksPage
              allQuestions={allQuestions}
              progressState={progressState}
              onToggleBookmark={handleToggleBookmark}
              onRecordAttempt={handleRecordAttempt}
              onStartTest={startNewTest}
            />
          )}
        </>
      )}
    </Layout>
  );
}

export default App;
