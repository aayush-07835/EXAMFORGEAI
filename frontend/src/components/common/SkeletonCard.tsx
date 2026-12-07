import React from 'react';

interface SkeletonCardProps {
  lines?: number;
  className?: string;
}

export const SkeletonCard: React.FC<SkeletonCardProps> = ({ lines = 3, className = '' }) => {
  return (
    <div
      className={`rounded-xl bg-[#151B35] border border-[#C4B5FD]/10 p-5 space-y-3 ${className}`}
      aria-hidden="true"
    >
      <div className="h-4 w-1/3 rounded-md ef-skeleton" />
      <div className="h-6 w-2/3 rounded-md ef-skeleton" />
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className={`h-3 rounded-md ef-skeleton ${idx === lines - 1 ? 'w-1/2' : 'w-full'}`}
        />
      ))}
    </div>
  );
};
