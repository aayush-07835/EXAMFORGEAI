import React from 'react';

interface LogoProps {
  showWordmark?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({
  showWordmark = true,
  size = 'md',
  className = '',
}) => {
  const iconSize = size === 'sm' ? 28 : size === 'lg' ? 38 : 32;
  const textClass =
    size === 'sm'
      ? 'text-base font-bold tracking-tight'
      : size === 'lg'
      ? 'text-xl font-bold tracking-tight'
      : 'text-lg font-bold tracking-tight';

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <span
        style={{ width: iconSize, height: iconSize }}
        className="inline-flex items-center justify-center rounded-lg overflow-hidden bg-[#10152B] shrink-0"
      >
        <img
          src="/assets/aistudio/image_1aa8fe89.png"
          alt="ExamForge AI logo"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover scale-[1.22]"
        />
      </span>
      {showWordmark && (
        <span className={`font-display text-[#F5F3FF] ${textClass}`}>
          ExamForge <span className="text-[#C4B5FD]">AI</span>
        </span>
      )}
    </span>
  );
};
