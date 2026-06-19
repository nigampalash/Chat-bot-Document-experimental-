// =====================================================
// USER TYPES
// =====================================================

export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  role: "student" | "admin";
  createdAt: string;
  updatedAt: string;
  preferences?: UserPreferences;
}

export interface UserPreferences {
  theme: "dark" | "light" | "system";
  defaultChatMode: ChatMode;
  readingFont: string;
  fontSize: number;
  notifications: boolean;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

// =====================================================
// BOOK TYPES
// =====================================================

export interface Book {
  id: string;
  title: string;
  author: string;
  category: string;
  coverColor: string;
  coverGradient?: string;
  filePath: string;
  totalPages: number;
  totalChunks: number;
  fileSize: number;
  status: "processing" | "ready" | "error";
  uploadedAt: string;
  uploadedBy: string;
  description?: string;
}

export interface ReadingProgress {
  id: string;
  userId: string;
  bookId: string;
  currentPage: number;
  totalPages: number;
  percentage: number;
  readingTimeMinutes: number;
  lastReadAt: string;
  bookmarks: Bookmark[];
}

export interface Bookmark {
  id: string;
  page: number;
  note?: string;
  createdAt: string;
}

export interface BookWithProgress extends Book {
  progress?: ReadingProgress;
}

export interface UploadBookPayload {
  title: string;
  author: string;
  category: string;
  file: File;
}

// =====================================================
// CHAT TYPES
// =====================================================

export type ChatMode =
  | "simple"
  | "genz"
  | "exam"
  | "interview"
  | "revision";

export interface ChatModeConfig {
  id: ChatMode;
  label: string;
  description: string;
  emoji: string;
  color: string;
}

export interface ChatSession {
  id: string;
  userId: string;
  title: string;
  bookIds: string[];
  mode: ChatMode;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
  lastMessage?: string;
}

export interface ChatMessage {
  id: string;
  sessionId: string;
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
  mode?: ChatMode;
  createdAt: string;
  isStreaming?: boolean;
}

export interface Citation {
  id: string;
  bookTitle: string;
  bookId: string;
  page: number;
  chunk: string;
  relevanceScore: number;
}

export interface AskPayload {
  question: string;
  bookIds: string[];
  mode: ChatMode;
  sessionId?: string;
  pageContext?: number;
}

export interface AskResponse {
  answer: string;
  citations: Citation[];
  sessionId: string;
  messageId: string;
}

// =====================================================
// QUIZ TYPES
// =====================================================

export type QuestionType = "mcq" | "true_false" | "fill_blank" | "short_answer";
export type QuizDifficulty = "easy" | "medium" | "hard";

export interface QuizQuestion {
  id: string;
  type: QuestionType;
  question: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
  topic: string;
  difficulty: QuizDifficulty;
  bookId: string;
  page?: number;
}

export interface Quiz {
  id: string;
  bookId: string;
  bookTitle: string;
  title: string;
  difficulty: QuizDifficulty;
  questionTypes: QuestionType[];
  questions: QuizQuestion[];
  createdAt: string;
  totalQuestions: number;
  timeLimit?: number;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  userId: string;
  answers: QuizAnswer[];
  score: number;
  percentage: number;
  timeTakenSeconds: number;
  completedAt: string;
}

export interface QuizAnswer {
  questionId: string;
  userAnswer: string;
  isCorrect: boolean;
  timeTaken?: number;
}

export interface QuizResult {
  attempt: QuizAttempt;
  quiz: Quiz;
  topicBreakdown: TopicScore[];
  wrongQuestions: QuizQuestion[];
}

export interface TopicScore {
  topic: string;
  correct: number;
  total: number;
  percentage: number;
}

export interface GenerateQuizPayload {
  bookId: string;
  difficulty: QuizDifficulty;
  questionTypes: QuestionType[];
  numQuestions: number;
  topic?: string;
}

// =====================================================
// FLASHCARD TYPES
// =====================================================

export type FlashcardDifficulty = "easy" | "medium" | "hard";
export type FlashcardStatus = "new" | "learning" | "mastered";

export interface Flashcard {
  id: string;
  bookId: string;
  bookTitle: string;
  question: string;
  answer: string;
  topic: string;
  difficulty: FlashcardDifficulty;
  status: FlashcardStatus;
  reviewCount: number;
  lastReviewedAt?: string;
  createdAt: string;
  masteredAt?: string;
}

export interface FlashcardDeck {
  id: string;
  bookId: string;
  bookTitle: string;
  total: number;
  mastered: number;
  learning: number;
  newCards: number;
  flashcards: Flashcard[];
}

export interface GenerateFlashcardsPayload {
  bookId: string;
  numCards: number;
  topic?: string;
  difficulty?: FlashcardDifficulty;
}

// =====================================================
// NOTES TYPES
// =====================================================

export interface Note {
  id: string;
  userId: string;
  bookId?: string;
  bookTitle?: string;
  title: string;
  content: string;
  tags: string[];
  isAiGenerated: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GenerateNotesPayload {
  bookId: string;
  topic?: string;
  style: "summary" | "detailed" | "bullet" | "concept_map";
}

// =====================================================
// ANALYTICS TYPES
// =====================================================

export interface AnalyticsDashboard {
  totalReadingTimeMinutes: number;
  booksCompleted: number;
  questionsAsked: number;
  averageQuizScore: number;
  readingStreak: number;
  dailyReadingData: DailyReading[];
  bookProgressData: BookProgress[];
  timeByBook: TimeByBook[];
  weakAreas: AreaScore[];
  strongAreas: AreaScore[];
  achievements: Achievement[];
  quizScoresByBook: QuizScoreByBook[];
  recentActivity: ActivityItem[];
}

export interface DailyReading {
  date: string;
  minutes: number;
  pagesRead: number;
}

export interface BookProgress {
  bookId: string;
  bookTitle: string;
  progress: number;
  pagesRead: number;
  totalPages: number;
}

export interface TimeByBook {
  bookId: string;
  bookTitle: string;
  minutes: number;
  color: string;
}

export interface AreaScore {
  topic: string;
  score: number;
  questionsAttempted: number;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  earnedAt: string;
  rarity: "common" | "rare" | "epic" | "legendary";
}

export interface QuizScoreByBook {
  bookId: string;
  bookTitle: string;
  averageScore: number;
  attempts: number;
}

export interface ActivityItem {
  id: string;
  type: "read" | "quiz" | "flashcard" | "note" | "chat";
  description: string;
  bookTitle?: string;
  metadata?: Record<string, string | number>;
  createdAt: string;
}

export interface LogEventPayload {
  type: string;
  bookId?: string;
  metadata?: Record<string, string | number>;
}

// =====================================================
// ADMIN TYPES
// =====================================================

export interface AdminStats {
  totalBooks: number;
  totalUsers: number;
  queriesToday: number;
  storageUsedMb: number;
  activeUsersToday: number;
}

export interface AdminBook extends Book {
  uploadedByEmail: string;
  chunksProcessed: number;
  embeddingsBuilt: boolean;
}

export interface AdminUser extends User {
  booksAccessed: number;
  lastActiveAt: string;
  isActive: boolean;
}

// =====================================================
// API RESPONSE TYPES
// =====================================================

export interface ApiResponse<T> {
  data: T;
  message?: string;
  success: boolean;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface ApiError {
  message: string;
  statusCode: number;
  details?: Record<string, string[]>;
}

// =====================================================
// UI / COMPONENT TYPES
// =====================================================

export interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | number;
  requiresAdmin?: boolean;
}

export interface SortOption {
  label: string;
  value: string;
  direction: "asc" | "desc";
}

export interface FilterChip {
  label: string;
  value: string;
  count?: number;
}

export type ToastType = "success" | "error" | "info" | "warning";

// =====================================================
// UPLOAD TYPES
// =====================================================

export interface UploadProgress {
  percentage: number;
  stage: "uploading" | "processing" | "embedding" | "complete" | "error";
  message: string;
}
