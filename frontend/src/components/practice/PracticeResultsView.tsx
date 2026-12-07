import React from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  LayoutDashboard,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { useAnimatedCounter } from '../../hooks/useAnimatedCounter';
import type { PracticeResult, QuestionBank } from '../../types';

interface PracticeResultsViewProps {
  bank: QuestionBank;
  result: PracticeResult;
  onRetry: () => void;
  onBackToLibrary: () => void;
  onBackToDashboard: () => void;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${secs.toString().padStart(2, '0')}s`;
}

export const PracticeResultsView: React.FC<PracticeResultsViewProps> = ({
  bank,
  result,
  onRetry,
  onBackToLibrary,
  onBackToDashboard,
}) => {
  const animatedScore = useAnimatedCounter(result.scorePercent, 750);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      {/* Score Summary Card */}
      <section className="rounded-2xl bg-gradient-to-br from-[#6D28D9]/22 via-[#151B35] to-[#2546D3]/20 border border-[#8B5CF6]/35 p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-semibold text-[#C4B5FD]">
              Practice Completed · {bank.subject}
            </p>
            <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#F5F3FF]">
              {bank.title}
            </h2>
            <p className="mt-2 text-sm text-[#A5A9C5]">
              Answers and detailed explanations are now unlocked below for review.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 shrink-0">
            <div className="px-5 py-3.5 rounded-xl bg-[#10152B]/90 border border-[#C4B5FD]/15">
              <p className="text-xs text-[#A5A9C5]">Overall Score</p>
              <p className="mt-1 font-display text-3xl font-bold text-[#F5F3FF] tabular-nums">
                {animatedScore}%
              </p>
            </div>

            <div className="space-y-1.5 text-xs text-[#A5A9C5] tabular-nums">
              <p>
                Marks:{' '}
                <span className="font-semibold text-[#F5F3FF]">
                  {result.earnedMarks} / {result.totalMarks}
                </span>
              </p>
              {result.totalMcqCount > 0 && (
                <p>
                  MCQ Accuracy:{' '}
                  <span className="font-semibold text-[#F5F3FF]">
                    {result.correctMcqCount} / {result.totalMcqCount} correct
                  </span>
                </p>
              )}
              <p>
                Time Elapsed:{' '}
                <span className="font-semibold text-[#F5F3FF]">
                  {formatDuration(result.durationSeconds)}
                </span>
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-[#C4B5FD]/15 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#6D28D9] to-[#2546D3] hover:brightness-110 transition-all"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retry Practice</span>
          </button>
          <button
            type="button"
            onClick={onBackToLibrary}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-[#F5F3FF] bg-[#10152B] border border-[#C4B5FD]/15 hover:border-[#8B5CF6]/45 transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#C4B5FD]" />
            <span>Back to Library</span>
          </button>
          <button
            type="button"
            onClick={onBackToDashboard}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium text-[#A5A9C5] hover:text-[#F5F3FF] transition-colors"
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </button>
        </div>
      </section>

      {/* Question-by-Question Review */}
      <section className="space-y-4">
        <h3 className="text-base font-semibold text-[#F5F3FF]">Detailed Answer Review</h3>

        {(bank.questions ?? []).map((q, idx) => {
          const item = result.feedback[idx];
          if (!item) return null;

          const statusBlock =
            item.isCorrect === true ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Correct</span>
              </span>
            ) : item.isCorrect === false ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-300">
                <XCircle className="w-4 h-4 text-rose-400" />
                <span>Incorrect</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C4B5FD]">
                <ClipboardCheck className="w-4 h-4 text-[#C4B5FD]" />
                <span>Rubric Review</span>
              </span>
            );

          return (
            <article
              key={q.id}
              className={`rounded-2xl bg-[#151B35] border p-5 sm:p-6 space-y-4 ${
                item.isCorrect === true
                  ? 'border-emerald-400/25'
                  : item.isCorrect === false
                  ? 'border-rose-400/25'
                  : 'border-[#C4B5FD]/14'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-xs">
                  <span className="font-mono font-semibold text-[#C4B5FD] tabular-nums">
                    Question {idx + 1}
                  </span>
                  <span className="text-[#A5A9C5]">·</span>
                  <span className="text-[#A5A9C5]">{q.topicTag}</span>
                </div>

                <div className="flex items-center gap-3">
                  {statusBlock}
                  <span className="font-mono text-xs text-[#A5A9C5] tabular-nums">
                    {item.earnedMarks}/{item.marks} marks
                  </span>
                </div>
              </div>

              <p className="text-sm sm:text-base font-medium text-[#F5F3FF] leading-relaxed">
                {q.prompt}
              </p>

              {q.format === 'mcq' && q.options ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt) => {
                    const isSelected = item.selectedOptionId === opt.id;
                    const isAnswer = item.correctOptionId === opt.id;

                    let cardStyle = 'bg-[#10152B] border-[#C4B5FD]/10 text-[#A5A9C5]';
                    if (isAnswer) {
                      cardStyle = 'bg-emerald-500/12 border-emerald-400/40 text-emerald-200';
                    } else if (isSelected && !isAnswer) {
                      cardStyle = 'bg-rose-500/12 border-rose-400/40 text-rose-200';
                    }

                    return (
                      <div
                        key={opt.id}
                        className={`flex items-start justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-xs ${cardStyle}`}
                      >
                        <div>
                          <span className="font-semibold mr-1.5">{opt.label}.</span>
                          <span>{opt.text}</span>
                        </div>
                        {isAnswer && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300 shrink-0">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Answer
                          </span>
                        )}
                        {isSelected && !isAnswer && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-300 shrink-0">
                            <XCircle className="w-3.5 h-3.5" />
                            Yours
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-xl bg-[#10152B] border border-[#C4B5FD]/12 p-3.5">
                    <p className="text-xs font-semibold text-[#A5A9C5]">Your Submitted Response</p>
                    <p className="mt-1 text-xs sm:text-sm text-[#F5F3FF] leading-relaxed">
                      {item.writtenResponse?.trim()
                        ? item.writtenResponse
                        : 'No written response submitted.'}
                    </p>
                  </div>
                  <div className="rounded-xl bg-emerald-500/[0.07] border border-emerald-400/25 p-3.5">
                    <p className="text-xs font-semibold text-emerald-300">Model Answer</p>
                    <p className="mt-1 text-xs sm:text-sm text-[#F5F3FF] leading-relaxed">
                      {item.modelAnswer}
                    </p>
                  </div>
                </div>
              )}

              {item.explanation && (
                <div className="rounded-xl bg-[#10152B]/80 border border-[#C4B5FD]/10 p-3.5">
                  <p className="text-xs font-semibold text-[#C4B5FD]">Explanation</p>
                  <p className="mt-1 text-xs sm:text-sm text-[#A5A9C5] leading-relaxed">
                    {item.explanation}
                  </p>
                </div>
              )}
            </article>
          );
        })}
      </section>
    </motion.div>
  );
};
