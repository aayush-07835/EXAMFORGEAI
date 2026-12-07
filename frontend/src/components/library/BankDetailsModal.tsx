import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Eye, EyeOff, Play, X } from 'lucide-react';
import type { QuestionBank } from '../../types';

interface BankDetailsModalProps {
  bank: QuestionBank | null;
  onClose: () => void;
  onStartPractice: (bankId: string) => void;
}

export const BankDetailsModal: React.FC<BankDetailsModalProps> = ({
  bank,
  onClose,
  onStartPractice,
}) => {
  const [revealKeys, setRevealKeys] = useState(false);

  useEffect(() => {
    setRevealKeys(false);
    if (!bank) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [bank, onClose]);

  return (
    <AnimatePresence>
      {bank && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="bank-details-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#050712]/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-3xl max-h-[86vh] flex flex-col rounded-2xl bg-[#151B35] border border-[#C4B5FD]/15 shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 p-6 border-b border-[#C4B5FD]/10">
              <div>
                <p className="text-xs font-medium text-[#C4B5FD]">
                  {bank.subject} · {bank.topic}
                </p>
                <h2
                  id="bank-details-title"
                  className="mt-1 text-xl font-bold text-[#F5F3FF] tracking-tight"
                >
                  {bank.title}
                </h2>
                <p className="mt-1.5 text-xs text-[#A5A9C5] tabular-nums">
                  Source: {bank.sourceFileName} · {bank.questionCount} Questions · Difficulty:{' '}
                  <span className="capitalize">{bank.difficulty}</span> · Cost: {bank.creditCost}{' '}
                  credits
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close question bank details"
                className="p-2 rounded-lg text-[#A5A9C5] hover:text-[#F5F3FF] hover:bg-white/5"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Toolbar */}
            <div className="px-6 py-3 bg-[#10152B]/70 border-b border-[#C4B5FD]/10 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#A5A9C5]">
                Answer keys stay hidden by default so you can practice fairly.
              </p>
              <button
                type="button"
                onClick={() => setRevealKeys((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#C4B5FD] bg-[#151B35] border border-[#C4B5FD]/15 hover:border-[#8B5CF6]/45 transition-colors"
              >
                {revealKeys ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{revealKeys ? 'Hide Answer Keys' : 'Reveal Answer Keys'}</span>
              </button>
            </div>

            {/* Questions Preview */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {(bank.questions ?? []).map((q, idx) => (
                <div
                  key={q.id}
                  className="rounded-xl bg-[#10152B] border border-[#C4B5FD]/10 p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#A5A9C5] tabular-nums">
                    <span className="font-mono text-[#C4B5FD]">
                      Q{idx + 1} ·{' '}
                      {q.format === 'mcq'
                        ? 'MCQ'
                        : q.format === 'short_answer'
                        ? 'Short Answer'
                        : 'Long Answer'}
                    </span>
                    <span className="capitalize">
                      {q.difficulty} · {q.marks} {q.marks === 1 ? 'Mark' : 'Marks'}
                    </span>
                  </div>

                  <p className="text-sm font-medium text-[#F5F3FF] leading-relaxed">{q.prompt}</p>

                  {q.options && (
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      {q.options.map((opt) => (
                        <li
                          key={opt.id}
                          className={`text-xs px-3 py-2 rounded-lg border ${
                            revealKeys && opt.id === q.correctOptionId
                              ? 'bg-emerald-500/12 border-emerald-400/35 text-emerald-200'
                              : 'bg-[#151B35]/60 border-[#C4B5FD]/10 text-[#A5A9C5]'
                          }`}
                        >
                          <span className="font-semibold mr-1.5">{opt.label}.</span>
                          {opt.text}
                        </li>
                      ))}
                    </ul>
                  )}

                  {revealKeys && (
                    <div className="pt-2 border-t border-[#C4B5FD]/10 text-xs space-y-1">
                      <p className="text-emerald-300">
                        <span className="font-semibold">Model Answer:</span> {q.modelAnswer}
                      </p>
                      {q.explanation && (
                        <p className="text-[#A5A9C5]">
                          <span className="font-semibold text-[#C4B5FD]">Explanation:</span>{' '}
                          {q.explanation}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-3 p-5 border-t border-[#C4B5FD]/10">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-xs font-medium text-[#A5A9C5] bg-[#10152B] border border-[#C4B5FD]/12 hover:text-[#F5F3FF]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = bank.id;
                  onClose();
                  onStartPractice(id);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-[#6D28D9] to-[#2546D3] hover:brightness-110"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Start Practice Session</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
