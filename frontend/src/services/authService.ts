import { DEMO_STUDENT_USER } from '../data/demoData';
import type { ApiResponse, LoginPayload, RegisterPayload, User } from '../types';
import { API_CONFIG, apiClient, setAuthToken, setAuthTokenPersistence, wrapDemoResponse } from './api';

export interface AuthSessionResult {
  user: User;
  token: string;
}

const delay = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

export const authService = {
  async login(payload: LoginPayload): Promise<ApiResponse<AuthSessionResult>> {
    if (!API_CONFIG.isDemoMode) {
      const response = await apiClient.post<AuthSessionResult>('/auth/login', payload);
      setAuthTokenPersistence(response.data.token, payload.rememberMe);
      return response;
    }

    await delay(550);
    const demoUser: User = {
      ...DEMO_STUDENT_USER,
      email: payload.email.trim().toLowerCase(),
      fullName:
        payload.email.trim().toLowerCase() === DEMO_STUDENT_USER.email
          ? DEMO_STUDENT_USER.fullName
          : payload.email
              .split('@')[0]
              .replace(/[._-]/g, ' ')
              .replace(/\b\w/g, (c) => c.toUpperCase()),
    };
    const token = 'demo_session_token_non_sensitive';
    setAuthTokenPersistence(token, payload.rememberMe);
    return wrapDemoResponse({ user: demoUser, token }, 'Demo session initialized');
  },

  async register(payload: RegisterPayload): Promise<ApiResponse<AuthSessionResult>> {
    if (!API_CONFIG.isDemoMode) {
      const response = await apiClient.post<AuthSessionResult>('/auth/register', {
        fullName: payload.fullName,
        email: payload.email,
        password: payload.password,
      });
      setAuthTokenPersistence(response.data.token, true);
      return response;
    }

    await delay(650);
    const newUser: User = {
      id: `usr_${Date.now()}`,
      fullName: payload.fullName.trim(),
      email: payload.email.trim().toLowerCase(),
      institution: 'Undergraduate Studies',
      targetExam: 'Upcoming Final Examinations',
      memberSince: new Date().toISOString(),
      planName: 'Academic Starter (Demo)',
      credits: 150,
      isNewAccount: true,
    };
    const token = 'demo_session_token_new_account';
    setAuthTokenPersistence(token, true);
    return wrapDemoResponse({ user: newUser, token }, 'New demo account created');
  },

  async requestPasswordReset(email: string): Promise<ApiResponse<{ sent: boolean }>> {
    if (!API_CONFIG.isDemoMode) {
      return apiClient.post<{ sent: boolean }>('/auth/forgot-password', { email });
    }
    await delay(450);
    return wrapDemoResponse({ sent: true }, `Demo reset instructions prepared for ${email}`);
  },

  async updateProfile(
    updates: Pick<User, 'fullName' | 'institution' | 'targetExam'>
  ): Promise<ApiResponse<Pick<User, 'fullName' | 'institution' | 'targetExam'>>> {
    if (!API_CONFIG.isDemoMode) {
      const response = await apiClient.put<{ user: User }>('/users/profile', updates);
      return { ...response, data: response.data.user };
    }
    await delay(400);
    return wrapDemoResponse(updates, 'Profile updated in demo session');
  },

  async changePassword(_payload: {
    currentPassword: string;
    newPassword: string;
  }): Promise<ApiResponse<{ updated: boolean }>> {
    if (!API_CONFIG.isDemoMode) {
      return apiClient.put('/users/password', _payload);
    }
    await delay(450);
    return wrapDemoResponse({ updated: true }, 'Password update simulated (Demo Mode)');
  },

  async logout(): Promise<void> {
    try {
      if (!API_CONFIG.isDemoMode) await apiClient.post('/auth/logout');
    } finally { setAuthToken(null); }
  },
  async getCurrentUser(): Promise<User> {
    const response = await apiClient.get<{ user: User }>('/users/me');
    return response.data.user;
  },
  async getPreferences() {
    const response = await apiClient.get<{ preferences: import('../types').UserPreferences }>('/users/preferences');
    return response.data.preferences;
  },
  async updatePreferences(preferences: Partial<import('../types').UserPreferences>) {
    const response = await apiClient.put<{ preferences: import('../types').UserPreferences }>('/users/preferences', preferences);
    return response.data.preferences;
  },
};
