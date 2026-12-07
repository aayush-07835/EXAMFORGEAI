import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  FileUp,
  Layers,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Logo } from '../../components/common/Logo';
import { LandingNavbar } from '../../components/navigation/LandingNavbar';
import { HeroTransformationVisual } from '../../components/landing/HeroTransformationVisual';

type PreviewFormat = 'mcq' | 'short_answer' | 'long_answer' | 'mixed';

const FORMAT_DETAILS: Record<
  PreviewFormat,
  {
    title: string;
    marksLabel: string;
    description: string;
    sampleQuestion: string;
    sampleMeta: string;
    sampleDetail: string;
  }
> = {
  mcq: {
    title: 'Multiple Choice Questions (MCQ)',
    marksLabel: '1 Mark per item',
    description:
      'Four plausible distractors engineered around common misconceptions, single unambiguous answer key, and concise post-submission rationale.',
    sampleQuestion:
      'Which solvent best accelerates an SN2 reaction involving an anionic nucleophile such as I-?',
    sampleMeta: 'Organic Chemistry · Medium · 1 Mark',
    sampleDetail:
      'Options: A) Water  B) Methanol  C) Acetone  D) Formic acid — graded automatically upon submission.',
  },
  short_answer: {
    title: 'Short Answer (2 Marks)',
    marksLabel: '2 Marks per item',
    description:
      'Precision-focused prompts testing core definitions, formulas, and cause-and-effect reasoning with two-point marking criteria.',
    sampleQuestion:
      'Explain why fiscal expansion can lead to partial crowding out of private investment in an IS-LM framework.',
    sampleMeta: 'Macroeconomics · Medium · 2 Marks',
    sampleDetail:
      'Model answer highlights rightward IS shift, higher transactions money demand, rising interest rate, and investment dampening.',
  },
  long_answer: {
    title: 'Long Answer (5 Marks)',
    marksLabel: '5 Marks per item',
    description:
      'Multi-part analytical and comparative questions designed to mirror university midterms, finals, and written qualifying exams.',
    sampleQuestion:
      'Compare static branch prediction, 1-bit dynamic prediction, and 2-bit saturating counters across a 100-iteration nested loop.',
    sampleMeta: 'Computer Architecture · Hard · 5 Marks',
    sampleDetail:
      'Includes step-by-step rubric allocation across accuracy, edge-case transitions, and loop re-entry behavior.',
  },
  mixed: {
    title: 'Mixed Examination Blueprint',
    marksLabel: 'Balanced 1 / 2 / 5 Marks',
    description:
      'Combines rapid recall MCQs with structured short and long-form prompts in a single timed practice session.',
    sampleQuestion:
      'Section A: 5 MCQs (1 mark each) · Section B: 2 Short Answers (2 marks each) · Section C: 1 Long Essay (5 marks).',
    sampleMeta: 'Comprehensive Exam · Mixed Difficulty · 14 Marks Total',
    sampleDetail:
      'Mirrors real university paper weightings so you practice pacing across objective and written sections.',
  },
};

