"use client";

import { useEffect, useState } from "react";
import { useBooks } from "@/hooks/useBooks";
import { BookCard } from "@/components/library/BookCard";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Sparkles,
  BookOpen,
  Brain,
  TrendingUp,
  Award,
  Plus,
  Play,
  ArrowRight,
  Clock,
  CheckCircle,
} from "lucide-react";
import Link from "next/link";
import { motion } from "framer-motion";
import { getCachedUser } from "@/lib/auth";
import { analyticsApi } from "@/lib/api";
import { AnalyticsDashboard } from "@/types";

export default function DashboardPage() {
  const { useBooksQuery, useDeleteBookMutation } = useBooks();
  const { data: books = [], isLoading } = useBooksQuery();
  const deleteMutation = useDeleteBookMutation();
  const user = getCachedUser();

  const [analytics, setAnalytics] = useState<AnalyticsDashboard | null>(null);

  useEffect(() => {
    // Fetch dashboard analytics
    analyticsApi
      .getDashboard(7)
      .then((data) => setAnalytics(data))
      .catch(() => {
        // Fallback simulated data if offline
        setAnalytics({
          totalReadingTimeMinutes: 142,
          booksCompleted: 2,
          questionsAsked: 47,
          averageQuizScore: 82,
          readingStreak: 5,
          dailyReadingData: [],
          bookProgressData: [],
          timeByBook: [],
          weakAreas: [],
          strongAreas: [],
          achievements: [
            { id: "1", title: "Daily Habit", description: "Read for 5 days in a row", icon: "🔥", earnedAt: "", rarity: "common" },
            { id: "2", title: "Quiz Master", description: "Scored 100% on a quiz", icon: "🏆", earnedAt: "", rarity: "rare" },
          ],
          quizScoresByBook: [],
          recentActivity: [
            { id: "1", type: "read", description: "Read page 14-22 of Database Fundamentals", createdAt: new Date().toISOString() },
            { id: "2", type: "quiz", description: "Completed quiz on Transaction Logs: 85%", createdAt: new Date(Date.now() - 3600000).toISOString() },
          ],
        });
      });
  }, []);

  const recentlyRead = books.slice(0, 3);

  return (
    <div className="space-y-8">
      {/* Welcome banner */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 p-6 rounded-2xl bg-gradient-to-r from-brand-600/15 to-violet-600/10 border border-brand-500/20 relative overflow-hidden"
      >
        <div className="absolute -right-10 -bottom-10 w-32 h-32 rounded-full bg-brand-500/10 blur-2xl pointer-events-none" />
        <div className="space-y-1">
          <h1 className="font-outfit font-black text-2xl sm:text-3xl text-white flex items-center gap-2">
            Welcome back, {user?.name ?? "Explorer"}!
            <Sparkles className="w-5 h-5 text-amber-400" />
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            You are on a <span className="text-brand-400 font-bold">{analytics?.readingStreak ?? 0}-day reading streak</span>. Keep it up!
          </p>
        </div>
        <Button asChild size="sm" className="bg-gradient-to-r from-brand-600 to-violet-600 hover:from-brand-500 hover:to-violet-500 text-white font-medium shadow-glow-sm">
          <Link href="/library">
            <Plus className="w-4 h-4 mr-1.5" />
            Study New Book
          </Link>
        </Button>
      </motion.div>

      {/* Analytics Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Reading Streak",
            value: `${analytics?.readingStreak ?? 0} days`,
            icon: Sparkles,
            color: "text-amber-400 bg-amber-500/10",
          },
          {
            label: "Total Study Time",
            value: `${analytics?.totalReadingTimeMinutes ?? 0}m`,
            icon: Clock,
            color: "text-blue-400 bg-blue-500/10",
          },
          {
            label: "Questions Answered",
            value: analytics?.questionsAsked ?? 0,
            icon: Brain,
            color: "text-violet-400 bg-violet-500/10",
          },
          {
            label: "Avg Quiz Score",
            value: `${analytics?.averageQuizScore ?? 0}%`,
            icon: Award,
            color: "text-emerald-400 bg-emerald-500/10",
          },
        ].map((stat, idx) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
          >
            <Card className="p-4 bg-[#11111f]/40 backdrop-blur-xl border border-white/6 hover:border-white/12 transition-all">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${stat.color}`}>
                  <stat.icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{stat.label}</p>
                  <p className="text-lg font-outfit font-bold text-white mt-0.5">{stat.value}</p>
                </div>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recently read list */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-outfit font-bold text-lg text-white">Recently Read</h2>
            <Link href="/library" className="text-xs text-brand-400 hover:text-brand-300 font-bold flex items-center gap-1">
              View Library
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[...Array(2)].map((_, i) => (
                <div key={i} className="h-72 rounded-xl bg-white/4 animate-pulse border border-white/5" />
              ))}
            </div>
          ) : recentlyRead.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {recentlyRead.map((book) => (
                <BookCard
                  key={book.id}
                  book={book}
                  onDelete={(id) => deleteMutation.mutate(id)}
                />
              ))}
            </div>
          ) : (
            <Card className="p-12 text-center border border-dashed border-white/10 bg-white/2 rounded-2xl">
              <p className="text-slate-400 text-sm">No books uploaded yet. Let&apos;s start by adding one!</p>
              <Button asChild size="sm" variant="outline" className="mt-4 bg-white/4 border-white/8 hover:bg-white/8">
                <Link href="/library">Upload PDF</Link>
              </Button>
            </Card>
          )}
        </div>

        {/* Side Panel: Achievements & Activity */}
        <div className="space-y-6">
          {/* Achievements */}
          <div className="space-y-3">
            <h2 className="font-outfit font-bold text-lg text-white">Earned Badges</h2>
            <Card className="p-4 bg-[#11111f]/40 backdrop-blur-xl border border-white/6 space-y-3">
              {analytics?.achievements && analytics.achievements.length > 0 ? (
                analytics.achievements.map((ach) => (
                  <div key={ach.id} className="flex items-center gap-3">
                    <span className="text-2xl">{ach.icon}</span>
                    <div className="min-w-0">
                      <h4 className="font-outfit font-bold text-sm text-white">{ach.title}</h4>
                      <p className="text-[11px] text-slate-400 line-clamp-1">{ach.description}</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500">Read books or pass quizzes to earn badges.</p>
              )}
            </Card>
          </div>

          {/* Recent Study Feed */}
          <div className="space-y-3">
            <h2 className="font-outfit font-bold text-lg text-white">Recent Study Feed</h2>
            <Card className="p-4 bg-[#11111f]/40 backdrop-blur-xl border border-white/6 space-y-3">
              {analytics?.recentActivity && analytics.recentActivity.length > 0 ? (
                analytics.recentActivity.map((act) => (
                  <div key={act.id} className="flex items-start gap-2.5">
                    <CheckCircle className="w-4 h-4 text-brand-400 mt-0.5 flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs text-slate-300 leading-normal">{act.description}</p>
                      <span className="text-[10px] text-slate-500">
                        {new Date(act.createdAt).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500">No study logs yet.</p>
              )}
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
