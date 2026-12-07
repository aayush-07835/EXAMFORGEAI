import React from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { SkeletonCard } from '../common/SkeletonCard';

interface GenerationProgressProps {
  progressPercent: number;
  currentStepIndex: number;
}

const STEPS = [
  'Reading document structure & metadata',
  'Identifying high-yield academic concepts',
  'Drafting formatted exam questions',
  'Packaging answer keys & explanations',
];

export const GenerationProgress: React.FC<GenerationProgressProps> = ({
  progressPercent,
  currentStepIndex,
}) => {
  return (
    <div className="rounded-2xl bg-[#151B35] border border-[#8B5CF6]/35 p-6 space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Loader2 className="w-5 h-5 text-[#C4B5FD] animate-spin shrink-0" />
          <div>
            <p className="text-sm font-semibold text-[#F5F3FF]">
              Generating Demo Question Bank...
            </p>
            <p className="text-xs text-[#A5A9C5]">
              Simulating structured question extraction locally
            </p>
          </div>
        </div>
        <span className="font-mono text-sm font-semibold text-[#C4B5FD] tabular-nums">
          {progressPercent}%
        </span>
      </div>

      <div className="h-2 w-full rounded-full bg-[#10152B] overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#6D28D9] via-[#8B5CF6] to-[#2546D3] transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {STEPS.map((step, idx) => {
          const isDone = idx < currentStepIndex;
          const isCurrent = idx === currentStepIndex;
          return (
            <div
              key={step}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs border ${
                isDone
                  ? 'bg-emerald-500/10 border-emerald-400/25 text-emerald-300'
                  : isCurrent
                  ? 'bg-[#6D28D9]/20 border-[#8B5CF6]/40 text-[#F5F3FF]'
                  : 'bg-[#10152B]/60 border-[#C4B5FD]/10 text-[#A5A9C5]/70'
              }`}
            >
              <CheckCircle2
                className={`w-3.5 h-3.5 shrink-0 ${
                  isDone ? 'text-emerald-400' : isCurrent ? 'text-[#C4B5FD]' : 'opacity-30'
                }`}
              />
              <span className="truncate">{step}</span>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
        <SkeletonCard lines={2} />
        <SkeletonCard lines={2} />
      </div>
    </div>
  );
};
