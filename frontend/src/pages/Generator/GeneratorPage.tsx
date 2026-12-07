import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Coins,
  Info,
  Play,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { questionService } from '../../services/questionService';
import type {
  DifficultyLevel,
  QuestionBank,
  QuestionType,
  UploadedDocumentMeta,
} from '../../types';
import { FileDropzone } from '../../components/generator/FileDropzone';
import { GenerationProgress } from '../../components/generator/GenerationProgress';
import { API_CONFIG } from '../../services/api';

const QUESTION_TYPES: { id: QuestionType; label: string; sub: string }[] = [
  { id: 'mcq', label: 'Multiple Choice (MCQ)', sub: '1 credit / question' },
  { id: 'short_answer', label: 'Short Answer (2 Marks)', sub: '2 credits / question' },
  { id: 'long_answer', label: 'Long Answer (5 Marks)', sub: '3 credits / question' },
  { id: 'mixed', label: 'Mixed Questions', sub: '1.5 credits / question' },
];

const DIFFICULTIES: { id: DifficultyLevel; label: string }[] = [
  { id: 'easy', label: 'Easy' },
  { id: 'medium', label: 'Medium' },
  { id: 'hard', label: 'Hard' },
  { id: 'mixed', label: 'Mixed' },
];

export const GeneratorPage: React.FC = () => {
  const { user, addQuestionBank, navigate } = useApp();
  const { showToast } = useToast();

  // Document upload state
  const [selectedFile, setSelectedFile] = useState<UploadedDocumentMeta | null>(null);
  const [rawFile, setRawFile] = useState<File | undefined>();
  const [uploadProgress, setUploadProgress] = useState(0);
  const [fileError, setFileError] = useState<string | null>(null);

  // Configuration state
  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [questionType, setQuestionType] = useState<QuestionType>('mcq');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('medium');
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [additionalInstructions, setAdditionalInstructions] = useState('');
  const [includeAnswers, setIncludeAnswers] = useState(true);
  const [includeExplanations, setIncludeExplanations] = useState(true);

  // Validation & generation state
  const [subjectError, setSubjectError] = useState<string | null>(null);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [genProgress, setGenProgress] = useState(0);
  const [genStep, setGenStep] = useState(0);
  const [generatedBank, setGeneratedBank] = useState<QuestionBank | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);

  const availableCredits = user?.credits ?? 0;
  const estimatedCost = questionService.estimateCost({
    questionCount,
    questionType,
    includeExplanations,
  });
  const insufficientCredits = estimatedCost > availableCredits;

  // Simulate local file staging progress whenever a new file is selected
  useEffect(() => {
    if (!selectedFile) {
      setUploadProgress(0);
      return;
    }
    if (!API_CONFIG.isDemoMode) {
      setUploadProgress(100);
      return;
    }
    setUploadProgress(20);
    const t1 = window.setTimeout(() => setUploadProgress(65), 140);
    const t2 = window.setTimeout(() => setUploadProgress(100), 320);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [selectedFile]);

  const handleSelectFile = (meta: UploadedDocumentMeta, file?: File) => {
    setFileError(null);
    setSelectedFile(meta);
    setRawFile(file);
    if (!subject.trim()) {
      // Friendly subject suggestion from filename without forcing it
      const cleaned = meta.name.replace(/\.(pdf|txt|docx)$/i, '').replace(/[_-]+/g, ' ');
      if (cleaned.toLowerCase().includes('distributed')) {
        setSubject('Distributed Systems');
      }
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerationError(null);
    setGeneratedBank(null);

    let hasError = false;
    if (!selectedFile) {
      setFileError('Please select a PDF, TXT, or DOCX study file before generating.');
      hasError = true;
    }
    if (subject.trim().length < 2) {
      setSubjectError('Enter a subject name (e.g., Computer Architecture).');
      hasError = true;
    } else {
      setSubjectError(null);
    }

    if (hasError || !selectedFile) return;

    if (insufficientCredits) {
      showToast({
        variant: 'warning',
        title: 'Insufficient credits',
        description: `This configuration requires ${estimatedCost} credits, but you have ${availableCredits}.`,
      });
      return;
    }

    setIsGenerating(true);
    setGenProgress(15);
    setGenStep(0);

    const stepTimers = API_CONFIG.isDemoMode ? [
      window.setTimeout(() => {
        setGenProgress(40);
        setGenStep(1);
      }, 450),
      window.setTimeout(() => {
        setGenProgress(72);
        setGenStep(2);
      }, 950),
      window.setTimeout(() => {
        setGenProgress(94);
        setGenStep(3);
      }, 1450),
    ] : [];
    if (!API_CONFIG.isDemoMode) { setGenProgress(0); setGenStep(0); }

    try {
      const response = await questionService.generateQuestions(
        {
          document: selectedFile,
          subject,
          topic,
          questionType,
          difficulty,
          questionCount,
          additionalInstructions,
          includeAnswers,
          includeExplanations,
        },
        rawFile,
        simulateFailure
      );

      setGenProgress(100);
      addQuestionBank(response.data);
      setGeneratedBank(response.data);
      showToast({
        variant: 'success',
        title: API_CONFIG.isDemoMode ? 'Demo Question Bank Created' : 'Question Bank Created',
        description: `${response.data.questionCount} questions saved to My Library (${response.data.creditCost} credits used).`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Question generation failed.';
      setGenerationError(msg);
      showToast({
        variant: 'error',
        title: 'Generation Failed',
        description: msg,
      });
    } finally {
      stepTimers.forEach((id) => window.clearTimeout(id));
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Honest Demo Notice */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F3FF]">
            Generate Question Bank
          </h1>
          <p className="mt-1 text-sm text-[#A5A9C5]">
            Upload study material and configure your custom examination blueprint.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#151B35] border border-[#8B5CF6]/30 text-xs text-[#C4B5FD] self-start lg:self-auto">
          <Info className="w-4 h-4 shrink-0" />
          <span>{API_CONFIG.isDemoMode ? 'Frontend Demo Interaction — No live AI or backend call is executed' : 'Live question generation through the ExamForge C backend'}</span>
        </div>
      </div>

      <form onSubmit={handleGenerate} noValidate className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Upload & Configuration */}
        <div className="lg:col-span-8 space-y-6">
          {/* Upload Card */}
          <section className="rounded-2xl bg-[#151B35] border border-[#C4B5FD]/12 p-6">
            <FileDropzone
              selectedFile={selectedFile}
              uploadProgress={uploadProgress}
              errorMessage={fileError}
              onSelectFile={handleSelectFile}
              onRemoveFile={() => {
                setSelectedFile(null);
                setRawFile(undefined);
                setFileError(null);
              }}
              onValidationError={(msg) => setFileError(msg)}
            />
          </section>

          {/* Question Configuration Card */}
          <section className="rounded-2xl bg-[#151B35] border border-[#C4B5FD]/12 p-6 space-y-6">
            <div>
              <h2 className="text-base font-semibold text-[#F5F3FF]">
                2. Question Configuration
              </h2>
              <p className="text-xs text-[#A5A9C5]">
                Define subject context, question format, difficulty mix, and answer preferences.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="gen-subject" className="block text-xs font-medium text-[#C4B5FD]">
                  Subject Name <span className="text-rose-400">*</span>
                </label>
                <input
                  id="gen-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => {
                    setSubject(e.target.value);
                    if (subjectError) setSubjectError(null);
                  }}
                  placeholder="e.g., Operating Systems"
                  className={`mt-1.5 w-full rounded-xl bg-[#10152B] border px-3.5 py-2.5 text-sm text-[#F5F3FF] placeholder-[#A5A9C5]/50 ${
                    subjectError
                      ? 'border-rose-400/60 focus:border-rose-400'
                      : 'border-[#C4B5FD]/15 focus:border-[#8B5CF6]'
                  }`}
                />
                {subjectError && <p className="mt-1 text-xs text-rose-300">{subjectError}</p>}
              </div>

              <div>
                <label htmlFor="gen-topic" className="block text-xs font-medium text-[#C4B5FD]">
                  Topic or Chapter
                </label>
                <input
                  id="gen-topic"
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g., Virtual Memory & Page Replacement"
                  className="mt-1.5 w-full rounded-xl bg-[#10152B] border border-[#C4B5FD]/15 focus:border-[#8B5CF6] px-3.5 py-2.5 text-sm text-[#F5F3FF] placeholder-[#A5A9C5]/50"
                />
              </div>
            </div>

            {/* Question Type Segmented Grid */}
            <div>
              <span className="block text-xs font-medium text-[#C4B5FD] mb-2">
                Question Type
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {QUESTION_TYPES.map((type) => {
                  const active = questionType === type.id;
                  return (
                    <button
                      key={type.id}
                      type="button"
                      onClick={() => setQuestionType(type.id)}
                      className={`text-left px-4 py-3 rounded-xl border transition-all ${
                        active
                          ? 'bg-[#6D28D9]/22 border-[#8B5CF6] text-[#F5F3FF]'
                          : 'bg-[#10152B] border-[#C4B5FD]/12 text-[#A5A9C5] hover:border-[#C4B5FD]/30 hover:text-[#F5F3FF]'
                      }`}
                    >
                      <p className="text-xs font-semibold">{type.label}</p>
                      <p className="mt-0.5 text-[11px] opacity-80 tabular-nums">{type.sub}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Difficulty & Count */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <span className="block text-xs font-medium text-[#C4B5FD] mb-2">
                  Difficulty Level
                </span>
                <div className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-[#10152B] border border-[#C4B5FD]/12">
                  {DIFFICULTIES.map((lvl) => (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => setDifficulty(lvl.id)}
                      className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                        difficulty === lvl.id
                          ? 'bg-[#6D28D9] text-white'
                          : 'text-[#A5A9C5] hover:text-[#F5F3FF]'
                      }`}
                    >
                      {lvl.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label htmlFor="gen-count" className="text-xs font-medium text-[#C4B5FD]">
                    Number of Questions
                  </label>
                  <span className="font-mono text-xs font-semibold text-[#F5F3FF] tabular-nums">
                    {questionCount} questions
                  </span>
                </div>
                <div className="flex items-center gap-3 pt-1">
                  <input
                    id="gen-count"
                    type="range"
                    min={5}
                    max={30}
                    step={1}
                    value={questionCount}
                    onChange={(e) => setQuestionCount(Number(e.target.value))}
                    className="flex-1 accent-[#8B5CF6] cursor-pointer"
                  />
                  <input
                    type="number"
                    min={5}
                    max={30}
                    value={questionCount}
                    aria-label="Exact question count"
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val)) {
                        setQuestionCount(Math.min(30, Math.max(5, val)));
                      }
                    }}
                    className="w-16 rounded-lg bg-[#10152B] border border-[#C4B5FD]/15 px-2.5 py-1.5 text-center font-mono text-xs text-[#F5F3FF] tabular-nums"
                  />
                </div>
              </div>
            </div>

            {/* Additional Instructions */}
            <div>
              <label
                htmlFor="gen-instructions"
                className="block text-xs font-medium text-[#C4B5FD]"
              >
                Additional Instructions (Optional)
              </label>
              <textarea
                id="gen-instructions"
                rows={3}
                value={additionalInstructions}
                onChange={(e) => setAdditionalInstructions(e.target.value)}
                placeholder="e.g., Focus on numerical scheduling problems, avoid trivial recall definitions, include edge cases..."
                className="mt-1.5 w-full rounded-xl bg-[#10152B] border border-[#C4B5FD]/15 focus:border-[#8B5CF6] px-3.5 py-2.5 text-sm text-[#F5F3FF] placeholder-[#A5A9C5]/50 resize-y"
              />
            </div>

            {/* Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#10152B] border border-[#C4B5FD]/12 cursor-pointer">
                <div>
                  <p className="text-xs font-semibold text-[#F5F3FF]">Include Answers</p>
                  <p className="text-[11px] text-[#A5A9C5]">Attach answer keys for review</p>
                </div>
                <input
                  type="checkbox"
                  checked={includeAnswers}
                  onChange={(e) => setIncludeAnswers(e.target.checked)}
                  className="w-4 h-4 accent-[#6D28D9]"
                />
              </label>

              <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#10152B] border border-[#C4B5FD]/12 cursor-pointer">
                <div>
                  <p className="text-xs font-semibold text-[#F5F3FF]">Include Explanations</p>
                  <p className="text-[11px] text-[#A5A9C5]">Add rationale (+20% credits)</p>
                </div>
                <input
                  type="checkbox"
                  checked={includeExplanations}
                  onChange={(e) => setIncludeExplanations(e.target.checked)}
                  className="w-4 h-4 accent-[#6D28D9]"
                />
              </label>
            </div>
          </section>
        </div>

        {/* Right Column: Credit Summary & Generation Area */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
          <div className="rounded-2xl bg-[#151B35] border border-[#C4B5FD]/14 p-6 space-y-5">
            <h2 className="text-base font-semibold text-[#F5F3FF]">3. Generation Summary</h2>

            <div className="space-y-3 text-sm border-y border-[#C4B5FD]/10 py-4">
              <div className="flex items-center justify-between">
                <span className="text-[#A5A9C5]">Question Volume</span>
                <span className="font-mono tabular-nums text-[#F5F3FF]">
                  {questionCount} items
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#A5A9C5]">Explanations</span>
                <span className="text-[#F5F3FF]">
                  {includeExplanations ? 'Included' : 'Omitted'}
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[#C4B5FD]/10">
                <span className="font-medium text-[#C4B5FD]">Estimated Credit Cost</span>
                <span className="font-mono text-lg font-bold tabular-nums text-[#F5F3FF]">
                  {estimatedCost} credits
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#A5A9C5]">
                  <Coins className="w-3.5 h-3.5 text-[#C4B5FD]" />
                  <span>Available Balance</span>
                </span>
                <span
                  className={`font-mono font-semibold tabular-nums ${
                    insufficientCredits ? 'text-rose-300' : 'text-emerald-300'
                  }`}
                >
                  {availableCredits} credits
                </span>
              </div>
            </div>

            {insufficientCredits && (
              <div className="flex items-start gap-2.5 rounded-xl bg-amber-500/10 border border-amber-400/25 p-3 text-xs text-amber-200">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                <span>
                  Credit cost exceeds your available balance. Reduce question count or reset demo
                  credits in Settings.
                </span>
              </div>
            )}

            {/* Demo failure simulation toggle for QA testing */}
            {API_CONFIG.isDemoMode && <label className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-[#10152B] border border-[#C4B5FD]/10 text-xs text-[#A5A9C5] cursor-pointer">
              <span>Simulate API error notification (Demo QA)</span>
              <input
                type="checkbox"
                checked={simulateFailure}
                onChange={(e) => setSimulateFailure(e.target.checked)}
                className="w-4 h-4 accent-[#6D28D9]"
              />
            </label>}

            <button
              type="submit"
              disabled={isGenerating || insufficientCredits}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#6D28D9] to-[#2546D3] hover:brightness-110 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isGenerating ? 'Generating...' : 'Generate Questions'}</span>
            </button>

            <p className="text-[11px] text-[#A5A9C5] leading-relaxed">
              {API_CONFIG.isDemoMode ? 'Demo mode uses sample generation data.' : 'Your selected document is uploaded to the backend and processed for question generation.'}
            </p>
          </div>
        </aside>
      </form>

      {/* Active Generation Progress */}
      {isGenerating && API_CONFIG.isDemoMode && (
        <GenerationProgress progressPercent={genProgress} currentStepIndex={genStep} />
      )}

      {/* Failure Banner */}
      {generationError && !isGenerating && (
        <div
          role="alert"
          className="rounded-2xl bg-rose-500/10 border border-rose-400/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-rose-200">
                Generation Did Not Complete
              </h3>
              <p className="mt-1 text-xs text-rose-300/90">{generationError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setSimulateFailure(false);
              setGenerationError(null);
            }}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-rose-100 bg-rose-500/20 border border-rose-400/30 hover:bg-rose-500/30 whitespace-nowrap shrink-0"
          >
            Reset Error State
          </button>
        </div>
      )}

      {/* Success Banner */}
      {generatedBank && !isGenerating && (
        <div className="rounded-2xl bg-emerald-500/[0.08] border border-emerald-400/30 p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start gap-3.5">
            <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-emerald-300">
                {API_CONFIG.isDemoMode ? 'Demo Generation Complete' : 'Generation Complete'}
              </p>
              <h3 className="mt-1 text-lg font-bold text-[#F5F3FF]">
                {generatedBank.subject}: {generatedBank.title}
              </h3>
              <p className="mt-1 text-xs text-[#A5A9C5] tabular-nums">
                {generatedBank.questionCount} questions · {generatedBank.sourceFileName} ·{' '}
                {generatedBank.creditCost} credits deducted
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/library')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-[#F5F3FF] bg-[#151B35] border border-[#C4B5FD]/18 hover:border-[#8B5CF6]/45 transition-colors"
            >
              <BookOpen className="w-4 h-4 text-[#C4B5FD]" />
              <span>View in Library</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/practice', { bankId: generatedBank.id })}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#6D28D9] to-[#2546D3] hover:brightness-110 transition-all"
            >
              <Play className="w-4 h-4" />
              <span>Start Practice</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
