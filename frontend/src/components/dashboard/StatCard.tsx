import React from 'react';
import { motion } from 'motion/react';
import type { LucideIcon } from 'lucide-react';
import { useAnimatedCounter } from '../../hooks/useAnimatedCounter';

interface StatCardProps {
  label: string;
  value: number;
  suffix?: string;
  sublabel: string;
  icon: LucideIcon;
  index?: number;
  highlight?: boolean;
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  suffix = '',
  sublabel,
  icon: Icon,
  index = 0,
  highlight = false,
  onClick,
}) => {
  const animated = useAnimatedCounter(value, 750);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: index * 0.06, ease: [0.16, 1, 0.3, 1] }}
      onClick={onClick}
      className={`rounded-2xl border p-5 transition-colors ${
        highlight
          ? 'bg-gradient-to-br from-[#6D28D9]/22 via-[#151B35] to-[#2546D3]/20 border-[#8B5CF6]/35'
          : 'bg-[#151B35] border-[#C4B5FD]/12'
      } ${onClick ? 'cursor-pointer hover:border-[#8B5CF6]/50' : ''}`}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-[#A5A9C5]">{label}</p>
        <div
          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
            highlight
              ? 'bg-[#6D28D9]/35 text-[#F5F3FF]'
              : 'bg-[#10152B] text-[#C4B5FD] border border-[#C4B5FD]/10'
          }`}
        >
          <Icon className="w-4 h-4" />
        </div>
      </div>

      <p className="mt-3 font-display text-3xl font-bold text-[#F5F3FF] tabular-nums tracking-tight">
        {animated}
        {suffix}
      </p>

      <p className="mt-1.5 text-xs text-[#A5A9C5] truncate">{sublabel}</p>
    </motion.div>
  );
};
