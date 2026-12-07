import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Send } from 'lucide-react';
import type { PracticeAnswer, Question } from '../../types';

interface PracticeQuestionViewProps {
  questions: Question[];
  currentIndex: number;
  answers: Record<string, PracticeAnswer>;
  onSelectIndex: (index: number) => void;
  onSelectMcqOption: (questionId: string, optionId: string) => void;
  onChangeWrittenResponse: (questionId: string, text: string) => void;
  onRequestSubmit: () => void;
}

export const PracticeQuestionView: React.FC<PracticeQuestionViewProps> = ({
  questions,
  currentIndex,
  answers,
  onSelectIndex,
  onSelectMcqOption,
  onChangeWrittenResponse,
  onRequestSubmit,
}) => {
  const question = questions[currentIndex];
  if (!question) return null;

  const currentAnswer = answers[question.id];
  const answeredCount = questions.filter((q) => {
    const a = answers[q.id];
    if (!a) return false;
    return q.format === 'mcq'
      ? Boolean(a.selectedOptionId)
      : Boolean(a.writtenResponse && a.writtenResponse.trim().length > 0);
  }).length;

  const progressPercent = Math.round((answeredCount / questions.length) * 100);
  const isFirst = currentIndex === 0;
  const isLast = currentIndex === questions.length - 1;

  return (
    <div className="space-y-6">
      {/* Progress & Question Number Bar */}
      <div className="rounded-2xl bg-[#151B35] border border-[#C4B5FD]/12 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-semibold text-[#F5F3FF] tabular-nums">
            Question {currentIndex + 1} of {questions.length}
          </span>
          <span className="text-[#A5A9C5] tabular-nums">
            {answeredCount} of {questions.length} answered ({progressPercent}%)
          </span>
        </div>

        <div className="h-2 w-full rounded-full bg-[#10152B] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#6D28D9] to-[#2546D3] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Question Navigator */}
        <div className="flex flex-wrap gap-2 pt-1" role="navigation" aria-label="Question jump list">
          {questions.map((q, idx) => {
            const ans = answers[q.id];
            const isAnswered =
              q.format === 'mcq'
                ? Boolean(ans?.selectedOptionId)
                : Boolean(ans?.writtenResponse && ans.writtenResponse.trim().length > 0);
            const isCurrent = idx === currentIndex;

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => onSelectIndex(idx)}
                aria-label={`Jump to question ${idx + 1}${isAnswered ? ', answered' : ''}`}
                aria-current={isCurrent ? 'step' : undefined}
                className={`w-9 h-9 rounded-lg font-mono text-xs font-semibold tabular-nums transition-all border ${
                  isCurrent
                    ? 'bg-gradient-to-br from-[#6D28D9] to-[#2546D3] border-[#C4B5FD]/50 text-white'
                    : isAnswered
                    ? 'bg-[#6D28D9]/22 border-[#8B5CF6]/40 text-[#F5F3FF]'
                    : 'bg-[#10152B] border-[#C4B5FD]/12 text-[#A5A9C5] hover:text-[#F5F3FF] hover:border-[#C4B5FD]/30'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Question Card (strictly NO answers or explanations shown here) */}
      <AnimatePresence mode="wait">
        <motion.div
          key={question.id}
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -10 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-2xl bg-[#151B35] border border-[#C4B5FD]/14 p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A5A9C5]">
            <span className="font-medium text-[#C4B5FD]">
              {question.topicTag} ·{' '}
              {question.format === 'mcq'
                ? 'Multiple Choice'
                : question.format === 'short_answer'
                ? 'Short Answer'
                : 'Long Answer'}
            </span>
            <span className="font-mono tabular-nums capitalize">
              {question.difficulty} · {question.marks} {question.marks === 1 ? 'Mark' : 'Marks'}
            </span>
          </div>

          <h2 className="text-lg sm:text-xl font-semibold text-[#F5F3FF] leading-relaxed">
            {question.prompt}
          </h2>

          {question.format === 'mcq' && question.options ? (
            <div className="space-y-3" role="radiogroup" aria-label={`Options for question ${currentIndex + 1}`}>
              {question.options.map((opt) => {
                const selected = currentAnswer?.selectedOptionId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => onSelectMcqOption(question.id, opt.id)}
                    className={`w-full text-left flex items-start gap-3.5 p-4 rounded-xl border transition-all ${
                      selected
                        ? 'bg-[#6D28D9]/24 border-[#8B5CF6] text-[#F5F3FF]'
                        : 'bg-[#10152B] border-[#C4B5FD]/12 text-[#A5A9C5] hover:border-[#C4B5FD]/35 hover:text-[#F5F3FF]'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center font-mono text-xs font-bold shrink-0 border ${
                        selected
                          ? 'bg-[#6D28D9] border-[#C4B5FD]/50 text-white'
                          : 'bg-[#151B35] border-[#C4B5FD]/15 text-[#C4B5FD]'
                      }`}
                    >
                      {opt.label}
                    </span>
                    <span className="text-sm leading-relaxed pt-0.5">{opt.text}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2">
              <label
                htmlFor={`written-${question.id}`}
                className="block text-xs font-medium text-[#C4B5FD]"
              >
                Your Written Response ({question.marks} Marks)
              </label>
              <textarea
                id={`written-${question.id}`}
                rows={question.format === 'long_answer' ? 7 : 4}
                value={currentAnswer?.writtenResponse ?? ''}
                onChange={(e) => onChangeWrittenResponse(question.id, e.target.value)}
                placeholder={
                  question.format === 'long_answer'
                    ? 'Structure your detailed explanation with assumptions, reasoning, and examples...'
                    : 'Write a concise response covering the key mechanism...'
                }
                className="w-full rounded-xl bg-[#10152B] border border-[#C4B5FD]/15 focus:border-[#8B5CF6] px-4 py-3 text-sm text-[#F5F3FF] placeholder-[#A5A9C5]/50 resize-y"
              />
              <p className="text-xs text-[#A5A9C5] tabular-nums">
                {(currentAnswer?.writtenResponse ?? '').trim().length} characters entered · Model
                answer &amp; rubric will be shown after submission.
              </p>
            </div>
          )}

          {/* Navigation Controls */}
          <div className="pt-4 border-t border-[#C4B5FD]/10 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onSelectIndex(currentIndex - 1)}
              disabled={isFirst}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-[#F5F3FF] bg-[#10152B] border border-[#C4B5FD]/15 hover:border-[#8B5CF6]/45 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <div className="flex items-center gap-3">
              {!isLast && (
                <button
                  type="button"
                  onClick={() => onSelectIndex(currentIndex + 1)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-[#F5F3FF] bg-[#10152B] border border-[#C4B5FD]/15 hover:border-[#8B5CF6]/45 transition-colors"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={onRequestSubmit}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#6D28D9] to-[#2546D3] hover:brightness-110 transition-all"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Submit Answers</span>
              </button>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
