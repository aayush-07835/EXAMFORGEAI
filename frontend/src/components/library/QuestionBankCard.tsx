import React from 'react';
import { motion } from 'motion/react';
import { Eye, Play, Trash2 } from 'lucide-react';
import type { QuestionBank, QuestionType } from '../../types';

const TYPE_LABEL: Record<QuestionType, string> = {
  mcq: 'MCQ',
  short_answer: 'Short Answer (2M)',
  long_answer: 'Long Answer (5M)',
  mixed: 'Mixed Format',
};

interface QuestionBankCardProps {
  bank: QuestionBank;
  index: number;
  onViewDetails: (bank: QuestionBank) => void;
  onPractice: (bankId: string) => void;
  onRequestDelete: (bank: QuestionBank) => void;
}

export const QuestionBankCard: React.FC<QuestionBankCardProps> = ({
  bank,
  index,
  onViewDetails,
  onPractice,
  onRequestDelete,
}) => {
  const formattedDate = new Date(bank.createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: Math.min(index * 0.05, 0.3), ease: [0.16, 1, 0.3, 1] }}
      className="rounded-2xl bg-[#151B35] border border-[#C4B5FD]/12 hover:border-[#8B5CF6]/35 p-5 flex flex-col justify-between transition-colors"
    >
      <div>
        <div className="flex items-center justify-between gap-2 text-xs text-[#C4B5FD]">
          <span className="truncate font-medium">
            {bank.subject} · {TYPE_LABEL[bank.questionType]}
          </span>
          <span className="font-mono text-[#A5A9C5] shrink-0">{bank.sourceFileType}</span>
        </div>

        <h3 className="mt-2 text-base font-bold text-[#F5F3FF] leading-snug line-clamp-2">
          {bank.title}
        </h3>

        <p className="mt-1.5 text-xs text-[#A5A9C5] truncate" title={bank.topic}>
          Topic: {bank.topic}
        </p>

        <div className="mt-4 pt-3 border-t border-[#C4B5FD]/10 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#A5A9C5] tabular-nums">
          <span>{bank.questionCount} Questions</span>
          <span aria-hidden="true">·</span>
          <span className="capitalize">{bank.difficulty}</span>
          <span aria-hidden="true">·</span>
          <span>{formattedDate}</span>
        </div>

        <p className="mt-1.5 text-xs text-[#A5A9C5] truncate">
          Source: {bank.sourceFileName}
          {bank.bestScorePercent !== undefined && (
            <span className="text-emerald-300 tabular-nums"> · Best {bank.bestScorePercent}%</span>
          )}
        </p>
      </div>

      <div className="mt-5 pt-4 border-t border-[#C4B5FD]/10 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onPractice(bank.id)}
          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-[#6D28D9] to-[#2546D3] hover:brightness-110 transition-all whitespace-nowrap"
        >
          <Play className="w-3.5 h-3.5" />
          <span>Practice</span>
        </button>

        <button
          type="button"
          onClick={() => onViewDetails(bank)}
          aria-label={`View details for ${bank.title}`}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-[#F5F3FF] bg-[#10152B] border border-[#C4B5FD]/15 hover:border-[#8B5CF6]/45 transition-colors whitespace-nowrap shrink-0"
        >
          <Eye className="w-3.5 h-3.5 text-[#C4B5FD]" />
          <span>Details</span>
        </button>

        <button
          type="button"
          onClick={() => onRequestDelete(bank)}
          aria-label={`Delete ${bank.title}`}
          className="p-2 rounded-lg text-[#A5A9C5] hover:text-rose-300 hover:bg-rose-500/10 border border-transparent hover:border-rose-400/25 transition-colors shrink-0"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </motion.article>
  );
};
