"use client";

import { ChatMessage as ChatMessageType, Citation } from "@/types";
import { cn } from "@/lib/utils";
import { Sparkles, User, FileText, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";

interface ChatMessageProps {
  message: ChatMessageType;
  onCitationClick?: (citation: Citation) => void;
}

export function ChatMessage({ message, onCitationClick }: ChatMessageProps) {
  const isAssistant = message.role === "assistant";
  const [showCitations, setShowCitations] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn(
        "flex gap-4 p-4 rounded-2xl transition-all duration-200",
        isAssistant
          ? "bg-[#11111f]/40 border border-white/4"
          : "bg-white/4 border border-transparent"
      )}
    >
      {/* Avatar */}
      <div
        className={cn(
          "w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm",
          isAssistant
            ? "bg-gradient-to-br from-brand-500 to-violet-600 text-white"
            : "bg-slate-800 text-slate-300"
        )}
      >
        {isAssistant ? <Sparkles className="w-4 h-4" /> : <User className="w-4 h-4" />}
      </div>

      {/* Content */}
      <div className="flex-1 space-y-3 min-w-0">
        <div className="flex items-center justify-between">
          <span className="font-outfit font-bold text-sm text-white">
            {isAssistant ? "BookBuddy AI" : "You"}
          </span>
          <span className="text-[10px] text-slate-500 font-medium">
            {new Date(message.createdAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        </div>

        {/* Message body */}
        <div className="text-slate-300 text-sm leading-relaxed whitespace-pre-line break-words">
          {message.content}
          {message.isStreaming && (
            <span className="inline-block w-1.5 h-4 ml-1 bg-brand-500 animate-pulse align-middle" />
          )}
        </div>

        {/* Citations */}
        {isAssistant && message.citations && message.citations.length > 0 && (
          <div className="pt-2">
            <button
              onClick={() => setShowCitations(!showCitations)}
              className="flex items-center gap-1 text-[11px] font-bold text-brand-400 hover:text-brand-300 transition-colors uppercase tracking-wider"
            >
              <FileText className="w-3.5 h-3.5" />
              Sources ({message.citations.length})
              {showCitations ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>

            <AnimatePresence>
              {showCitations && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden mt-2 space-y-2"
                >
                  {message.citations.map((cite, idx) => (
                    <div
                      key={cite.id || idx}
                      onClick={() => onCitationClick?.(cite)}
                      className={cn(
                        "p-3 rounded-xl bg-white/3 border border-white/5 hover:border-brand-500/30 hover:bg-white/5 transition-all duration-200 cursor-pointer text-left block"
                      )}
                    >
                      <div className="flex justify-between items-center text-xs font-semibold text-white mb-1.5">
                        <span className="truncate max-w-[200px]">{cite.bookTitle}</span>
                        <span className="text-[10px] bg-brand-500/20 text-brand-400 px-1.5 py-0.5 rounded">
                          Page {cite.page}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 line-clamp-2 italic">
                        &ldquo;{cite.chunk}&rdquo;
                      </p>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </motion.div>
  );
}
