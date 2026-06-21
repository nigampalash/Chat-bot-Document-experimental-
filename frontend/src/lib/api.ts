import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from "axios";
import { getToken, removeToken } from "./auth";
import {
  AdminBook,
  AdminStats,
  AdminUser,
  AnalyticsDashboard,
  AskPayload,
  AskResponse,
  AuthResponse,
  Book,
  BookWithProgress,
  ChatSession,
  ChatMessage,
  Flashcard,
  FlashcardDeck,
  GenerateFlashcardsPayload,
  GenerateNotesPayload,
  GenerateQuizPayload,
  LogEventPayload,
  LoginPayload,
  Note,
  Quiz,
  QuizResult,
  ReadingProgress,
  RegisterPayload,
  UploadBookPayload,
  User,
} from "@/types";

// =====================================================
// AXIOS INSTANCE
// =====================================================

const api: AxiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000",
  timeout: 60000,
  headers: {
    "Content-Type": "application/json",
  },
});

// =====================================================
// REQUEST INTERCEPTOR – Inject Auth Token
// =====================================================

api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// =====================================================
// RESPONSE INTERCEPTOR – Handle Errors
// =====================================================

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      removeToken();
      if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

// =====================================================
// AUTH API
// =====================================================

export const authApi = {
  login: async (payload: LoginPayload): Promise<AuthResponse> => {
    const formData = new URLSearchParams();
    formData.append("username", payload.email);
    formData.append("password", payload.password);
    const { data } = await api.post<AuthResponse>("/api/auth/token", formData, {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });
    return data;
  },

  register: async (payload: RegisterPayload): Promise<AuthResponse> => {
    const { data } = await api.post<AuthResponse>("/api/auth/register", payload);
    return data;
  },

  me: async (): Promise<User> => {
    const { data } = await api.get<User>("/api/auth/me");
    return data;
  },

  updateProfile: async (payload: Partial<User>): Promise<User> => {
    const { data } = await api.put<User>("/api/auth/me", payload);
    return data;
  },

  changePassword: async (payload: {
    currentPassword: string;
    newPassword: string;
  }): Promise<{ message: string }> => {
    const { data } = await api.post<{ message: string }>("/api/auth/change-password", payload);
    return data;
  },

  deleteAccount: async (): Promise<void> => {
    await api.delete("/api/auth/me");
  },
};

// =====================================================
// BOOKS API
// =====================================================

export const booksApi = {
  list: async (): Promise<BookWithProgress[]> => {
    const { data } = await api.get<BookWithProgress[]>("/api/books/");
    return data;
  },

  get: async (bookId: string): Promise<BookWithProgress> => {
    const { data } = await api.get<BookWithProgress>(`/api/books/${bookId}`);
    return data;
  },

  upload: async (
    payload: UploadBookPayload,
    onProgress?: (percentage: number) => void
  ): Promise<Book> => {
    const formData = new FormData();
    formData.append("file", payload.file);
    formData.append("title", payload.title || "");
    if (payload.author) formData.append("author", payload.author);
    formData.append("category", payload.category || "General");
    if (payload.coverColor) formData.append("cover_color", payload.coverColor);
    if (payload.description) formData.append("description", payload.description);

    const { data } = await api.post<Book>("/api/books/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: (progressEvent) => {
        if (progressEvent.total && onProgress) {
          const percentage = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          onProgress(percentage);
        }
      },
    });
    return data;
  },

  delete: async (bookId: string): Promise<void> => {
    await api.delete(`/api/books/${bookId}`);
  },

  updateProgress: async (
    bookId: string,
    payload: { currentPage: number; readingTimeMinutes?: number }
  ): Promise<ReadingProgress> => {
    const { data } = await api.put<ReadingProgress>(
      `/api/books/${bookId}/progress`,
      { current_page: payload.currentPage, total_pages: payload.readingTimeMinutes }
    );
    return data;
  },

  getProgress: async (bookId: string): Promise<ReadingProgress> => {
    const { data } = await api.get<ReadingProgress>(`/api/books/${bookId}`);
    return data;
  },

  addBookmark: async (
    bookId: string,
    page: number,
    note?: string
  ): Promise<void> => {
    // Bookmark is stored via progress update
    await api.put(`/api/books/${bookId}/progress`, {
      current_page: page,
    });
  },

  getFileUrl: (bookId: string): string => {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
    const token = getToken();
    return token ? `${baseUrl}/api/books/${bookId}/file?token=${token}` : `${baseUrl}/api/books/${bookId}/file`;
  },
};

