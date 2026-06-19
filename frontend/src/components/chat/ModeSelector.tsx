"use client";

import { ChatMode } from "@/types";
import { cn } from "@/lib/utils";
import { Sparkles, GraduationCap, Users, FileCheck2, Lightbulb } from "lucide-react";
import { motion } from "framer-motion";

export interface ModeConfig {
  id: ChatMode;
  label: string;
  description: string;
  emoji: string;
  color: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const CHAT_MODES: ModeConfig[] = [
  {
    id: "simple",
    label: "Feynman",
    description: "ELI5 style. Breaks complex topics into simple concepts.",
    emoji: "💡",
    color: "from-amber-500 to-orange-500",
    icon: Lightbulb,
  },
  {
    id: "genz",
    label: "Gen-Z",
    description: "Explains concepts using internet slang, memes, and humor.",
    emoji: "🔥",
    color: "from-pink-500 to-rose-500",
    icon: Sparkles,
  },
  {
    id: "exam",
    label: "Exam prep",
    description: "Focuses on syllabus, scoring criteria, and likely questions.",
    emoji: "🎓",
    color: "from-blue-500 to-indigo-500",
    icon: GraduationCap,
  },
  {
    id: "interview",
    label: "Interviewer",
    description: "Asks challenging follow-ups to test your deep understanding.",
    emoji: "🤝",
    color: "from-emerald-500 to-teal-500",
    icon: Users,
  },
  {
    id: "revision",
    label: "Revision",
    description: "Summarizes notes, cheat-sheets, and quick reference bullets.",
    emoji: "📝",
    color: "from-violet-500 to-purple-500",
    icon: FileCheck2,
  },
];

interface ModeSelectorProps {
  selectedMode: ChatMode;
  onChange: (mode: ChatMode) => void;
}

export function ModeSelector({ selectedMode, onChange }: ModeSelectorProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 w-full">
      {CHAT_MODES.map((mode) => {
        const active = selectedMode === mode.id;
        const Icon = mode.icon;

        return (
          <button
            key={mode.id}
            onClick={() => onChange(mode.id)}
            className={cn(
              "relative flex flex-col items-center justify-between text-center p-3 rounded-xl border transition-all duration-300 overflow-hidden h-28 group",
              active
                ? "bg-[#11111f] border-brand-500 shadow-glow-sm"
                : "bg-white/4 border-white/6 hover:border-white/12 hover:bg-white/6"
            )}
          >
            {/* Background gradient hint */}
            {active && (
              <div className={cn("absolute inset-0 opacity-[0.06] bg-gradient-to-br pointer-events-none", mode.color)} />
            )}

            <div className="flex items-center justify-between w-full">
              <span className="text-sm font-outfit font-bold text-white group-hover:text-white transition-colors">
                {mode.label}
              </span>
              <span className="text-base">{mode.emoji}</span>
            </div>

            <div className="flex flex-col items-start w-full mt-2 text-left">
              <p className="text-[10px] text-slate-400 leading-normal line-clamp-2">
                {mode.description}
              </p>
            </div>

            {/* Bottom Accent line */}
            {active && (
              <motion.div
                layoutId="activeModeBorder"
                className={cn("absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r", mode.color)}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
