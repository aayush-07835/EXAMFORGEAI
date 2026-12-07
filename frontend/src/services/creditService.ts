import type { ApiResponse, CreditSummary } from '../types';
import { API_CONFIG, apiClient, wrapDemoResponse } from './api';

export const creditService = {
  async getBalance(currentCredits: number): Promise<ApiResponse<CreditSummary>> {
    if (!API_CONFIG.isDemoMode) {
      return apiClient.get<CreditSummary>('/credits/balance');
    }

    return wrapDemoResponse({
      availableCredits: currentCredits,
      monthlyAllocation: 300,
      usedThisMonth: Math.max(0, 300 - currentCredits),
    });
  },
};
