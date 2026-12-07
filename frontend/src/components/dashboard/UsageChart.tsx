import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { BarChart3 } from 'lucide-react';
import { DEMO_USAGE_MONTHLY, DEMO_USAGE_WEEKLY } from '../../data/demoData';
import { API_CONFIG, apiClient } from '../../services/api';
import type { UsageDataPoint } from '../../types';

interface UsageChartProps {
  isEmpty?: boolean;
}

export const UsageChart: React.FC<UsageChartProps> = ({ isEmpty = false }) => {
  const [range, setRange] = useState<'weekly' | 'monthly'>('weekly');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [serverData, setServerData] = useState<UsageDataPoint[]>([]);

  useEffect(() => {
    if (API_CONFIG.isDemoMode) return;
    let live = true;
    apiClient.get<{ points: UsageDataPoint[] }>(`/dashboard/usage?range=${range}`)
      .then((response) => { if (live) setServerData(response.data.points); })
      .catch(() => { if (live) setServerData([]); });
    return () => { live = false; };
  }, [range]);

  const data = API_CONFIG.isDemoMode ? (range === 'weekly' ? DEMO_USAGE_WEEKLY : DEMO_USAGE_MONTHLY) : serverData;
  const maxVal = Math.max(
    1,
    ...data.flatMap((d) => [d.questionsGenerated, d.questionsPracticed])
  );

  return (
    <div className="rounded-2xl bg-[#151B35] border border-[#C4B5FD]/12 p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-[#F5F3FF]">Study &amp; Practice Activity</h2>
          <p className="mt-0.5 text-xs text-[#A5A9C5]">
            {isEmpty
              ? 'Activity metrics appear once you generate or practice a question bank.'
              : `Questions generated vs. questions completed in practice mode${API_CONFIG.isDemoMode ? ' (Demo data)' : ''}`}
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#10152B] border border-[#C4B5FD]/12 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setRange('weekly')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              range === 'weekly'
                ? 'bg-[#6D28D9] text-white'
                : 'text-[#A5A9C5] hover:text-[#F5F3FF]'
            }`}
          >
            7 Days
          </button>
          <button
            type="button"
            onClick={() => setRange('monthly')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              range === 'monthly'
                ? 'bg-[#6D28D9] text-white'
                : 'text-[#A5A9C5] hover:text-[#F5F3FF]'
            }`}
          >
            4 Weeks
          </button>
        </div>
      </div>

      {isEmpty ? (
        <div className="mt-8 py-12 flex flex-col items-center justify-center text-center border border-dashed border-[#C4B5FD]/15 rounded-xl bg-[#10152B]/40">
          <BarChart3 className="w-7 h-7 text-[#A5A9C5]/60" />
          <p className="mt-2.5 text-sm font-medium text-[#F5F3FF]">No study activity recorded yet</p>
          <p className="mt-1 text-xs text-[#A5A9C5] max-w-xs">
            Generate your first question bank or complete a practice quiz to populate your weekly
            progress chart.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-6 flex items-center gap-5 text-xs text-[#A5A9C5]">
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#8B5CF6]" aria-hidden="true" />
              <span>Generated</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#2546D3]" aria-hidden="true" />
              <span>Practiced</span>
            </span>
          </div>

          <div
            className="mt-6 grid gap-3 items-end h-48 pt-6 border-b border-[#C4B5FD]/12 pb-2"
            style={{ gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` }}
          >
            {data.map((point, idx) => {
              const genRatio = Math.max(0.08, point.questionsGenerated / maxVal);
              const pracRatio = Math.max(0.08, point.questionsPracticed / maxVal);
              const isHovered = hoveredIdx === idx;

              return (
                <div
                  key={`${range}_${point.label}`}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="relative h-full flex flex-col justify-end items-center group"
                >
                  {isHovered && (
                    <div className="pointer-events-none absolute -top-11 z-20 px-2.5 py-1.5 rounded-lg bg-[#090B1A] border border-[#C4B5FD]/25 shadow-lg text-[11px] whitespace-nowrap tabular-nums">
                      <span className="text-[#C4B5FD] font-semibold">
                        {point.questionsGenerated} gen
                      </span>
                      <span className="text-[#A5A9C5] mx-1">·</span>
                      <span className="text-[#93C5FD] font-semibold">
                        {point.questionsPracticed} prac
                      </span>
                    </div>
                  )}

                  <div className="w-full max-w-[44px] h-full flex items-end justify-center gap-1.5">
                    <motion.div
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: genRatio }}
                      transition={{ duration: 0.45, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                      style={{ transformOrigin: 'bottom' }}
                      className="w-1/2 h-full rounded-t-md bg-gradient-to-t from-[#6D28D9] to-[#8B5CF6] opacity-90 group-hover:opacity-100 transition-opacity"
                      title={`${point.label}: ${point.questionsGenerated} generated`}
                    />
                    <motion.div
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: pracRatio }}
                      transition={{
                        duration: 0.45,
                        delay: idx * 0.04 + 0.05,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      style={{ transformOrigin: 'bottom' }}
                      className="w-1/2 h-full rounded-t-md bg-gradient-to-t from-[#2546D3] to-[#60A5FA] opacity-85 group-hover:opacity-100 transition-opacity"
                      title={`${point.label}: ${point.questionsPracticed} practiced`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div
            className="mt-2 grid gap-3 text-center"
            style={{ gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` }}
          >
            {data.map((point) => (
              <span key={point.label} className="text-xs text-[#A5A9C5] tabular-nums">
                {point.label}
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
