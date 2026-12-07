export type AppRoute =
  | '/'
  | '/login'
  | '/register'
  | '/dashboard'
  | '/generate'
  | '/library'
  | '/practice'
  | '/settings';

export type QuestionType = 'mcq' | 'short_answer' | 'long_answer' | 'mixed';

export type SingleQuestionFormat = 'mcq' | 'short_answer' | 'long_answer';

export type DifficultyLevel = 'easy' | 'medium' | 'hard' | 'mixed';

export interface User {
  id: string;
  fullName: string;
  email: string;
  institution: string;
  targetExam: string;
  memberSince: string;
  planName: string;
  credits: number;
  isNewAccount?: boolean;
}

export interface UserPreferences {
  practiceReminders: boolean;
  weeklySummary: boolean;
  lowCreditAlerts: boolean;
  reducedMotion: boolean;
  compactDensity: boolean;
}

export interface LoginPayload {
  email: string;
  password: string;
  rememberMe: boolean;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  acceptedTerms: boolean;
}

export interface QuestionOption {
  id: string;
  label: string;
  text: string;
}

export interface Question {
  id: string;
  format: SingleQuestionFormat;
  marks: number;
  difficulty: Exclude<DifficultyLevel, 'mixed'>;
  prompt: string;
  options?: QuestionOption[];
  correctOptionId?: string;
  modelAnswer?: string;
  explanation?: string;
  topicTag: string;
}

export interface QuestionBank {
  id: string;
  title: string;
  subject: string;
  topic: string;
  sourceFileName: string;
  sourceFileType: string;
  questionType: QuestionType;
  difficulty: DifficultyLevel;
  questionCount: number;
  includeAnswers: boolean;
  includeExplanations: boolean;
  creditCost: number;
  createdAt: string;
  lastPracticedAt?: string;
  bestScorePercent?: number;
  questions?: Question[];
}

export interface UploadedDocumentMeta {
  name: string;
  sizeBytes: number;
  extension: 'pdf' | 'txt' | 'docx';
  mimeType: string;
}

export interface GenerateQuestionConfig {
  document: UploadedDocumentMeta;
  subject: string;
  topic: string;
  questionType: QuestionType;
  difficulty: DifficultyLevel;
  questionCount: number;
  additionalInstructions: string;
  includeAnswers: boolean;
  includeExplanations: boolean;
}

export interface PracticeAnswer {
  questionId: string;
  selectedOptionId?: string;
  writtenResponse?: string;
}

export interface PracticeQuestionFeedback {
  questionId: string;
  format: SingleQuestionFormat;
  marks: number;
  earnedMarks: number;
  isCorrect: boolean | null; // null for subjective questions evaluated against rubric
  selectedOptionId?: string;
  writtenResponse?: string;
  correctOptionId?: string;
  modelAnswer?: string;
  explanation?: string;
  requiresManualReview?: boolean;
}

export interface PracticeResult {
  id?: string;
  sessionId?: string;
  bankId: string;
  bankTitle: string;
  submittedAt: string;
  durationSeconds: number;
  totalQuestions: number;
  answeredCount: number;
  earnedMarks: number;
  totalMarks: number;
  scorePercent: number;
  correctMcqCount: number;
  totalMcqCount: number;
  feedback: PracticeQuestionFeedback[];
}

export interface PracticeSession {
  sessionId: string;
  bankId: string;
  bankTitle: string;
  questions: Question[];
  expiresAt?: number;
}

export interface DashboardSummary {
  questionBankCount: number;
  questionsGenerated: number;
  practiceSessionsCount: number;
  credits: number;
  recentBanks: QuestionBank[];
  bestScorePercent: number;
}

export interface ActivityItem {
  id: string;
  type: 'generated' | 'practiced' | 'credits';
  title: string;
  detail: string;
  timestamp: string;
}

export interface UsageDataPoint {
  label: string;
  questionsGenerated: number;
  questionsPracticed: number;
}

export interface CreditSummary {
  availableCredits: number;
  monthlyAllocation: number;
  usedThisMonth: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  timestamp: string;
}

export interface ApiError {
  success: false;
  code: string;
  message: string;
  status: number;
}
