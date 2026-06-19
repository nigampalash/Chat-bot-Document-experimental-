"use client";

import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import {
  Sparkles,
  BookOpen,
  Brain,
  MessageSquare,
  FileText,
  Shield,
  Zap,
  CheckCircle,
  ArrowRight,
  TrendingUp,
  Cpu,
  Clock,
  Star,
} from "lucide-react";
import Link from "next/link";

const features = [
  {
    icon: MessageSquare,
    title: "Interact with Any Book",
    desc: "Have a real-time dialog with your PDF books. Ask questions, seek clarifications, and find pages instantly using semantic AI search.",
    color: "text-blue-400 bg-blue-500/10",
  },
  {
    icon: Brain,
    title: "AI Quiz Engine",
    desc: "Test your comprehension with customized quizzes generated directly from the content. Choose difficulty levels and question formats.",
    color: "text-brand-400 bg-brand-500/10",
  },
  {
    icon: Zap,
    title: "3D Flashcards",
    desc: "Convert text concepts into active recall study decks. Leverage spaced repetition concepts to memorize key facts with ease.",
    color: "text-amber-400 bg-amber-500/10",
  },
  {
    icon: FileText,
    title: "Revision Notes",
    desc: "Generate structured summaries, detailed study guide sheets, bullet point summaries, or concept maps in a single click.",
    color: "text-violet-400 bg-violet-500/10",
  },
  {
    icon: TrendingUp,
    title: "Analytics Tracking",
    desc: "Track reading progress, daily habits, quiz score performance, time spent per book, and claim study achievement milestones.",
    color: "text-emerald-400 bg-emerald-500/10",
  },
  {
    icon: Cpu,
    title: "Deep RAG Pipeline",
    desc: "Advanced Retrieval-Augmented Generation processes and embeds documents, meaning zero hallucinations and high-fidelity references.",
    color: "text-rose-400 bg-rose-500/10",
  },
];

const steps = [
  {
    num: "01",
    title: "Upload PDF",
    desc: "Upload textbook chapter, research report, or manual up to 50MB.",
  },
  {
    num: "02",
    title: "AI Analysis",
    desc: "Our high-speed pipeline extracts context and builds a vector index.",
  },
  {
    num: "03",
    title: "Interactive Study",
    desc: "Read, chat, quiz, write notes, and analyze stats via a unified hub.",
  },
];