export const LandingPage: React.FC = () => {
  const { isAuthenticated, navigate } = useApp();
  const [selectedFormat, setSelectedFormat] = useState<PreviewFormat>('mcq');

  const scrollToFeatures = () => {
    const el = document.getElementById('features');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const activeFormat = FORMAT_DETAILS[selectedFormat];

  return (
    <div className="min-h-screen bg-[#090B1A] text-[#F5F3FF] overflow-x-hidden">
      <LandingNavbar />

      {/* HERO SECTION */}
      <section className="relative overflow-hidden pt-14 pb-20 lg:pt-20 lg:pb-28">
        {/* Slowly moving gradient orbs + subtle drifting grid */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="ef-orb-1 absolute -top-28 -left-24 w-[460px] h-[460px] rounded-full bg-[#6D28D9]/22 blur-[110px]" />
          <div className="ef-orb-2 absolute top-16 -right-28 w-[440px] h-[440px] rounded-full bg-[#2546D3]/20 blur-[110px]" />
          <div className="ef-orb-3 absolute bottom-0 left-1/3 w-[360px] h-[360px] rounded-full bg-[#4C1D95]/22 blur-[110px]" />
          <div
            className="ef-grid-pan absolute -inset-12 opacity-[0.14]"
            style={{
              backgroundImage:
                'radial-gradient(rgba(196, 181, 253, 0.35) 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
          />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-12 lg:gap-10">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <p className="text-xs font-medium tracking-wider uppercase text-[#C4B5FD]">
                Academic Exam Preparation Platform
              </p>

              <h1 className="mt-4 font-display text-[clamp(2.25rem,4.1vw,3.65rem)] font-bold leading-[1.08] tracking-tight text-[#F5F3FF] [text-wrap:balance]">
                Your Study Material. Your Questions. Your Success.
              </h1>

              <p className="mt-5 max-w-xl text-base sm:text-lg text-[#A5A9C5] leading-relaxed">
                Transform your study notes into personalized examination question banks. Practice
                smarter, understand better, and prepare with confidence.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <div className="relative inline-flex">
                  <span
                    className="ef-cta-aura pointer-events-none absolute -inset-1 rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#2546D3] blur-md"
                    aria-hidden="true"
                  />
                  <button
                    type="button"
                    onClick={() => navigate(isAuthenticated ? '/generate' : '/register')}
                    className="relative inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#6D28D9] to-[#2546D3] hover:brightness-110 transition-all whitespace-nowrap shrink-0"
                  >
                    <span>Get Started</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={scrollToFeatures}
                  className="inline-flex items-center justify-center px-6 py-3.5 rounded-xl text-sm font-semibold text-[#F5F3FF] bg-[#10152B] border border-[#C4B5FD]/18 hover:border-[#C4B5FD]/40 hover:bg-[#151B35] transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Features
                </button>
              </div>

              <div className="mt-9 pt-6 border-t border-[#C4B5FD]/10 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#A5A9C5]">
                <span>Supports PDF, DOCX &amp; TXT up to 100 MB</span>
                <span aria-hidden="true">·</span>
                <span>Deferred answer reveal during practice</span>
                <span aria-hidden="true">·</span>
                <span>Organized by subject &amp; topic</span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <HeroTransformationVisual />
            </motion.div>
          </div>
        </div>
      </section>

      {/* FEATURES BENTO SECTION */}
      <section id="features" className="py-20 border-t border-[#C4B5FD]/10 bg-[#10152B]/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F3FF] [text-wrap:balance]">
              Built for focused exam preparation, not passive reading
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#A5A9C5] leading-relaxed">
              Every stage from document upload to post-test review is engineered to mirror real
              examination conditions and reinforce active recall.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Wide Bento Card 1 */}
            <div className="md:col-span-2 rounded-2xl bg-[#151B35] border border-[#C4B5FD]/12 p-6 sm:p-7 hover:border-[#8B5CF6]/35 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-[#6D28D9]/20 border border-[#8B5CF6]/30 flex items-center justify-center text-[#C4B5FD]">
                <FileUp className="w-5 h-5" />
              </div>
              <h3 className="mt-5 text-lg font-semibold text-[#F5F3FF]">
                Multi-format Study Material Ingestion
              </h3>
              <p className="mt-2 text-sm text-[#A5A9C5] leading-relaxed max-w-2xl">
                Upload lecture slide exports, textbook chapters, or clean markdown/text summaries
                in PDF, DOCX, or TXT format up to 100 MB. Specify exact chapters, topics, and
                custom instructions so every generated question stays anchored to your syllabus.
              </p>
              <div className="mt-6 pt-5 border-t border-[#C4B5FD]/10 flex flex-wrap gap-6 text-xs text-[#A5A9C5] tabular-nums">
                <span>Max file size: 100 MB</span>
                <span>Formats: PDF · DOCX · TXT</span>
                <span>Custom difficulty &amp; mark weighting</span>
              </div>
            </div>

            {/* Bento Card 2 */}
            <div className="rounded-2xl bg-[#151B35] border border-[#C4B5FD]/12 p-6 sm:p-7 hover:border-[#8B5CF6]/35 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-[#2546D3]/20 border border-[#2546D3]/35 flex items-center justify-center text-[#C4B5FD]">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="mt-5 text-lg font-semibold text-[#F5F3FF]">
                Zero-Spoiler Practice Mode
              </h3>
              <p className="mt-2 text-sm text-[#A5A9C5] leading-relaxed">
                Answers and explanations remain strictly hidden until you confirm and submit your
                entire attempt—eliminating accidental hints while you test yourself.
              </p>
            </div>

            {/* Bento Card 3 */}
            <div className="rounded-2xl bg-[#151B35] border border-[#C4B5FD]/12 p-6 sm:p-7 hover:border-[#8B5CF6]/35 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-[#6D28D9]/20 border border-[#8B5CF6]/30 flex items-center justify-center text-[#C4B5FD]">
                <SlidersHorizontal className="w-5 h-5" />
              </div>
              <h3 className="mt-5 text-lg font-semibold text-[#F5F3FF]">
                Granular Blueprint Controls
              </h3>
              <p className="mt-2 text-sm text-[#A5A9C5] leading-relaxed">
                Choose MCQ, 2-mark Short Answer, 5-mark Long Answer, or Mixed sets. Dial difficulty
                from Easy to Hard and toggle detailed explanations on demand.
              </p>
            </div>

            {/* Wide Bento Card 4 */}
            <div className="md:col-span-2 rounded-2xl bg-[#151B35] border border-[#C4B5FD]/12 p-6 sm:p-7 hover:border-[#8B5CF6]/35 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-[#2546D3]/20 border border-[#2546D3]/35 flex items-center justify-center text-[#C4B5FD]">
                <BookOpen className="w-5 h-5" />
              </div>
              <h3 className="mt-5 text-lg font-semibold text-[#F5F3FF]">
                Searchable Academic Question Library
              </h3>
              <p className="mt-2 text-sm text-[#A5A9C5] leading-relaxed max-w-2xl">
                Every generated bank is saved cleanly by subject, topic, question format, and date.
                Filter across semesters, inspect individual questions before a mock test, or launch
                a fresh practice run in one click.
              </p>
              <div className="mt-6 pt-5 border-t border-[#C4B5FD]/10 flex flex-wrap gap-6 text-xs text-[#A5A9C5]">
                <span>Instant subject &amp; type filtering</span>
                <span>Best score history per bank</span>
                <span>Transparent credit metering</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS — 3 STEPS */}
      <section id="how-it-works" className="py-20 border-t border-[#C4B5FD]/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F3FF]">
              From lecture notes to exam readiness in three steps
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#A5A9C5]">
              A disciplined workflow built for daily revision blocks and final-week mock exams.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-2xl bg-[#151B35]/70 border border-[#C4B5FD]/12 p-6">
              <p className="font-mono text-xs font-semibold text-[#C4B5FD]">01. Upload</p>
              <h3 className="mt-3 text-lg font-semibold text-[#F5F3FF]">
                Add Your Study Material
              </h3>
              <p className="mt-2 text-sm text-[#A5A9C5] leading-relaxed">
                Drop in your PDF, DOCX, or TXT course notes. ExamForge validates format and file
                bounds immediately before processing.
              </p>
            </div>

            <div className="rounded-2xl bg-[#151B35]/70 border border-[#C4B5FD]/12 p-6">
              <p className="font-mono text-xs font-semibold text-[#C4B5FD]">02. Configure</p>
              <h3 className="mt-3 text-lg font-semibold text-[#F5F3FF]">
                Set Format &amp; Difficulty
              </h3>
              <p className="mt-2 text-sm text-[#A5A9C5] leading-relaxed">
                Pick the subject, chapter focus, question distribution, difficulty level, and
                question count with live credit cost estimation.
              </p>
            </div>

            <div className="rounded-2xl bg-[#151B35]/70 border border-[#C4B5FD]/12 p-6">
              <p className="font-mono text-xs font-semibold text-[#C4B5FD]">03. Practice</p>
              <h3 className="mt-3 text-lg font-semibold text-[#F5F3FF]">
                Test &amp; Review Feedback
              </h3>
              <p className="mt-2 text-sm text-[#A5A9C5] leading-relaxed">
                Complete the timed practice set without answer spoilers, submit for grading, and
                review detailed rationales for every item.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SUPPORTED QUESTION FORMATS */}
      <section id="formats" className="py-20 border-t border-[#C4B5FD]/10 bg-[#10152B]/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F3FF]">
                Supported examination formats
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#A5A9C5]">
                Inspect how ExamForge structures different mark schemes to match your course
                assessments.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Question format preview"
              className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-[#090B1A] border border-[#C4B5FD]/12"
            >
              {(
                [
                  { id: 'mcq', label: 'MCQ' },
                  { id: 'short_answer', label: 'Short (2 Marks)' },
                  { id: 'long_answer', label: 'Long (5 Marks)' },
                  { id: 'mixed', label: 'Mixed Set' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selectedFormat === tab.id}
                  onClick={() => setSelectedFormat(tab.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    selectedFormat === tab.id
                      ? 'bg-gradient-to-r from-[#6D28D9] to-[#2546D3] text-white'
                      : 'text-[#A5A9C5] hover:text-[#F5F3FF]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-5 rounded-2xl bg-[#151B35] border border-[#C4B5FD]/12 p-6 sm:p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs text-[#C4B5FD] font-mono">
                  <span>{activeFormat.marksLabel}</span>
                </div>
                <h3 className="mt-3 text-xl font-bold text-[#F5F3FF]">{activeFormat.title}</h3>
                <p className="mt-3 text-sm text-[#A5A9C5] leading-relaxed">
                  {activeFormat.description}
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-[#C4B5FD]/10">
                <button
                  type="button"
                  onClick={() => navigate(isAuthenticated ? '/generate' : '/register')}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#C4B5FD] hover:text-[#F5F3FF] transition-colors"
                >
                  <span>Configure this format in Studio</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-2xl bg-[#151B35] border border-[#C4B5FD]/12 p-6 sm:p-7 flex flex-col justify-between">
              <div>
                <p className="text-xs text-[#A5A9C5]">{activeFormat.sampleMeta}</p>
                <p className="mt-3 text-base sm:text-lg font-medium text-[#F5F3FF] leading-relaxed">
                  {activeFormat.sampleQuestion}
                </p>
              </div>
              <div className="mt-6 rounded-xl bg-[#10152B] border border-[#C4B5FD]/10 p-4">
                <p className="text-xs font-semibold text-[#C4B5FD]">Post-Submission Structure</p>
                <p className="mt-1.5 text-xs sm:text-sm text-[#A5A9C5] leading-relaxed">
                  {activeFormat.sampleDetail}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BENEFITS SECTION */}
      <section id="benefits" className="py-20 border-t border-[#C4B5FD]/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F3FF] [text-wrap:balance]">
                Designed around how students actually retain complex material
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#A5A9C5] leading-relaxed">
                Passive re-reading creates an illusion of mastery. Testing yourself against custom
                questions exposes blind spots before exam day.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="rounded-xl bg-[#151B35]/75 border border-[#C4B5FD]/12 p-5">
                <ClipboardCheck className="w-5 h-5 text-[#C4B5FD]" />
                <h3 className="mt-3 text-base font-semibold text-[#F5F3FF]">
                  Active Recall First
                </h3>
                <p className="mt-1.5 text-sm text-[#A5A9C5] leading-relaxed">
                  Strict answer hiding during practice forces genuine retrieval before checking
                  marking rubrics.
                </p>
              </div>

              <div className="rounded-xl bg-[#151B35]/75 border border-[#C4B5FD]/12 p-5">
                <Layers className="w-5 h-5 text-[#C4B5FD]" />
                <h3 className="mt-3 text-base font-semibold text-[#F5F3FF]">
                  Topic-Level Precision
                </h3>
                <p className="mt-1.5 text-sm text-[#A5A9C5] leading-relaxed">
                  Isolate specific chapters or weak topics into focused 5–30 question drills in
                  seconds.
                </p>
              </div>

              <div className="rounded-xl bg-[#151B35]/75 border border-[#C4B5FD]/12 p-5">
                <CheckCircle2 className="w-5 h-5 text-[#C4B5FD]" />
                <h3 className="mt-3 text-base font-semibold text-[#F5F3FF]">
                  Transparent Mark Schemes
                </h3>
                <p className="mt-1.5 text-sm text-[#A5A9C5] leading-relaxed">
                  2-mark and 5-mark prompts include structured point breakdowns so you know what
                  graders look for.
                </p>
              </div>

              <div className="rounded-xl bg-[#151B35]/75 border border-[#C4B5FD]/12 p-5">
                <BookOpen className="w-5 h-5 text-[#C4B5FD]" />
                <h3 className="mt-3 text-base font-semibold text-[#F5F3FF]">
                  Reusable Revision Library
                </h3>
                <p className="mt-1.5 text-sm text-[#A5A9C5] leading-relaxed">
                  Re-attempt saved banks across the semester and track score improvements over time.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="py-20 border-t border-[#C4B5FD]/10 bg-[#10152B]/55">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 text-center">
          <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#F5F3FF] [text-wrap:balance]">
            Turn your existing notes into your sharpest exam advantage
          </h2>
          <p className="mt-4 text-sm sm:text-base text-[#A5A9C5] max-w-2xl mx-auto">
            Create an account or launch the interactive workspace preview to explore question
            generation, library management, and full practice mode.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => navigate(isAuthenticated ? '/generate' : '/register')}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#6D28D9] to-[#2546D3] hover:brightness-110 transition-all whitespace-nowrap shrink-0"
            >
              <span>{isAuthenticated ? 'Open Question Studio' : 'Create Free Account'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate(isAuthenticated ? '/dashboard' : '/login')}
              className="inline-flex items-center justify-center px-6 py-3.5 rounded-xl text-sm font-semibold text-[#F5F3FF] bg-[#151B35] border border-[#C4B5FD]/16 hover:border-[#C4B5FD]/35 transition-colors whitespace-nowrap shrink-0"
            >
              {isAuthenticated ? 'Go to Dashboard' : 'Sign In to Demo'}
            </button>
          </div>
        </div>
      </section>

      {/* PROFESSIONAL FOOTER */}
      <footer className="border-t border-[#C4B5FD]/10 bg-[#090B1A] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div>
            <Logo size="sm" />
            <p className="mt-3 text-xs text-[#A5A9C5] max-w-sm leading-relaxed">
              Academic examination preparation workspace. Frontend prototype architected for C REST
              backend integration.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#A5A9C5]">
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="hover:text-[#F5F3FF] transition-colors"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => navigate('/register')}
              className="hover:text-[#F5F3FF] transition-colors"
            >
              Register
            </button>
            <button
              type="button"
              onClick={() => navigate(isAuthenticated ? '/dashboard' : '/login')}
              className="hover:text-[#F5F3FF] transition-colors"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => navigate(isAuthenticated ? '/library' : '/login')}
              className="hover:text-[#F5F3FF] transition-colors"
            >
              Question Library
            </button>
          </div>

          <p className="text-xs text-[#A5A9C5]/80 tabular-nums">
            © {new Date().getFullYear()} ExamForge AI. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};