// =====================================================
// CHAT API
// =====================================================

export const chatApi = {
  ask: async (payload: AskPayload): Promise<AskResponse> => {
    const { data } = await api.post<any>("/api/chat/ask", {
      question: payload.question,
      book_ids: payload.bookIds || [],
      mode: payload.mode || "simple",
      session_id: payload.sessionId || null,
    });
    return {
      answer: data.answer,
      citations: data.citations || [],
      sessionId: data.session_id,
      messageId: data.assistant_message_id,
    };
  },

  getSessions: async (): Promise<ChatSession[]> => {
    const { data } = await api.get<any[]>("/api/chat/sessions");
    return data.map((s) => ({
      id: s.id,
      userId: s.user_id,
      title: s.title,
      bookIds: s.book_id ? [s.book_id] : [],
      mode: s.mode as ChatMode,
      createdAt: s.created_at,
      updatedAt: s.created_at, // fallback
      messageCount: 0, // Not provided by backend currently
    }));
  },

  getSession: async (sessionId: string): Promise<ChatSession> => {
    const { data } = await api.get<any>(`/api/chat/sessions/${sessionId}`);
    return {
      id: data.id,
      userId: data.user_id,
      title: data.title,
      bookIds: data.book_id ? [data.book_id] : [],
      mode: data.mode as ChatMode,
      createdAt: data.created_at,
      updatedAt: data.created_at,
      messageCount: 0,
    };
  },

  getMessages: async (sessionId: string): Promise<ChatMessage[]> => {
    const { data } = await api.get<any[]>(
      `/api/chat/sessions/${sessionId}/messages`
    );
    return data.map((m) => ({
      id: m.id,
      sessionId: m.session_id,
      role: m.role,
      content: m.content,
      citations: m.citations?.citations || m.citations || [],
      createdAt: m.created_at,
    }));
  },

  deleteSession: async (sessionId: string): Promise<void> => {
    await api.delete(`/api/chat/sessions/${sessionId}`);
  },

  createSession: async (payload: {
    title?: string;
    bookIds?: string[];
    book_id?: string;
    mode: string;
  }): Promise<ChatSession> => {
    const { data } = await api.post<any>("/api/chat/sessions", {
      title: payload.title,
      book_id: payload.book_id || (payload.bookIds && payload.bookIds[0]) || null,
      mode: payload.mode,
    });
    return {
      id: data.id,
      userId: data.user_id,
      title: data.title,
      bookIds: data.book_id ? [data.book_id] : [],
      mode: data.mode as ChatMode,
      createdAt: data.created_at,
      updatedAt: data.created_at,
      messageCount: 0,
    };
  },
};

// =====================================================
// QUIZ API
// =====================================================

export const quizApi = {
  generate: async (payload: GenerateQuizPayload): Promise<Quiz> => {
    const { data } = await api.post<Quiz>("/api/quiz/generate", {
      bookId: payload.bookId,
      difficulty: payload.difficulty,
      questionTypes: payload.questionTypes,
      numQuestions: payload.numQuestions,
      topic: payload.topic,
    });
    return data;
  },

  list: async (): Promise<Quiz[]> => {
    const { data } = await api.get<Quiz[]>("/api/quiz/");
    return data;
  },

  get: async (quizId: string): Promise<Quiz> => {
    const { data } = await api.get<Quiz>(`/api/quiz/${quizId}`);
    return data;
  },

  submit: async (
    quizId: string,
    answers: { questionId: string; answer: string }[]
  ): Promise<QuizResult> => {
    // Convert answers array to dict {index: answer}
    const answersDict: Record<number, string> = {};
    answers.forEach((a, idx) => {
      answersDict[idx] = a.answer;
    });
    const { data } = await api.post<QuizResult>(`/api/quiz/${quizId}/submit`, {
      answers: answersDict,
    });
    return data;
  },

  getHistory: async (): Promise<QuizResult[]> => {
    const { data } = await api.get<QuizResult[]>("/api/quiz/");
    return data;
  },

  saveQuiz: async (quizId: string): Promise<void> => {
    // Quiz is already saved after generation
  },

  delete: async (quizId: string): Promise<void> => {
    await api.delete(`/api/quiz/${quizId}`);
  },
};

// =====================================================
// FLASHCARDS API
// =====================================================

