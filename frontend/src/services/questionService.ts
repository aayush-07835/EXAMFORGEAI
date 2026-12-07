import { buildDemoQuestionBank, calculateCreditCost } from '../data/demoData';
import type { ApiResponse, GenerateQuestionConfig, QuestionBank } from '../types';
import { API_CONFIG, apiClient, wrapDemoResponse } from './api';

export const questionService = {
  estimateCost(config: {
    questionCount: number;
    questionType: GenerateQuestionConfig['questionType'];
    includeExplanations: boolean;
  }): number {
    return calculateCreditCost(config);
  },

  async generateQuestions(
    config: GenerateQuestionConfig,
    file?: File,
    simulateFailure = false
  ): Promise<ApiResponse<QuestionBank>> {
    if (!API_CONFIG.isDemoMode) {
      if (!file) throw new Error('Select a PDF, TXT, or DOCX file before generating questions.');
      const body = new FormData();
      body.append('file', file, file.name);
      body.append('subject', config.subject);
      body.append('topic', config.topic);
      body.append('questionType', config.questionType);
      body.append('difficulty', config.difficulty);
      body.append('questionCount', String(config.questionCount));
      body.append('additionalInstructions', config.additionalInstructions);
      body.append('includeAnswers', String(config.includeAnswers));
      body.append('includeExplanations', String(config.includeExplanations));
      return apiClient.postForm<QuestionBank>('/questions/generate', body, {
        'Idempotency-Key': crypto.randomUUID(),
      });
    }

    await new Promise((resolve) => window.setTimeout(resolve, 1850));

    if (simulateFailure) {
      throw new Error(
        'Demo Error Simulation: Unable to parse document stream. Verify file encoding and retry.'
      );
    }

    const bank = buildDemoQuestionBank(config);
    return wrapDemoResponse(bank, 'Demo question bank generated');
  },
};
