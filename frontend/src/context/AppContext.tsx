import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_USER_PREFERENCES,
  DEMO_ACTIVITIES,
  DEMO_QUESTION_BANKS,
  DEMO_STUDENT_USER,
} from '../data/demoData';
import { authService } from '../services/authService';
import { API_CONFIG, apiClient, getAuthToken, setAuthToken } from '../services/api';
import { libraryService } from '../services/libraryService';
import { creditService } from '../services/creditService';
import type {
  ActivityItem,
  AppRoute,
  LoginPayload,
  PracticeResult,
  QuestionBank,
  RegisterPayload,
  User,
  UserPreferences,
} from '../types';

const PREFS_STORAGE_KEY = 'examforge_demo_preferences_v1';
const SESSION_STORAGE_KEY = 'examforge_demo_profile_v1';

const VALID_ROUTES: AppRoute[] = [
  '/',
  '/login',
  '/register',
  '/dashboard',
  '/generate',
  '/library',
  '/practice',
  '/settings',
];

const PROTECTED_ROUTES: AppRoute[] = [
  '/dashboard',
  '/generate',
  '/library',
  '/practice',
  '/settings',
];

function parseHashRoute(): { route: AppRoute; bankId?: string } {
  if (typeof window === 'undefined') return { route: '/' };
  const rawHash = window.location.hash.replace(/^#/, '');
  if (!rawHash) return { route: '/' };
  const [pathPart, queryPart] = rawHash.split('?');
  const normalized = (pathPart.startsWith('/') ? pathPart : `/${pathPart}`) as AppRoute;
  const route = VALID_ROUTES.includes(normalized) ? normalized : '/';
  let bankId: string | undefined;
  if (queryPart) {
    const params = new URLSearchParams(queryPart);
    bankId = params.get('bank') || undefined;
  }
  return { route, bankId };
}

function readStoredPreferences(): UserPreferences {
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_USER_PREFERENCES;
    return { ...DEFAULT_USER_PREFERENCES, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_USER_PREFERENCES;
  }
}

function readStoredDemoSession(): {
  user: User;
  isNewAccount: boolean;
} | null {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.email === 'string' && typeof parsed.fullName === 'string') {
      return {
        user: parsed as User,
        isNewAccount: Boolean(parsed.isNewAccount),
      };
    }
    return null;
  } catch {
    return null;
  }
}

interface AppContextValue {
  route: AppRoute;
  user: User | null;
  isAuthenticated: boolean;
  questionBanks: QuestionBank[];
  activities: ActivityItem[];
  practiceSessionsCount: number;
  activePracticeBankId: string | null;
  preferences: UserPreferences;
  isLoadingData: boolean;
  navigate: (to: AppRoute, options?: { bankId?: string }) => void;
  setActivePracticeBankId: (bankId: string | null) => void;
  loginDemo: (payload: LoginPayload) => Promise<User>;
  loginQuickDemo: () => Promise<User>;
  registerDemo: (payload: RegisterPayload) => Promise<User>;
  logout: () => Promise<void>;
  addQuestionBank: (bank: QuestionBank) => void;
  deleteQuestionBank: (bankId: string) => void;
  recordPracticeCompletion: (result: PracticeResult) => void;
  updateProfile: (updates: Pick<User, 'fullName' | 'institution' | 'targetExam'>) => Promise<void>;
  updatePreferences: (updates: Partial<UserPreferences>) => Promise<void>;
  loadSampleWorkspace: () => void;
  resetToEmptyWorkspace: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const initialStored = typeof window !== 'undefined' && API_CONFIG.isDemoMode ? readStoredDemoSession() : null;
  const initialHash = typeof window !== 'undefined' ? parseHashRoute() : { route: '/' as AppRoute };

  const [user, setUser] = useState<User | null>(initialStored?.user ?? null);
  const [route, setRoute] = useState<AppRoute>(() => {
    if (!initialStored && PROTECTED_ROUTES.includes(initialHash.route)) {
      return '/login';
    }
    return initialHash.route;
  });
  const [questionBanks, setQuestionBanks] = useState<QuestionBank[]>(() =>
    initialStored?.isNewAccount ? [] : initialStored ? DEMO_QUESTION_BANKS : []
  );
  const [activities, setActivities] = useState<ActivityItem[]>(() =>
    initialStored?.isNewAccount ? [] : initialStored ? DEMO_ACTIVITIES : []
  );
  const [practiceSessionsCount, setPracticeSessionsCount] = useState<number>(() =>
    initialStored?.isNewAccount ? 0 : initialStored ? 6 : 0
  );
  const [activePracticeBankId, setActivePracticeBankId] = useState<string | null>(
    initialHash.bankId ?? (initialStored && !initialStored.isNewAccount ? DEMO_QUESTION_BANKS[0].id : null)
  );
  const [preferences, setPreferences] = useState<UserPreferences>(readStoredPreferences);
  const [isLoadingData, setIsLoadingData] = useState(false);

