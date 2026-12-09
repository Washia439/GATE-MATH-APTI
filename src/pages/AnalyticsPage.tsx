import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Download,
  Eye,
  FileUp,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  CompletedTestResult,
  PyqQuestion,
  Subject,
  UserProgressState,
} from '../types/pyq';
import { validateImportedQuestionsJson } from '../db/questionDatabase';
import { formatDurationReadable } from '../engine/timer';

interface AnalyticsPageProps {
  allQuestions: PyqQuestion[];
  progressState: UserProgressState;
  onViewResult: (result: CompletedTestResult) => void;
  onDeleteResult: (resultId: string) => void;
  onImportQuestions: (questions: PyqQuestion[]) => void;
  onRestoreBackup: (nextState: UserProgressState) => void;
  onResetProgress: () => void;
}

export const AnalyticsPage: React.FC<AnalyticsPageProps> = ({
  allQuestions,
  progressState,
  onViewResult,
  onDeleteResult,
  onImportQuestions,
  onRestoreBackup,
  onResetProgress,
}) => {
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const topicStats = useMemo(() => {
    const map = new Map<
      string,
      { subject: Subject; topic: string; total: number; attempted: number; correct: number }
    >();

    for (const q of allQuestions) {
      const key = `${q.subject}::${q.topic}`;
      const existing = map.get(key) ?? {
        subject: q.subject,
        topic: q.topic,
        total: 0,
        attempted: 0,
        correct: 0,
      };
      existing.total += 1;
      const rec = progressState.questionProgress[q.id];
      if (rec) {
        existing.attempted += 1;
        if (rec.lastStatus === 'correct') existing.correct += 1;
      }
      map.set(key, existing);
    }

    return Array.from(map.values()).sort((a, b) => {
      const accA = a.attempted > 0 ? a.correct / a.attempted : 2;
      const accB = b.attempted > 0 ? b.correct / b.attempted : 2;
      return accA - accB || b.total - a.total;
    });
  }, [allQuestions, progressState.questionProgress]);

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(progressState, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rosette-gate-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleBackupUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    setImportMessage(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as UserProgressState;
      if (!parsed || typeof parsed !== 'object' || !parsed.questionProgress) {
        throw new Error('Invalid progress backup JSON file.');
      }
      onRestoreBackup(parsed);
      setImportMessage('Progress backup restored successfully.');
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Failed to import backup.');
    } finally {
      e.target.value = '';
    }
  };

  const handlePyqJsonImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    setImportMessage(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as unknown;
      const { valid, errors } = validateImportedQuestionsJson(parsed);
      if (valid.length === 0) {
        throw new Error(errors[0] || 'No valid PYQ records found in JSON.');
      }
      onImportQuestions(valid);
      setImportMessage(
        `Imported ${valid.length} verified PYQ(s).${
          errors.length > 0 ? ` (${errors.length} skipped)` : ''
        }`
      );
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Failed to parse PYQ JSON.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-pink-600 uppercase tracking-wider">
          <BarChart3 className="w-3.5 h-3.5" />
          <span>Performance & History</span>
        </div>
        <h1 className="font-display text-3xl font-bold text-[#3B2430] mt-1">
          Performance Analytics
        </h1>
      </div>

      {/* Completed Tests History */}
      <section className="rounded-3xl bg-white border border-pink-100 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-[#3B2430]">
            Completed Test History ({progressState.completedTests.length})
          </h2>
        </div>

        {progressState.completedTests.length === 0 ? (
          <div className="rounded-2xl bg-[#FFF9FA] border border-pink-100 p-8 text-center text-sm text-[#7A5B6B]">
            No tests submitted yet. Complete any Year-wise, Subject, or Custom Mock Test to see your detailed scorecards here.
          </div>
        ) : (
          <div className="space-y-3">
            {progressState.completedTests.map((res) => (
              <div
                key={res.resultId}
                className="rounded-2xl bg-[#FFF9FA] border border-pink-100 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="font-semibold text-sm sm:text-base text-[#3B2430]">
                    {res.title}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#7A5B6B] font-mono-num">
                    <span>{new Date(res.completedAt).toLocaleDateString()}</span>
                    <span className="text-pink-700 font-semibold">
                      Score: {res.marksObtained}/{res.maxMarks}
                    </span>
                    <span>Accuracy: {res.accuracy}%</span>
                    <span>Time: {formatDurationReadable(res.timeSpentSeconds)}</span>
                    <span>
                      ✓ {res.correct} · ✕ {res.incorrect} · – {res.unattempted}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onViewResult(res)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-400 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Analysis</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteResult(res.resultId)}
                    title="Delete test record"
                    className="p-2 rounded-xl border border-pink-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Topic-wise Accuracy Table */}
      <section className="rounded-3xl bg-white border border-pink-100 p-5 sm:p-6 shadow-xs space-y-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#3B2430]">
            Topic-wise Mastery Breakdown
          </h2>
          <p className="text-xs text-[#7A5B6B]">
            Lowest-accuracy attempted topics appear first so you know what to revise next.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-pink-100 text-[#7A5B6B]">
                <th className="py-2.5 pr-4 font-semibold">Topic</th>
                <th className="py-2.5 pr-4 font-semibold">Subject</th>
                <th className="py-2.5 pr-4 font-semibold">Attempted</th>
                <th className="py-2.5 pr-4 font-semibold">Correct</th>
                <th className="py-2.5 font-semibold">Accuracy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-pink-50">
              {topicStats.map((row) => {
                const acc =
                  row.attempted > 0
                    ? Math.round((row.correct / row.attempted) * 100)
                    : null;
                return (
                  <tr key={`${row.subject}-${row.topic}`} className="hover:bg-pink-50/40">
                    <td className="py-2.5 pr-4 font-medium text-[#3B2430]">{row.topic}</td>
                    <td className="py-2.5 pr-4 text-[#7A5B6B]">{row.subject}</td>
                    <td className="py-2.5 pr-4 font-mono-num">
                      {row.attempted}/{row.total}
                    </td>
                    <td className="py-2.5 pr-4 font-mono-num text-emerald-700">
                      {row.correct}
                    </td>
                    <td className="py-2.5 font-mono-num">
                      {acc === null ? (
                        <span className="text-[#9D8291]">—</span>
                      ) : (
                        <span
                          className={`px-2 py-0.5 rounded-md text-xs font-semibold ${
                            acc >= 75
                              ? 'bg-emerald-50 text-emerald-700'
                              : acc >= 50
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {acc}%
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Data Persistence & Verified Question Import */}
      <section className="rounded-3xl bg-white border border-pink-100 p-5 sm:p-6 shadow-xs space-y-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#3B2430]">
            Local Data Backup & Verified PYQ Import
          </h2>
          <p className="text-xs text-[#7A5B6B] mt-0.5">
            All attempts, test history, and bookmarks are stored locally in your browser. You can also import additional verified JSON questions matching <code className="text-pink-700">pyq/schema.json</code>.
          </p>
        </div>

        {(importMessage || importError) && (
          <div
            className={`rounded-xl p-3 text-xs font-medium flex items-center gap-2 ${
              importError
                ? 'bg-rose-50 border border-rose-200 text-rose-700'
                : 'bg-emerald-50 border border-emerald-200 text-emerald-700'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{importError || importMessage}</span>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-pink-50 border border-pink-200 text-pink-700 hover:bg-pink-100 text-xs font-semibold cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export Progress JSON</span>
          </button>

          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-pink-200 text-[#5D3D4E] hover:bg-pink-50 text-xs font-semibold cursor-pointer">
            <Upload className="w-4 h-4 text-pink-600" />
            <span>Restore Progress JSON</span>
            <input
              type="file"
              accept="application/json"
              className="hidden"
              onChange={handleBackupUpload}
            />
          </label>

          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-pink-200 text-[#5D3D4E] hover:bg-pink-50 text-xs font-semibold cursor-pointer">
            <FileUp className="w-4 h-4 text-pink-600" />
            <span>Import Verified PYQs (JSON)</span>
            <input
              type="file"
              accept="application/json"
              className="hidden"
              onChange={handlePyqJsonImport}
            />
          </label>

          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  'Reset all local progress, bookmarks, and test history? The PYQ question bank itself will stay intact.'
                )
              ) {
                onResetProgress();
              }
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 text-xs font-semibold cursor-pointer ml-auto"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Progress</span>
          </button>
        </div>
      </section>
    </div>
  );
};
