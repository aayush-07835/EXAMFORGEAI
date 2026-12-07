import type {
  ApiResponse,
  PracticeAnswer,
  PracticeQuestionFeedback,
  PracticeResult,
  PracticeSession,
  QuestionBank,
} from '../types';
import { API_CONFIG, apiClient, wrapDemoResponse } from './api';

export interface SubmitPracticePayload {
  sessionId?: string;
  bankId?: string;
  answers: PracticeAnswer[];
  durationSeconds: number;
}

export const practiceService = {
  async startAttempt(bank: QuestionBank): Promise<ApiResponse<PracticeSession>> {
    if (!API_CONFIG.isDemoMode) {
      return apiClient.post<PracticeSession>('/practice/start', { bankId: bank.id });
    }
    const questions = bank.questions ?? [];
    return wrapDemoResponse({ sessionId: `demo_${Date.now()}`, bankId: bank.id, bankTitle: bank.title, questions });
  },
  async submitAttempt(
    bank: QuestionBank,
    payload: SubmitPracticePayload
  ): Promise<ApiResponse<PracticeResult>> {
    if (!API_CONFIG.isDemoMode) {
      const response = await apiClient.post<PracticeResult>('/practice/submit', {
        sessionId: payload.sessionId,
        answers: payload.answers,
        durationSeconds: payload.durationSeconds,
      });
      return { ...response, data: { ...response.data, feedback: response.data.feedback.map((f) => ({ ...f, isCorrect: f.isCorrect ?? null })) } };
    }

    await new Promise((resolve) => window.setTimeout(resolve, 450));

    const questions = bank.questions ?? [];
    const answerMap = new Map<string, PracticeAnswer>();
    for (const ans of payload.answers) {
      answerMap.set(ans.questionId, ans);
    }

    let earnedMarks = 0;
    let totalMarks = 0;
    let answeredCount = 0;
    let correctMcqCount = 0;
    let totalMcqCount = 0;

    const feedback: PracticeQuestionFeedback[] = questions.map((q) => {
      totalMarks += q.marks;
      const ans = answerMap.get(q.id);

      if (q.format === 'mcq') {
        totalMcqCount += 1;
        const hasSelected = Boolean(ans?.selectedOptionId);
        if (hasSelected) answeredCount += 1;
        const isCorrect = hasSelected && ans?.selectedOptionId === q.correctOptionId;
        if (isCorrect) {
          earnedMarks += q.marks;
          correctMcqCount += 1;
        }
        return {
          questionId: q.id,
          format: q.format,
          marks: q.marks,
          earnedMarks: isCorrect ? q.marks : 0,
          isCorrect,
          selectedOptionId: ans?.selectedOptionId,
          correctOptionId: q.correctOptionId,
          modelAnswer: q.modelAnswer,
          explanation: q.explanation,
        };
      }

      // Subjective answers are kept for manual review, never graded by length.
      const written = ans?.writtenResponse?.trim() ?? '';
      if (written.length > 0) {
        answeredCount += 1;
      }
      const demoCredit = 0;

      return {
        questionId: q.id,
        format: q.format,
        marks: q.marks,
        earnedMarks: demoCredit,
        isCorrect: null,
        writtenResponse: written,
        modelAnswer: q.modelAnswer,
        explanation: q.explanation,
        requiresManualReview: true,
      };
    });

    const scorePercent = totalMarks > 0 ? Math.round((earnedMarks / totalMarks) * 100) : 0;

    const result: PracticeResult = {
      bankId: bank.id,
      bankTitle: bank.title,
      submittedAt: new Date().toISOString(),
      durationSeconds: payload.durationSeconds,
      totalQuestions: questions.length,
      answeredCount,
      earnedMarks,
      totalMarks,
      scorePercent,
      correctMcqCount,
      totalMcqCount,
      feedback,
    };

    return wrapDemoResponse(result, 'Practice attempt graded');
  },
};