export default function LandingPage() {
  return (
    <div className="bg-[#0a0a0f] text-slate-100 min-h-screen relative overflow-hidden bg-noise hero-bg">
      <Navbar />

      {/* Decorative Orbs */}
      <div className="orb-1 top-[10%] left-[-10%]" />
      <div className="orb-2 top-[40%] right-[-10%]" />
      <div className="orb-3 bottom-[10%] left-[20%]" />

      {/* HERO SECTION */}
      <section className="relative pt-32 pb-20 sm:pt-40 sm:pb-28 lg:pt-48 lg:pb-36 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-6 max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <Badge className="bg-brand-500/15 text-brand-300 border border-brand-500/30 px-3 py-1 text-xs font-semibold rounded-full mb-4">
              <Sparkles className="w-3.5 h-3.5 mr-1 text-brand-400 inline" />
              Introducing BookBuddy AI 2.0
            </Badge>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="font-outfit font-black text-4xl sm:text-6xl lg:text-7xl text-white tracking-tight leading-tight sm:leading-none"
          >
            Transform Books Into <br className="hidden sm:inline" />
            <span className="gradient-text">Interactive Minds</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-slate-400 text-base sm:text-xl max-w-2xl mx-auto font-medium"
          >
            Upload any textbook or PDF and learn faster with an AI reading tutor, customized quizzes, 3D flashcards, and automated revision notes.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4"
          >
            <Button asChild size="lg" className="w-full sm:w-auto bg-gradient-to-r from-brand-600 to-violet-600 hover:from-brand-500 hover:to-violet-500 text-white font-semibold shadow-glow px-8 h-12">
              <Link href="/register">
                Start Learning Free
                <ArrowRight className="ml-2 w-4 h-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="w-full sm:w-auto bg-white/4 border-white/10 hover:bg-white/8 hover:border-white/20 text-slate-200 px-8 h-12">
              <a href="#features">See How It Works</a>
            </Button>
          </motion.div>
        </div>
      </section>

      {/* FEATURES SECTION */}
      <section id="features" className="py-20 sm:py-28 relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-white/6">
        <div className="text-center space-y-4 mb-16">
          <Badge className="bg-violet-500/10 text-violet-300 border-none font-semibold">FEATURES</Badge>
          <h2 className="font-outfit font-black text-3xl sm:text-4xl text-white">
            Everything You Need To Master Material
          </h2>
          <p className="text-slate-400 text-sm sm:text-base max-w-xl mx-auto">
            BookBuddy combines a high-fidelity PDF reader with a suite of AI active recall study tools.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feat, idx) => (
            <motion.div
              key={feat.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: idx * 0.1 }}
            >
              <Card className="p-6 bg-[#0f0f1b]/60 backdrop-blur-xl border-white/6 hover:border-brand-500/30 transition-all duration-300 h-full flex flex-col justify-between group">
                <div className="space-y-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${feat.color}`}>
                    <feat.icon className="w-6 h-6" />
                  </div>
                  <h3 className="font-outfit font-bold text-white text-lg group-hover:text-brand-400 transition-colors">
                    {feat.title}
                  </h3>
                  <p className="text-slate-400 text-sm leading-relaxed">
                    {feat.desc}
                  </p>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS SECTION */}
      <section id="how-it-works" className="py-20 sm:py-28 bg-[#0f0f1b]/40 backdrop-blur-xl border-t border-white/6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 mb-16">
            <Badge className="bg-emerald-500/10 text-emerald-300 border-none font-semibold">WORKFLOW</Badge>
            <h2 className="font-outfit font-black text-3xl sm:text-4xl text-white">
              Three Simple Steps
            </h2>
            <p className="text-slate-400 text-sm sm:text-base max-w-xl mx-auto">
              Going from raw PDF chapters to an interactive study engine takes less than a minute.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            {/* Visual connector lines */}
            <div className="hidden md:block absolute top-12 left-1/4 right-1/4 h-0.5 bg-gradient-to-r from-brand-500/20 to-violet-500/20 z-0" />

            {steps.map((step, idx) => (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.2 }}
                className="flex flex-col items-center text-center space-y-4 relative z-10"
              >
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#1b1b2f] to-[#121220] border border-white/8 flex items-center justify-center shadow-lg">
                  <span className="font-outfit font-black text-brand-400 text-xl">{step.num}</span>
                </div>
                <h3 className="font-outfit font-bold text-white text-lg">{step.title}</h3>
                <p className="text-slate-400 text-sm max-w-xs">{step.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING SECTION */}
      <section id="pricing" className="py-20 sm:py-28 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-white/6">
        <div className="text-center space-y-4 mb-16">
          <Badge className="bg-amber-500/10 text-amber-300 border-none font-semibold">PRICING</Badge>
          <h2 className="font-outfit font-black text-3xl sm:text-4xl text-white">
            Plans For Every Learner
          </h2>
          <p className="text-slate-400 text-sm sm:text-base max-w-xl mx-auto">
            Get started for free and upgrade as you upload more textbooks.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {/* Free plan */}
          <Card className="p-8 bg-[#0f0f1b]/60 backdrop-blur-xl border-white/6 flex flex-col justify-between space-y-8 hover:border-white/12 transition-all">
            <div className="space-y-4">
              <div>
                <h3 className="font-outfit font-bold text-slate-300 text-xl">Free Companion</h3>
                <p className="text-xs text-slate-500">Perfect for quick reading sessions</p>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="font-outfit font-black text-white text-4xl">$0</span>
                <span className="text-xs text-slate-400">/ forever</span>
              </div>
              <ul className="space-y-3 text-sm text-slate-300">
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-brand-400 flex-shrink-0" />
                  Upload up to 3 books (PDF format)
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-brand-400 flex-shrink-0" />
                  Up to 15 pages per document
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-brand-400 flex-shrink-0" />
                  Feynman & Gen-Z chat modes
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-brand-400 flex-shrink-0" />
                  Basic study flashcards
                </li>
              </ul>
            </div>
            <Button asChild variant="outline" className="w-full bg-white/4 border-white/10 hover:bg-white/8 text-slate-200">
              <Link href="/register">Sign Up Free</Link>
            </Button>
          </Card>

          {/* Pro plan */}
          <Card className="p-8 bg-[#111124]/70 backdrop-blur-xl border-brand-500/40 flex flex-col justify-between space-y-8 relative overflow-hidden shadow-glow-sm hover:border-brand-500 transition-all">
            <div className="absolute top-0 right-0 bg-brand-500 text-white font-bold text-[9px] uppercase tracking-wider py-1 px-4 rounded-bl-xl">
              POPULAR
            </div>
            <div className="space-y-4">
              <div>
                <h3 className="font-outfit font-bold text-white text-xl flex items-center gap-1.5">
                  Pro Student
                  <Sparkles className="w-4 h-4 text-amber-400" />
                </h3>
                <p className="text-xs text-slate-400">For students managing heavy course loads</p>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="font-outfit font-black text-white text-4xl">$9</span>
                <span className="text-xs text-slate-400">/ month</span>
              </div>
              <ul className="space-y-3 text-sm text-slate-300">
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-brand-400 flex-shrink-0" />
                  Unlimited book uploads
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-brand-400 flex-shrink-0" />
                  Up to 500 pages per document
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-brand-400 flex-shrink-0" />
                  All 5 AI Persona modes enabled
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-brand-400 flex-shrink-0" />
                  Advanced Quiz generation & Analytics
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-brand-400 flex-shrink-0" />
                  One-click Revision notes summaries
                </li>
              </ul>
            </div>
            <Button asChild className="w-full bg-gradient-to-r from-brand-600 to-violet-600 hover:from-brand-500 hover:to-violet-500 text-white font-medium shadow-glow">
              <Link href="/register">Start Pro Free Trial</Link>
            </Button>
          </Card>
        </div>
      </section>

      {/* TESTIMONIALS SECTION */}
      <section id="testimonials" className="py-20 sm:py-28 bg-[#0f0f1b]/40 backdrop-blur-xl border-t border-white/6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 mb-16">
            <Badge className="bg-violet-500/10 text-violet-300 border-none font-semibold">TESTIMONIALS</Badge>
            <h2 className="font-outfit font-black text-3xl sm:text-4xl text-white">
              Loved By Students Worldwide
            </h2>
            <p className="text-slate-400 text-sm sm:text-base max-w-xl mx-auto">
              See how BookBuddy AI changes the way college students prepare for exams.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                name: "Sarah Jenkins",
                role: "Medical Student at NYU",
                quote: "Uploading my anatomy textbooks to BookBuddy has saved me hours. The Feynman chat mode breaks down biological processes so simply.",
              },
              {
                name: "Liam Chen",
                role: "Computer Science at Berkeley",
                quote: "The mock interviewer mode asked me incredibly deep questions about database isolation levels that actually came up in my technical exam!",
              },
              {
                name: "Amara Okoye",
                role: "Law Student at Oxford",
                quote: "I turn 200-page case studies into study notes and quiz questions in seconds. Essential reading tool for any law school workload.",
              },
            ].map((t) => (
              <Card key={t.name} className="p-6 bg-[#0f0f1b]/60 backdrop-blur-xl border-white/6 space-y-4">
                <div className="flex gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="text-slate-300 text-sm leading-relaxed italic">
                  &ldquo;{t.quote}&rdquo;
                </p>
                <div>
                  <h4 className="font-outfit font-bold text-white text-sm">{t.name}</h4>
                  <p className="text-xs text-slate-500">{t.role}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-white/6 py-8 text-center text-xs text-slate-500 max-w-7xl mx-auto px-4">
        <p>&copy; {new Date().getFullYear()} BookBuddy AI. All rights reserved.</p>
      </footer>
    </div>
  );
}
