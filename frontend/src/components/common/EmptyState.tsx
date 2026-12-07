import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  primaryAction?: {
    label: string;
    onClick: () => void;
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  primaryAction,
  secondaryAction,
}) => {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6 rounded-2xl bg-[#151B35]/60 border border-[#C4B5FD]/12">
      <div className="w-12 h-12 rounded-xl bg-[#10152B] border border-[#8B5CF6]/25 flex items-center justify-center text-[#C4B5FD]">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="mt-4 text-lg font-semibold text-[#F5F3FF]">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-[#A5A9C5] leading-relaxed">{description}</p>
      {(primaryAction || secondaryAction) && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {primaryAction && (
            <button
              type="button"
              onClick={primaryAction.onClick}
              className="px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-[#6D28D9] to-[#2546D3] hover:brightness-110 transition-all whitespace-nowrap shrink-0"
            >
              {primaryAction.label}
            </button>
          )}
          {secondaryAction && (
            <button
              type="button"
              onClick={secondaryAction.onClick}
              className="px-4 py-2.5 rounded-lg text-sm font-medium text-[#C4B5FD] bg-[#10152B] border border-[#C4B5FD]/15 hover:border-[#C4B5FD]/35 transition-colors whitespace-nowrap shrink-0"
            >
              {secondaryAction.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