  // Restore real sessions from the backend; browser profile data is never treated as identity.
  useEffect(() => {
    if (API_CONFIG.isDemoMode || !getAuthToken()) return;
    let cancelled = false;
    setIsLoadingData(true);
    Promise.all([authService.getCurrentUser(), authService.getPreferences(), libraryService.listBanks()])
      .then(([currentUser, savedPreferences, banksResponse]) => {
        if (cancelled) return;
        setUser(currentUser);
        setPreferences(savedPreferences);
        setQuestionBanks(banksResponse.data);
        setRoute((r) => r === '/login' ? '/dashboard' : r);
        void Promise.all([
          apiClient.get<{ activities: ActivityItem[] }>('/dashboard/activity'),
          apiClient.get<{ practiceSessionsCount: number }>('/dashboard/summary'),
        ]).then(([activityResponse, summaryResponse]) => {
          if (!cancelled) {
            setActivities(activityResponse.data.activities);
            setPracticeSessionsCount(summaryResponse.data.practiceSessionsCount);
          }
        }).catch(() => undefined);
      })
      .catch(() => { if (!cancelled) { setAuthToken(null); setUser(null); } })
      .finally(() => { if (!cancelled) setIsLoadingData(false); });
    return () => { cancelled = true; };
  }, []);

  // Sync reducedMotion preference class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (preferences.reducedMotion) {
      root.classList.add('reduced-motion');
    } else {
      root.classList.remove('reduced-motion');
    }
    if (API_CONFIG.isDemoMode) {
      try { window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(preferences)); }
      catch { /* Ignore storage quota errors */ }
    }
  }, [preferences]);

  const navigate = useCallback(
    (to: AppRoute, options?: { bankId?: string }) => {
      const targetRoute =
        !user && PROTECTED_ROUTES.includes(to) ? '/login' : to;

      if (options?.bankId) {
        setActivePracticeBankId(options.bankId);
      }

      const hashString =
        targetRoute === '/practice' && options?.bankId
          ? `#${targetRoute}?bank=${encodeURIComponent(options.bankId)}`
          : `#${targetRoute}`;

      if (window.location.hash !== hashString) {
        window.history.pushState(null, '', hashString);
      }

      setRoute(targetRoute);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [user]
  );

  useEffect(() => {
    const onHashOrPop = () => {
      const parsed = parseHashRoute();
      if (!user && PROTECTED_ROUTES.includes(parsed.route)) {
        setRoute('/login');
        return;
      }
      if (parsed.bankId) {
        setActivePracticeBankId(parsed.bankId);
      }
      setRoute(parsed.route);
    };
    window.addEventListener('popstate', onHashOrPop);
    window.addEventListener('hashchange', onHashOrPop);
    return () => {
      window.removeEventListener('popstate', onHashOrPop);
      window.removeEventListener('hashchange', onHashOrPop);
    };
  }, [user]);

  const persistDemoProfile = (nextUser: User | null, remember = true) => {
    try {
      if (nextUser && remember) {
        // Store only non-sensitive profile metadata; never passwords
        window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(nextUser));
      } else if (!nextUser) {
        window.localStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  };

  const loginDemo = useCallback(async (payload: LoginPayload): Promise<User> => {
    setIsLoadingData(true);
    try {
      const res = await authService.login(payload);
      const loggedUser = res.data.user;
      if (API_CONFIG.isDemoMode) {
        setQuestionBanks(DEMO_QUESTION_BANKS);
        setActivities(DEMO_ACTIVITIES);
        setPracticeSessionsCount(6);
        setActivePracticeBankId(DEMO_QUESTION_BANKS[0].id);
        persistDemoProfile(loggedUser, payload.rememberMe);
      } else {
        const [banks, savedPreferences, activityResponse, summaryResponse] = await Promise.all([
          libraryService.listBanks(), authService.getPreferences(),
          apiClient.get<{ activities: ActivityItem[] }>('/dashboard/activity'),
          apiClient.get<{ practiceSessionsCount: number }>('/dashboard/summary'),
        ]);
        setQuestionBanks(banks.data);
        setPreferences(savedPreferences);
        setActivities(activityResponse.data.activities);
        setPracticeSessionsCount(summaryResponse.data.practiceSessionsCount);
        setActivePracticeBankId(banks.data[0]?.id ?? null);
      }
      setUser(loggedUser);
      return loggedUser;
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  const loginQuickDemo = useCallback(async (): Promise<User> => {
    return loginDemo({
      email: DEMO_STUDENT_USER.email,
      password: 'demo-preview-session',
      rememberMe: true,
    });
  }, [loginDemo]);

  const registerDemo = useCallback(async (payload: RegisterPayload): Promise<User> => {
    setIsLoadingData(true);
    try {
      const res = await authService.register(payload);
      const newUser = res.data.user;
      setUser(newUser);
      setQuestionBanks([]);
      setActivities(API_CONFIG.isDemoMode ? [
        {
          id: `act_welcome_${Date.now()}`,
          type: 'credits',
          title: 'Starter study credits granted',
          detail: '150 credits added for your new ExamForge AI workspace',
          timestamp: new Date().toISOString(),
        },
      ] : []);
      setPracticeSessionsCount(0);
      setActivePracticeBankId(null);
      if (API_CONFIG.isDemoMode) persistDemoProfile(newUser, true);
      return newUser;
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try { await authService.logout(); }
    finally {
      setUser(null);
      setQuestionBanks([]);
      setActivities([]);
      setPracticeSessionsCount(0);
      setActivePracticeBankId(null);
      persistDemoProfile(null);
      window.history.pushState(null, '', '#/');
      setRoute('/');
    }
  }, []);

  const addQuestionBank = useCallback((bank: QuestionBank) => {
    setQuestionBanks((prev) => [bank, ...prev]);
    setActivePracticeBankId(bank.id);
    if (!API_CONFIG.isDemoMode) {
      void creditService.getBalance(0).then((res) => setUser((prev) => prev ? { ...prev, credits: res.data.availableCredits } : prev));
    } else setUser((prev) => {
      if (!prev) return prev;
      const updated = {
        ...prev,
        credits: Math.max(0, prev.credits - bank.creditCost),
        isNewAccount: false,
      };
      persistDemoProfile(updated, true);
      return updated;
    });
    setActivities((prev) => [
      {
        id: `act_gen_${Date.now()}`,
        type: 'generated',
        title: 'Generated question bank',
        detail: `${bank.subject}: ${bank.title} · ${bank.questionCount} Questions`,
        timestamp: bank.createdAt,
      },
      ...prev,
    ]);
  }, []);

  const deleteQuestionBank = useCallback((bankId: string) => {
    setQuestionBanks((prev) => {
      const next = prev.filter((b) => b.id !== bankId);
      setActivePracticeBankId((currentActive) =>
        currentActive === bankId ? next[0]?.id ?? null : currentActive
      );
      return next;
    });
  }, []);

  const recordPracticeCompletion = useCallback((result: PracticeResult) => {
    setPracticeSessionsCount((c) => c + 1);
    setQuestionBanks((prev) =>
      prev.map((bank) =>
        bank.id === result.bankId
          ? {
              ...bank,
              lastPracticedAt: result.submittedAt,
              bestScorePercent:
                bank.bestScorePercent !== undefined
                  ? Math.max(bank.bestScorePercent, result.scorePercent)
                  : result.scorePercent,
            }
          : bank
      )
    );
    setActivities((prev) => [
      {
        id: `act_prac_${Date.now()}`,
        type: 'practiced',
        title: 'Completed practice session',
        detail: `${result.bankTitle} · Scored ${result.scorePercent}% (${result.earnedMarks}/${result.totalMarks} marks)`,
        timestamp: result.submittedAt,
      },
      ...prev,
    ]);
  }, []);

  const updateProfile = useCallback(
    async (updates: Pick<User, 'fullName' | 'institution' | 'targetExam'>) => {
      await authService.updateProfile(updates);
      setUser((prev) => {
        if (!prev) return prev;
        const updated = { ...prev, ...updates };
        if (API_CONFIG.isDemoMode) persistDemoProfile(updated, true);
        return updated;
      });
    },
    []
  );

  const updatePreferences = useCallback(async (updates: Partial<UserPreferences>) => {
    if (API_CONFIG.isDemoMode) setPreferences((prev) => ({ ...prev, ...updates }));
    else setPreferences(await authService.updatePreferences(updates));
  }, []);

  const loadSampleWorkspace = useCallback(() => {
    setQuestionBanks(DEMO_QUESTION_BANKS);
    setActivities(DEMO_ACTIVITIES);
    setPracticeSessionsCount(6);
    setActivePracticeBankId(DEMO_QUESTION_BANKS[0].id);
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, credits: 240, isNewAccount: false };
      persistDemoProfile(updated, true);
      return updated;
    });
  }, []);

  const resetToEmptyWorkspace = useCallback(() => {
    setQuestionBanks([]);
    setActivities([]);
    setPracticeSessionsCount(0);
    setActivePracticeBankId(null);
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, credits: 150, isNewAccount: true };
      persistDemoProfile(updated, true);
      return updated;
    });
  }, []);

  return (
    <AppContext.Provider
      value={{
        route,
        user,
        isAuthenticated: Boolean(user),
        questionBanks,
        activities,
        practiceSessionsCount,
        activePracticeBankId,
        preferences,
        isLoadingData,
        navigate,
        setActivePracticeBankId,
        loginDemo,
        loginQuickDemo,
        registerDemo,
        logout,
        addQuestionBank,
        deleteQuestionBank,
        recordPracticeCompletion,
        updateProfile,
        updatePreferences,
        loadSampleWorkspace,
        resetToEmptyWorkspace,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within AppProvider');
  }
  return ctx;
}
