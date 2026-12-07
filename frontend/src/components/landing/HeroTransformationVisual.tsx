import React from 'react';
import { ArrowRight, CheckCircle2, FileText } from 'lucide-react';

export const HeroTransformationVisual: React.FC = () => {
  return (
    <div
      className="relative w-full rounded-2xl bg-[#10152B]/80 border border-[#C4B5FD]/14 p-5 sm:p-7 overflow-hidden"
      aria-label="Illustration showing study notes transforming into structured exam questions"
    >
      {/* Subtle internal glow */}
      <div
        className="pointer-events-none absolute -top-20 right-0 w-72 h-72 rounded-full bg-[#6D28D9]/18 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 left-6 w-64 h-64 rounded-full bg-[#2546D3]/18 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 grid grid-cols-1 md:grid-cols-[1fr_auto_1.25fr] items-center gap-5">
        {/* Left: Floating Source Study Documents */}
        <div className="space-y-3.5">
          <div className="ef-float rounded-xl bg-[#151B35] border border-[#C4B5FD]/15 p-4 shadow-lg shadow-black/25">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#6D28D9]/25 border border-[#8B5CF6]/30 flex items-center justify-center text-[#C4B5FD] shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#F5F3FF] truncate">
                  CS301_Pipelining_Notes.pdf
                </p>
                <p className="mt-0.5 text-xs text-[#A5A9C5] tabular-nums">
                  PDF Document · 4.2 MB · 28 pages
                </p>
              </div>
            </div>
            <div className="mt-3 space-y-1.5" aria-hidden="true">
              <div className="h-1.5 w-full rounded bg-[#C4B5FD]/15" />
              <div className="h-1.5 w-4/5 rounded bg-[#C4B5FD]/10" />
            </div>
          </div>

          <div className="ef-float-delayed rounded-xl bg-[#151B35]/90 border border-[#C4B5FD]/12 p-4 shadow-lg shadow-black/20">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#2546D3]/25 border border-[#2546D3]/40 flex items-center justify-center text-[#C4B5FD] shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#F5F3FF] truncate">
                  Organic_Stereochem_Ch3.docx
                </p>
                <p className="mt-0.5 text-xs text-[#A5A9C5] tabular-nums">
                  DOCX Notes · 1.8 MB · 14 pages
                </p>
              </div>
            </div>
            <div className="mt-3 space-y-1.5" aria-hidden="true">
              <div className="h-1.5 w-5/6 rounded bg-[#C4B5FD]/15" />
              <div className="h-1.5 w-2/3 rounded bg-[#C4B5FD]/10" />
            </div>
          </div>
        </div>

        {/* Center: Transformation Connector */}
        <div className="flex md:flex-col items-center justify-center gap-2 py-1">
          <div className="h-px w-10 md:w-px md:h-10 bg-gradient-to-r md:bg-gradient-to-b from-transparent via-[#8B5CF6]/50 to-[#8B5CF6]" />
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#6D28D9] to-[#2546D3] border border-[#C4B5FD]/30 flex items-center justify-center text-white shadow-lg shadow-[#6D28D9]/30">
            <ArrowRight className="w-4 h-4 md:rotate-0 rotate-90" />
          </div>
          <div className="h-px w-10 md:w-px md:h-10 bg-gradient-to-r md:bg-gradient-to-b from-[#2546D3] via-[#8B5CF6]/50 to-transparent" />
        </div>

        {/* Right: Floating Generated Question Cards */}
        <div className="space-y-3">
          <div className="ef-float-alt rounded-xl bg-[#151B35] border border-[#8B5CF6]/25 p-4 shadow-xl shadow-black/30">
            <div className="flex items-center justify-between text-xs text-[#A5A9C5]">
              <span>Multiple Choice · Medium</span>
              <span className="font-mono tabular-nums text-[#C4B5FD]">1 Mark</span>
            </div>
            <p className="mt-2 text-sm font-medium text-[#F5F3FF] leading-snug">
              How many stall cycles remain after ALU forwarding on an immediate load-use hazard?
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="px-2.5 py-1.5 rounded-lg bg-[#10152B] border border-[#C4B5FD]/10 text-[#A5A9C5]">
                A. 0 cycles
              </div>
              <div className="px-2.5 py-1.5 rounded-lg bg-[#6D28D9]/25 border border-[#8B5CF6]/45 text-[#F5F3FF] flex items-center justify-between">
                <span>B. 1 cycle</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-[#C4B5FD] shrink-0" />
              </div>
            </div>
          </div>

          <div className="ef-float rounded-xl bg-[#151B35]/90 border border-[#C4B5FD]/14 p-4 shadow-lg shadow-black/25">
            <div className="flex items-center justify-between text-xs text-[#A5A9C5]">
              <span>Short Answer · Structured Rubric</span>
              <span className="font-mono tabular-nums text-[#C4B5FD]">2 Marks</span>
            </div>
            <p className="mt-2 text-sm font-medium text-[#F5F3FF] leading-snug">
              Explain why a unified L1 cache causes a structural hazard and state the remedy.
            </p>
            <p className="mt-2 text-xs text-[#A5A9C5] leading-relaxed">
              Answer key &amp; mark breakdown revealed after practice submission.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
