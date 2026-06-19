"use client";

import { BookWithProgress } from "@/types";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BookOpen, MessageSquare, Brain, Trash2, Calendar, FileText } from "lucide-react";
import Link from "next/link";
import { motion } from "framer-motion";

interface BookCardProps {
  book: BookWithProgress;
  onDelete: (id: string) => void;
}

export function BookCard({ book, onDelete }: BookCardProps) {
  const progressPercent = book.progress?.percentage ?? 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      whileHover={{ y: -4 }}
      className="h-full"
    >
      <Card className="flex flex-col h-full bg-[#11111f]/40 backdrop-blur-xl border border-white/6 overflow-hidden hover:border-brand-500/30 transition-all duration-300 group">
        {/* Book Cover Visual */}
        <div
          className="relative h-44 w-full flex flex-col justify-end p-4 transition-all duration-500 overflow-hidden"
          style={{
            background: book.coverGradient || `linear-gradient(135deg, ${book.coverColor || "#3b82f6"}, #1e1b4b)`,
          }}
        >
          {/* Decorative Pattern overlay */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:14px_24px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0f] via-transparent to-transparent opacity-80" />

          <div className="relative z-10 space-y-1.5">
            <Badge className="bg-white/10 backdrop-blur-md text-white border-none text-[10px] uppercase font-bold tracking-wider">
              {book.category}
            </Badge>
            <h3 className="font-outfit font-bold text-white text-lg leading-tight line-clamp-2 drop-shadow-md">
              {book.title}
            </h3>
            <p className="text-xs text-slate-200/80 line-clamp-1 drop-shadow-sm">
              by {book.author}
            </p>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 p-4 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            {/* Progress */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-slate-400 font-medium">Reading Progress</span>
                <span className="text-brand-400 font-bold">{progressPercent}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-white/5 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPercent}%` }}
                  transition={{ duration: 0.5 }}
                  className="h-full bg-gradient-to-r from-brand-500 to-violet-500 rounded-full"
                />
              </div>
            </div>

            {/* Meta Info */}
            <div className="grid grid-cols-2 gap-2 text-xs text-slate-400 pt-1">
              <div className="flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-slate-500" />
                <span>{book.totalPages} pages</span>
              </div>
              <div className="flex items-center gap-1.5 justify-end">
                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                <span>{new Date(book.uploadedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-2 pt-2 border-t border-white/6">
            <div className="grid grid-cols-2 gap-2">
              <Button asChild size="sm" variant="outline" className="w-full text-xs gap-1.5 h-9 bg-white/4 hover:bg-white/8 text-slate-200">
                <Link href={`/reader/${book.id}`}>
                  <BookOpen className="w-3.5 h-3.5 text-brand-400" />
                  Read
                </Link>
              </Button>
              <Button asChild size="sm" variant="outline" className="w-full text-xs gap-1.5 h-9 bg-white/4 hover:bg-white/8 text-slate-200">
                <Link href={`/chat?bookId=${book.id}`}>
                  <MessageSquare className="w-3.5 h-3.5 text-violet-400" />
                  AI Chat
                </Link>
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Button asChild size="sm" className="flex-1 text-xs gap-1.5 h-9 bg-gradient-to-r from-brand-600 to-violet-600 hover:from-brand-500 hover:to-violet-500 text-white font-medium shadow-glow-sm">
                <Link href={`/quiz?bookId=${book.id}`}>
                  <Brain className="w-3.5 h-3.5" />
                  Quiz Engine
                </Link>
              </Button>
              <Button
                onClick={() => onDelete(book.id)}
                size="sm"
                variant="ghost"
                className="h-9 w-9 p-0 text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                title="Delete book"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}
