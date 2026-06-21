"use client";

import { useEffect, useState, useRef } from "react";
import { useParams } from "next/navigation";
import { useBooks } from "@/hooks/useBooks";
import { useChat } from "@/hooks/useChat";
import { booksApi } from "@/lib/api";
import { ChatMessage } from "@/components/chat/ChatMessage";
import { ModeSelector } from "@/components/chat/ModeSelector";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  ChevronLeft,
  ChevronRight,
  Bookmark,
  Send,
  Loader2,
  Sparkles,
  Search,
  Maximize2,
  Minimize2,
  Maximize,
} from "lucide-react";
import { ChatMode, ChatMessage as ChatMessageType, Citation } from "@/types";
import toast from "react-hot-toast";

export default function ReaderPage() {
  const { bookId } = useParams() as { bookId: string };
  const { useBookQuery, useUpdateProgressMutation } = useBooks();
  const { data: book, isLoading: bookLoading } = useBookQuery(bookId);
  const updateProgressMutation = useUpdateProgressMutation();

  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(100);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMode, setSelectedMode] = useState<ChatMode>("simple");
  const [messages, setMessages] = useState<ChatMessageType[]>([]);
  const [pdfUrl, setPdfUrl] = useState("");
  const [question, setQuestion] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | undefined>(undefined);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { useAskMutation, useMessagesQuery, useCreateSessionMutation } = useChat(sessionId);
  const askMutation = useAskMutation();
  const createSessionMutation = useCreateSessionMutation();

  // Load PDF URL on client to ensure token is available
  useEffect(() => {
    if (bookId) {
      setPdfUrl(booksApi.getFileUrl(bookId));
    }
  }, [bookId]);

  // Load chat session on mount
  useEffect(() => {
    if (book) {
      setCurrentPage(book.progress?.currentPage ?? 1);
      // Create session scoped to this book
      createSessionMutation.mutateAsync({
        title: `Study Session: ${book.title}`,
        bookIds: [bookId],
        mode: selectedMode,
      }).then((sess) => {
        setSessionId(sess.id);
      });
    }
  }, [book]);

  // Fetch messages if session exists
  const { data: fetchedMessages = [] } = useMessagesQuery(sessionId);

  useEffect(() => {
    if (fetchedMessages.length > 0) {
      setMessages(fetchedMessages);
    }
  }, [fetchedMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handlePrevPage = () => {
    if (currentPage > 1) {
      const nextPage = currentPage - 1;
      setCurrentPage(nextPage);
      updateProgressMutation.mutate({ bookId, currentPage: nextPage });
    }
  };

  const handleNextPage = () => {
    if (book && currentPage < book.totalPages) {
      const nextPage = currentPage + 1;
      setCurrentPage(nextPage);
      updateProgressMutation.mutate({ bookId, currentPage: nextPage });
    }
  };

  const handleBookmark = async () => {
    try {
      await booksApi.addBookmark(bookId, currentPage, `Self-bookmark at page ${currentPage}`);
      toast.success("Bookmark added!");
    } catch {
      toast.error("Failed to add bookmark");
    }
  };

  const handleSendQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question || !sessionId) return;

    const userMsg: ChatMessageType = {
      id: Math.random().toString(),
      sessionId,
      role: "user",
      content: question,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    const currentQ = question;
    setQuestion("");
    setChatLoading(true);

    try {
      const res = await askMutation.mutateAsync({
        question: currentQ,
        bookIds: [bookId],
        mode: selectedMode,
        sessionId,
        pageContext: currentPage,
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

  const handleCitationClick = (citation: Citation) => {
    if (citation.page) {
      setCurrentPage(citation.page);
      updateProgressMutation.mutate({ bookId, currentPage: citation.page });
      toast.success(`Jumped to Page ${citation.page} reference`);
    }
  };

  if (bookLoading) {
    return (
      <div className="h-[calc(100vh-120px)] flex flex-col items-center justify-center space-y-4">
        <Loader2 className="w-10 h-10 text-brand-500 animate-spin" />
        <p className="text-sm text-slate-400">Loading reader & documents...</p>
      </div>
    );
  }

  if (!book) {
    return (
      <div className="h-[calc(100vh-120px)] flex flex-col items-center justify-center text-center">
        <p className="text-slate-400">Book could not be found.</p>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-100px)] grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* LEFT PANEL: PDF Viewer */}
      <Card className="flex flex-col h-full bg-[#11111f]/40 backdrop-blur-xl border border-white/6 overflow-hidden">
        {/* PDF Reader Controls */}
        <div className="h-14 border-b border-white/6 px-4 flex items-center justify-between bg-white/2">
          <div className="flex items-center gap-2">
            <Button
              onClick={handlePrevPage}
              disabled={currentPage <= 1}
              size="sm"
              variant="ghost"
              className="h-8 w-8 p-0"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-xs font-semibold text-slate-300">
              Page {currentPage} of {book.totalPages}
            </span>
            <Button
              onClick={handleNextPage}
              disabled={currentPage >= book.totalPages}
              size="sm"
              variant="ghost"
              className="h-8 w-8 p-0"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              onClick={handleBookmark}
              size="sm"
              variant="ghost"
              className="h-8 w-8 p-0 text-brand-400 hover:text-brand-300"
              title="Bookmark page"
            >
              <Bookmark className="w-4 h-4 fill-current" />
            </Button>
          </div>
        </div>

        {/* PDF Document Render */}
        <div className="flex-1 bg-slate-950 relative">
          {pdfUrl && (
            <iframe
              src={`${pdfUrl}#page=${currentPage}`}
              className="w-full h-full border-none"
              title={book.title}
            />
          )}
        </div>
      </Card>

      {/* RIGHT PANEL: AI Tutor Scoped Chat */}
      <Card className="flex flex-col h-full bg-[#0e0e18]/80 backdrop-blur-xl border border-white/6 overflow-hidden relative">
        <div className="p-4 border-b border-white/6 bg-white/2 space-y-3">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="font-outfit font-bold text-sm text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-brand-400" />
                BookBuddy AI Chat
              </h2>
              <p className="text-[10px] text-slate-500 font-medium uppercase tracking-wider mt-0.5">
                Current context: Page {currentPage}
              </p>
            </div>
          </div>
          {/* AI Persona selectors */}
          <ModeSelector selectedMode={selectedMode} onChange={setSelectedMode} />
        </div>

        {/* Message Feed */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
          {messages.length > 0 ? (
            messages.map((msg) => (
              <ChatMessage
                key={msg.id}
                message={msg}
                onCitationClick={handleCitationClick}
              />
            ))
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-2">
              <Sparkles className="w-10 h-10 text-brand-500 animate-pulse" />
              <h3 className="font-outfit font-bold text-white text-sm">Ask anything about this page</h3>
              <p className="text-xs text-slate-500 max-w-xs leading-relaxed">
                BookBuddy AI is ready to explain key concepts on page {currentPage} or the entire document. Try switching modes above!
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
            placeholder={`Ask a question about page ${currentPage}...`}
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
      </Card>
    </div>
  );
}
