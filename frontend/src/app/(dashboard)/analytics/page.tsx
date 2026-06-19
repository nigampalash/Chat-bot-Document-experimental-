"use client";

import { useEffect, useState } from "react";
import { analyticsApi } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  BarChart3,
  TrendingUp,
  Brain,
  Clock,
  Sparkles,
  BookOpen,
  Award,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from "recharts";
import { AnalyticsDashboard } from "@/types";
import toast from "react-hot-toast";

const COLORS = ["#6366f1", "#8b5cf6", "#a78bfa", "#f43f5e", "#10b981", "#f59e0b"];

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsApi
      .getDashboard(30)
      .then((res) => {
        setData(res);
      })
      .catch(() => {
        // Mock data to prevent crash if backend offline
        setData({
          totalReadingTimeMinutes: 384,
          booksCompleted: 4,
          questionsAsked: 112,
          averageQuizScore: 78,
          readingStreak: 6,
          dailyReadingData: [
            { date: "Mon", minutes: 30, pagesRead: 10 },
            { date: "Tue", minutes: 45, pagesRead: 15 },
            { date: "Wed", minutes: 20, pagesRead: 8 },
            { date: "Thu", minutes: 60, pagesRead: 20 },
            { date: "Fri", minutes: 15, pagesRead: 5 },
            { date: "Sat", minutes: 90, pagesRead: 35 },
            { date: "Sun", minutes: 50, pagesRead: 18 },
          ],
          bookProgressData: [
            { bookId: "1", bookTitle: "Intro to Algorithms", progress: 65, pagesRead: 130, totalPages: 200 },
            { bookId: "2", bookTitle: "Designing Data Systems", progress: 40, pagesRead: 80, totalPages: 200 },
            { bookId: "3", bookTitle: "Clean Code", progress: 90, pagesRead: 180, totalPages: 200 },
          ],
          timeByBook: [
            { bookId: "1", bookTitle: "Algorithms", minutes: 150, color: "#6366f1" },
            { bookId: "2", bookTitle: "Data Systems", minutes: 124, color: "#8b5cf6" },
            { bookId: "3", bookTitle: "Clean Code", minutes: 110, color: "#a78bfa" },
          ],
          weakAreas: [
            { topic: "Red-Black Trees", score: 45, questionsAttempted: 12 },
            { topic: "Isolation Levels", score: 55, questionsAttempted: 10 },
          ],
          strongAreas: [
            { topic: "Big-O Notation", score: 95, questionsAttempted: 15 },
            { topic: "Normal Forms", score: 88, questionsAttempted: 8 },
          ],
          achievements: [],
          quizScoresByBook: [],
          recentActivity: [],
        });
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="h-[calc(100vh-120px)] flex flex-col items-center justify-center space-y-4">
        <div className="w-8 h-8 rounded-full border-2 border-brand-500 border-t-transparent animate-spin" />
        <p className="text-sm text-slate-400">Compiling your comprehensive study metrics...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-outfit font-black text-2xl sm:text-3xl text-white flex items-center gap-2">
          <BarChart3 className="w-7 h-7 text-brand-400" />
          Analytics Dashboard
        </h1>
        <p className="text-xs sm:text-sm text-slate-400">
          Track study habits, quiz performance trends, and knowledge mastery levels.
        </p>
      </div>

      {/* Grid stats overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Study Streak", value: `${data.readingStreak} Days`, icon: Sparkles, color: "text-amber-400" },
          { label: "Total Reading", value: `${data.totalReadingTimeMinutes} Mins`, icon: Clock, color: "text-blue-400" },
          { label: "Queries Asked", value: data.questionsAsked, icon: Brain, color: "text-violet-400" },
          { label: "Avg Quiz Score", value: `${data.averageQuizScore}%`, icon: Award, color: "text-emerald-400" },
        ].map((stat) => (
          <Card key={stat.label} className="p-4 bg-[#11111f]/40 border-white/6">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">{stat.label}</span>
                <p className="text-xl font-outfit font-black text-white mt-1">{stat.value}</p>
              </div>
              <stat.icon className={`w-5 h-5 ${stat.color}`} />
            </div>
          </Card>
        ))}
      </div>

      {/* Charts section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Study Activity */}
        <Card className="lg:col-span-2 p-5 bg-[#11111f]/40 border-white/6 space-y-4">
          <h3 className="font-outfit font-bold text-sm text-white">Daily Reading Trend</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.dailyReadingData}>
                <defs>
                  <linearGradient id="colorMinutes" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="minutes" stroke="#6366f1" fillOpacity={1} fill="url(#colorMinutes)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Time breakdown by book */}
        <Card className="p-5 bg-[#11111f]/40 border-white/6 space-y-4">
          <h3 className="font-outfit font-bold text-sm text-white">Time Distribution</h3>
          <div className="h-64 flex justify-center items-center">
            {data.timeByBook.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.timeByBook}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="minutes"
                    nameKey="bookTitle"
                  >
                    {data.timeByBook.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-xs text-slate-500">No data available</p>
            )}
          </div>
        </Card>
      </div>

      {/* Weak & Strong areas lists */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Strong Areas */}
        <Card className="p-5 bg-[#11111f]/40 border-white/6 space-y-4">
          <h3 className="font-outfit font-bold text-sm text-emerald-400 flex items-center gap-1.5">
            <Award className="w-4 h-4" />
            Top Mastery Areas
          </h3>
          <div className="space-y-3">
            {data.strongAreas.length > 0 ? (
              data.strongAreas.map((area) => (
                <div key={area.topic} className="flex justify-between items-center p-2.5 rounded-lg bg-white/2 border border-white/4">
                  <span className="text-xs font-semibold text-white">{area.topic}</span>
                  <Badge className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold">
                    {area.score}%
                  </Badge>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500">Practice quizzes to map your mastery strengths.</p>
            )}
          </div>
        </Card>

        {/* Weak Areas */}
        <Card className="p-5 bg-[#11111f]/40 border-white/6 space-y-4">
          <h3 className="font-outfit font-bold text-sm text-red-400 flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4" />
            Areas Needing Practice
          </h3>
          <div className="space-y-3">
            {data.weakAreas.length > 0 ? (
              data.weakAreas.map((area) => (
                <div key={area.topic} className="flex justify-between items-center p-2.5 rounded-lg bg-white/2 border border-white/4">
                  <span className="text-xs font-semibold text-white">{area.topic}</span>
                  <Badge className="bg-red-500/20 text-red-400 border border-red-500/20 text-[10px] font-bold">
                    {area.score}%
                  </Badge>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500">Complete tests to identify comprehension gaps.</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