export const flashcardsApi = {
  generate: async (payload: GenerateFlashcardsPayload): Promise<Flashcard[]> => {
    const { data } = await api.post<Flashcard[]>("/api/flashcards/generate", payload);
    return data;
  },

  getDecks: async (): Promise<FlashcardDeck[]> => {
    const { data } = await api.get<FlashcardDeck[]>("/api/flashcards/decks");
    return data;
  },

  getDeck: async (bookId: string): Promise<FlashcardDeck> => {
    const { data } = await api.get<FlashcardDeck>(`/api/flashcards/decks/${bookId}`);
    return data;
  },

  markMastered: async (flashcardId: string): Promise<Flashcard> => {
    const { data } = await api.post<Flashcard>(
      `/api/flashcards/${flashcardId}/master`
    );
    return data;
  },

  updateStatus: async (
    flashcardId: string,
    status: "new" | "learning" | "mastered"
  ): Promise<Flashcard> => {
    const { data } = await api.patch<Flashcard>(`/api/flashcards/${flashcardId}`, {
      status,
    });
    return data;
  },
};

// =====================================================
// NOTES API
// =====================================================

export const notesApi = {
  generate: async (payload: GenerateNotesPayload): Promise<Note> => {
    const { data } = await api.post<Note>("/api/notes/generate", payload);
    return data;
  },

  list: async (): Promise<Note[]> => {
    const { data } = await api.get<Note[]>("/api/notes");
    return data;
  },

  get: async (noteId: string): Promise<Note> => {
    const { data } = await api.get<Note>(`/api/notes/${noteId}`);
    return data;
  },

  create: async (payload: {
    title: string;
    content: string;
    bookId?: string;
    tags?: string[];
  }): Promise<Note> => {
    const { data } = await api.post<Note>("/api/notes", payload);
    return data;
  },

  update: async (noteId: string, payload: Partial<Note>): Promise<Note> => {
    const { data } = await api.patch<Note>(`/api/notes/${noteId}`, payload);
    return data;
  },

  delete: async (noteId: string): Promise<void> => {
    await api.delete(`/api/notes/${noteId}`);
  },
};

// =====================================================
// ANALYTICS API
// =====================================================

export const analyticsApi = {
  getDashboard: async (days: number = 30): Promise<AnalyticsDashboard> => {
    const { data } = await api.get<any>("/api/analytics/dashboard", {
      params: { days },
    });
    return {
      totalReadingTimeMinutes: data.total_reading_minutes || 0,
      booksCompleted: data.books_completed || 0,
      questionsAsked: data.questions_asked || 0,
      averageQuizScore: data.avg_quiz_score || 0,
      readingStreak: data.reading_streak || 0,
      dailyReadingData: data.daily_reading_data || [],
      bookProgressData: data.book_progress?.map((b: any) => ({
        bookId: b.book_id,
        bookTitle: b.book_title,
        progress: b.completion_pct,
        pagesRead: b.current_page,
        totalPages: b.total_pages
      })) || [],
      timeByBook: data.time_by_book || [],
      weakAreas: data.weak_areas || [],
      strongAreas: data.strong_areas || [],
      achievements: data.achievements || [],
      quizScoresByBook: data.quiz_scores_by_book || [],
      recentActivity: data.recent_activity || [],
    };
  },

  logEvent: async (payload: LogEventPayload): Promise<void> => {
    await api.post("/api/analytics/events", payload);
  },
};

// =====================================================
// ADMIN API
// =====================================================

export const adminApi = {
  getStats: async (): Promise<AdminStats> => {
    const { data } = await api.get<AdminStats>("/api/admin/stats");
    return data;
  },

  getBooks: async (): Promise<AdminBook[]> => {
    const { data } = await api.get<AdminBook[]>("/api/admin/books");
    return data;
  },

  getUsers: async (): Promise<AdminUser[]> => {
    const { data } = await api.get<AdminUser[]>("/api/admin/users");
    return data;
  },

  deleteBook: async (bookId: string): Promise<void> => {
    await api.delete(`/api/admin/books/${bookId}`);
  },

  rebuildEmbeddings: async (bookId?: string): Promise<{ message: string }> => {
    const { data } = await api.post<{ message: string }>(
      `/api/admin/rebuild-embeddings`
    );
    return data;
  },

  rebuildAllEmbeddings: async (): Promise<{ message: string }> => {
    const { data } = await api.post<{ message: string }>(
      "/api/admin/rebuild-embeddings"
    );
    return data;
  },

  updateUserRole: async (
    userId: string,
    role: "student" | "admin"
  ): Promise<AdminUser> => {
    const { data } = await api.patch<AdminUser>(`/api/admin/users/${userId}`, {
      role,
    });
    return data;
  },
};

export default api;
