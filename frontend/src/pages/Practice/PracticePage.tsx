import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Clock } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { practiceService } from '../../services/practiceService';
import type { PracticeAnswer, PracticeResult } from '../../types';
import { EmptyState } from '../../components/common/EmptyState';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { PracticeQuestionView } from '../../components/practice/PracticeQuestionView';
import { PracticeResultsView } from '../../components/practice/PracticeResultsView';

export const PracticePage: React.FC = () => {
  const {
    questionBanks,
    activePracticeBankId,
    setActivePracticeBankId,
    recordPracticeCompletion,
    navigate,
  } = useApp();
  const { showToast } = useToast();

  const selectedBank = useMemo(() => {
    if (questionBanks.length === 0) return null;
    return (
      questionBanks.find((b) => b.id === activePracticeBankId) ?? questionBanks[0]
    );
  }, [questionBanks, activePracticeBankId]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, PracticeAnswer>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<PracticeResult | null>(null);
  const [sessionQuestions, setSessionQuestions] = useState<import('../../types').Question[]>([]);
  const [practiceSessionId, setPracticeSessionId] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);

  // Reset attempt state whenever bank changes
  useEffect(() => {
    setCurrentIndex(0);
    setAnswers({});
    setElapsedSeconds(0);
    setResult(null);
    setConfirmOpen(false);
    setSessionQuestions([]);
    setPracticeSessionId(null);
    if (selectedBank) {
      setIsStarting(true);
      practiceService.startAttempt(selectedBank).then((response) => {
        setSessionQuestions(response.data.questions);
        setPracticeSessionId(response.data.sessionId);
      }).catch((error) => {
        showToast({ variant: 'error', title: 'Practice could not start', description: error instanceof Error ? error.message : 'Please retry.' });
      }).finally(() => setIsStarting(false));
    }
  }, [selectedBank?.id]);

  // Live practice timer while session is active
  useEffect(() => {
    if (!selectedBank || result || !sessionQuestions.length) return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [selectedBank, result, sessionQuestions.length]);

  const activeQuestions = sessionQuestions;

  if (!selectedBank) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F3FF]">
            Practice Session
          </h1>
          <p className="mt-1 text-sm text-[#A5A9C5]">
            Test yourself under realistic examination conditions.
          </p>
        </div>

        <EmptyState
          icon={BookOpen}
          title="No question banks available to practice"
          description="Generate a question bank from your study notes first, then return here to take a timed practice session."
          primaryAction={{
            label: 'Generate Question Bank',
            onClick: () => navigate('/generate'),
          }}
          secondaryAction={{
            label: 'Return to Dashboard',
            onClick: () => navigate('/dashboard'),
          }}
        />
      </div>
    );
  }

  const answeredCount = activeQuestions.filter((q) => {
    const a = answers[q.id];
    if (!a) return false;
    return q.format === 'mcq'
      ? Boolean(a.selectedOptionId)
      : Boolean(a.writtenResponse && a.writtenResponse.trim().length > 0);
  }).length;

  const unansweredCount = activeQuestions.length - answeredCount;

  const handleSelectMcq = (questionId: string, optionId: string) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: { questionId, selectedOptionId: optionId },
    }));
  };

  const handleWrittenChange = (questionId: string, text: string) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: { questionId, writtenResponse: text },
    }));
  };

  const handleConfirmSubmit = async () => {
    setIsSubmitting(true);
    try {
      const response = await practiceService.submitAttempt(selectedBank, {
        sessionId: practiceSessionId ?? undefined,
        bankId: selectedBank.id,
        answers: Object.values(answers),
        durationSeconds: elapsedSeconds,
      });
      setResult(response.data);
      recordPracticeCompletion(response.data);
      setConfirmOpen(false);
      showToast({
        variant: 'success',
        title: 'Practice Submitted',
        description: `Scored ${response.data.scorePercent}% (${response.data.earnedMarks}/${response.data.totalMarks} marks).`,
      });
    } catch (error) {
      showToast({ variant: 'error', title: 'Practice submission failed', description: error instanceof Error ? error.message : 'Your answers were not submitted. Please retry.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRetry = () => {
    setCurrentIndex(0);
    setAnswers({});
    setElapsedSeconds(0);
    setResult(null);
  };

  const mins = Math.floor(elapsedSeconds / 60);
  const secs = elapsedSeconds % 60;

  return (
    <div className="space-y-6">
      {/* Top Bar: Bank Switcher & Timer */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#C4B5FD]">
            {selectedBank.subject} · {selectedBank.topic}
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F3FF]">
            {selectedBank.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!result && (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#151B35] border border-[#C4B5FD]/14 text-xs font-mono text-[#F5F3FF] tabular-nums">
              <Clock className="w-3.5 h-3.5 text-[#C4B5FD]" />
              <span>
                {mins.toString().padStart(2, '0')}:{secs.toString().padStart(2, '0')}
              </span>
            </div>
          )}

          <select
            value={selectedBank.id}
            onChange={(e) => setActivePracticeBankId(e.target.value)}
            aria-label="Switch question bank"
            className="rounded-xl bg-[#151B35] border border-[#C4B5FD]/18 focus:border-[#8B5CF6] px-3.5 py-2 text-xs font-medium text-[#F5F3FF] max-w-xs"
          >
            {questionBanks.map((b) => (
              <option key={b.id} value={b.id}>
                {b.subject}: {b.title} ({b.questionCount}Q)
              </option>
            ))}
          </select>
        </div>
      </div>

      {!result ? (
        isStarting ? <div className="rounded-2xl bg-[#151B35] border border-[#C4B5FD]/12 p-8 text-center text-sm text-[#A5A9C5]">Starting secure practice session…</div> :
        <PracticeQuestionView
          questions={activeQuestions}
          currentIndex={currentIndex}
          answers={answers}
          onSelectIndex={setCurrentIndex}
          onSelectMcqOption={handleSelectMcq}
          onChangeWrittenResponse={handleWrittenChange}
          onRequestSubmit={() => setConfirmOpen(true)}
        />
      ) : (
        <PracticeResultsView
          bank={{ ...selectedBank, questions: activeQuestions }}
          result={result}
          onRetry={handleRetry}
          onBackToLibrary={() => navigate('/library')}
          onBackToDashboard={() => navigate('/dashboard')}
        />
      )}

      {/* Submission Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmOpen}
        title="Submit Practice Answers?"
        description={
          unansweredCount > 0
          ? `You have answered ${answeredCount} of ${activeQuestions.length} questions (${unansweredCount} unanswered). Once submitted, your score will be calculated and permitted answers and explanations will be revealed.`
            : `You have answered all ${activeQuestions.length} questions. Submit your attempt to view your score, correct answers, and explanations.`
        }
        confirmLabel="Submit & View Results"
        cancelLabel="Keep Reviewing"
        isLoading={isSubmitting}
        onConfirm={handleConfirmSubmit}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
};
