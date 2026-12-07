import { DEMO_QUESTION_BANKS } from '../data/demoData';
import type { ApiResponse, QuestionBank } from '../types';
import { API_CONFIG, apiClient, wrapDemoResponse } from './api';

export const libraryService = {
  async listBanks(isNewAccount = false): Promise<ApiResponse<QuestionBank[]>> {
    if (!API_CONFIG.isDemoMode) {
      const response = await apiClient.get<{ banks: QuestionBank[] }>('/library/banks');
      return { ...response, data: response.data.banks };
    }

    await new Promise((resolve) => window.setTimeout(resolve, 250));
    return wrapDemoResponse(isNewAccount ? [] : DEMO_QUESTION_BANKS);
  },

  async getBankById(bankId: string): Promise<ApiResponse<QuestionBank | null>> {
    if (!API_CONFIG.isDemoMode) {
      const response = await apiClient.get<{ bank: QuestionBank }>(`/library/banks/${encodeURIComponent(bankId)}`);
      return { ...response, data: response.data.bank };
    }

    const found = DEMO_QUESTION_BANKS.find((b) => b.id === bankId) ?? null;
    return wrapDemoResponse(found);
  },

  async deleteBank(bankId: string): Promise<ApiResponse<{ deletedId: string }>> {
    if (!API_CONFIG.isDemoMode) {
      return apiClient.delete<{ deletedId: string }>(
        `/library/banks/${encodeURIComponent(bankId)}`
      );
    }

    await new Promise((resolve) => window.setTimeout(resolve, 250));
    return wrapDemoResponse({ deletedId: bankId }, 'Question bank removed');
  },
};
