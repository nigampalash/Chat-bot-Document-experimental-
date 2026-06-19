"use client";

import { useState, useEffect, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useBooks } from "@/hooks/useBooks";
import { useChat } from "@/hooks/useChat";
import { ChatMessage } from "@/components/chat/ChatMessage";
import { ModeSelector } from "@/components/chat/ModeSelector";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  MessageSquare,
  Plus,
  Send,
  Loader2,
  Trash2,
  Sparkles,
  BookOpen,
  ChevronRight,
  BrainCircuit,
} from "lucide-react";
import { ChatMode, ChatMessage as ChatMessageType, Book } from "@/types";
import toast from "react-hot-toast";

export default function FullChatPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialBookId = searchParams.get("bookId");

  const { useBooksQuery } = useBooks();
  const { data: books = [] } = useBooksQuery();

  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [selectedBooks, setSelectedBooks] = useState<string[]>([]);
  const [selectedMode, setSelectedMode] = useState<ChatMode>("simple");
  const [messages, setMessages] = useState<ChatMessageType[]>([]);
  const [question, setQuestion] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const {
    useSessionsQuery,
    useMessagesQuery,
    useCreateSessionMutation,
    useDeleteSessionMutation,
    useAskMutation,
  } = useChat();

  const { data: sessions = [], isLoading: sessionsLoading } = useSessionsQuery();
  const createSessionMutation = useCreateSessionMutation();
  const deleteSessionMutation = useDeleteSessionMutation();
  const askMutation = useAskMutation();

  const { data: fetchedMessages = [] } = useMessagesQuery(activeSessionId || undefined);

  useEffect(() => {
    if (fetchedMessages.length > 0 && activeSessionId) {
      setMessages(fetchedMessages);
    }
  }, [fetchedMessages, activeSessionId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Handle pre-selected book from URL query params
  useEffect(() => {
    if (initialBookId && books.length > 0) {
      const found = books.find((b) => b.id === initialBookId);
      if (found) {
        setSelectedBooks([initialBookId]);
        // Auto trigger session creation
        handleStartNewSession([initialBookId]);
      }
    }
  }, [initialBookId, books]);

  const handleStartNewSession = async (bookIdsOverride?: string[]) => {
    const idsToUse = bookIdsOverride || selectedBooks;
    if (idsToUse.length === 0) {
      toast.error("Please select at least one book to discuss!");
      return;
    }

    try {
      const titles = books
        .filter((b) => idsToUse.includes(b.id))
        .map((b) => b.title)
        .join(", ");
      const sess = await createSessionMutation.mutateAsync({
        title: `Discussion: ${titles.slice(0, 30)}...`,
        bookIds: idsToUse,
        mode: selectedMode,
      });
      setActiveSessionId(sess.id);
      setMessages([]);
      toast.success("New study session initialized");
    } catch {
      toast.error("Failed to start study session");
    }
  };

  const handleSendQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question || !activeSessionId) return;

    const userMsg: ChatMessageType = {
      id: Math.random().toString(),
      sessionId: activeSessionId,
      role: "user",
      content: question,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    const currentQ = question;
    setQuestion("");
    setChatLoading(true);

    try {
      const activeSession = sessions.find((s) => s.id === activeSessionId);
      const res = await askMutation.mutateAsync({
        question: currentQ,
        bookIds: activeSession?.bookIds || [],
        mode: selectedMode,
        sessionId: activeSessionId,
      });

      const assistantMsg: ChatMessageType = {
        id: res.messageId,
        sessionId: res.sessionId,
        role: "assistant",
        content: res.answer,
        citations: res.citations,
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      toast.error("Failed to get answer");
    } finally {
      setChatLoading(false);
    }
  };

  const handleBookToggle = (bookId: string) => {
    if (selectedBooks.includes(bookId)) {
      setSelectedBooks((prev) => prev.filter((id) => id !== bookId));
    } else {
      setSelectedBooks((prev) => [...prev, bookId]);
    }
  };

  return (
    <div className="h-[calc(100vh-100px)] grid grid-cols-1 md:grid-cols-4 gap-4">
      {/* Sessions Sidebar */}
      <Card className="hidden md:flex flex-col h-full bg-[#11111f]/40 backdrop-blur-xl border border-white/6 p-4 space-y-4 overflow-hidden">
        <div className="flex justify-between items-center">
          <h3 className="font-outfit font-bold text-sm text-white">Study Sessions</h3>
          <Button
            onClick={() => setActiveSessionId(null)}
            size="sm"
            variant="ghost"
            className="h-8 w-8 p-0"
            title="New Chat Session"
          >
            <Plus className="w-4 h-4 text-brand-400" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 scrollbar-thin">
          {sessionsLoading ? (
            <div className="space-y-2">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-12 bg-white/4 animate-pulse rounded-lg" />
              ))}
            </div>
          ) : sessions.length > 0 ? (
            sessions.map((sess) => {
              const active = activeSessionId === sess.id;
              return (
                <div
                  key={sess.id}
                  onClick={() => setActiveSessionId(sess.id)}
                  className={`w-full text-left p-3 rounded-xl border flex justify-between items-center group cursor-pointer transition-all duration-200 ${
                    active
                      ? "bg-brand-500/10 border-brand-500/20 text-brand-300"
                      : "bg-white/4 border-white/6 text-slate-400 hover:text-slate-200 hover:bg-white/6"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold truncate text-white">{sess.title}</p>
                    <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">
                      {sess.mode} mode
                    </span>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteSessionMutation.mutate(sess.id);
                      if (activeSessionId === sess.id) setActiveSessionId(null);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 text-slate-500 hover:text-red-400 transition-all rounded hover:bg-red-500/10 ml-2"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          ) : (
            <p className="text-[11px] text-slate-500 text-center py-8">No past sessions found.</p>
          )}
        </div>
      </Card>

      {/* Chat Conversation Feeds */}
      <Card className="md:col-span-3 flex flex-col h-full bg-[#0e0e18]/80 backdrop-blur-xl border border-white/6 overflow-hidden">
        {activeSessionId ? (
          <>
            {/* Header controls */}
            <div className="p-4 border-b border-white/6 bg-white/2 space-y-3">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="font-outfit font-bold text-sm text-white flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-brand-400" />
                    BookBuddy AI Conversation
                  </h2>
                </div>
              </div>
              <ModeSelector selectedMode={selectedMode} onChange={setSelectedMode} />
            </div>

            {/* Message Feed */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
              {messages.length > 0 ? (
                messages.map((msg) => (
                  <ChatMessage key={msg.id} message={msg} />
                ))
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-2">
                  <BrainCircuit className="w-10 h-10 text-brand-500 animate-bounce" />
                  <h3 className="font-outfit font-bold text-white text-sm">Ask your first question</h3>
                  <p className="text-xs text-slate-500 max-w-xs leading-relaxed">
                    AI tutor is ready. Ask to summarize chapters, compare ideas, or clarify definitions.
                  </p>
                </div>
              )}
              {chatLoading && (
                <div className="flex gap-4 p-4 rounded-2xl bg-[#11111f]/40 border border-white/4">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 text-white flex items-center justify-center flex-shrink-0">
                    <Sparkles className="w-4 h-4 animate-spin" />
                  </div>
                  <div className="flex-1 space-y-2">
                    <div className="w-24 h-4 bg-white/5 rounded animate-pulse" />
                    <div className="w-full h-8 bg-white/5 rounded animate-pulse" />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Bar */}
            <form onSubmit={handleSendQuestion} className="p-4 border-t border-white/6 bg-white/2 flex gap-2">
              <Input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask about your selected textbooks..."
                className="bg-white/4 border-white/8 text-white placeholder-slate-500 focus:border-brand-500/50 flex-1"
              />
              <Button
                type="submit"
                disabled={!question || chatLoading}
                className="bg-gradient-to-r from-brand-600 to-violet-600 hover:from-brand-500 hover:to-violet-500 text-white font-medium shadow-glow h-10 w-10 p-0"
              >
                <Send className="w-4 h-4" />
              </Button>
            </form>
          </>
        ) : (
          /* Book Setup/Selector display */
          <div className="flex-1 flex flex-col items-center justify-center p-6 max-w-lg mx-auto text-center space-y-6">
            <div className="p-4 bg-brand-500/10 rounded-2xl border border-brand-500/20 text-brand-400">
              <BookOpen className="w-10 h-10" />
            </div>

            <div className="space-y-2">
              <h2 className="font-outfit font-black text-xl text-white">Select Study Material</h2>
              <p className="text-xs text-slate-400 max-w-sm">
                Choose one or multiple books from your library to start a scoping chat discussion.
              </p>
            </div>

            {/* Books selection block */}
            <div className="w-full text-left space-y-2 max-h-44 overflow-y-auto border border-white/6 rounded-xl p-3 bg-white/2 scrollbar-thin">
              {books.length > 0 ? (
                books.map((b) => {
                  const selected = selectedBooks.includes(b.id);
                  return (
                    <button
                      key={b.id}
                      onClick={() => handleBookToggle(b.id)}
                      className={`w-full flex items-center justify-between p-2.5 rounded-lg text-xs font-semibold border transition-all ${
                        selected
                          ? "bg-brand-500/10 border-brand-500/30 text-brand-300"
                          : "bg-white/4 border-white/4 text-slate-400 hover:bg-white/6 hover:text-white"
                      }`}
                    >
                      <span className="truncate max-w-[280px]">{b.title}</span>
                      <span className="text-[10px] text-slate-500">{b.category}</span>
                    </button>
                  );
                })
              ) : (
                <p className="text-xs text-slate-500 text-center py-6">No books in library. Upload a PDF first.</p>
              )}
            </div>

            {/* Mode selection block */}
            <div className="w-full space-y-2">
              <p className="text-[10px] uppercase font-bold tracking-wider text-slate-500 text-left">Choose AI Assistant Mode</p>
              <ModeSelector selectedMode={selectedMode} onChange={setSelectedMode} />
            </div>

            <Button
              onClick={() => handleStartNewSession()}
              disabled={selectedBooks.length === 0}
              className="w-full bg-gradient-to-r from-brand-600 to-violet-600 hover:from-brand-500 hover:to-violet-500 text-white font-semibold shadow-glow h-11"
            >
              Start Session
              <ChevronRight className="ml-1.5 w-4 h-4" />
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
