"use client";

import { useState } from "react";
import { Flashcard } from "@/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RotateCw, CheckCircle2, RefreshCw, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

interface FlipCardProps {
  card: Flashcard;
  onStatusChange?: (id: string, status: "new" | "learning" | "mastered") => void;
}

export function FlipCard({ card, onStatusChange }: FlipCardProps) {
  const [isFlipped, setIsFlipped] = useState(false);

  const handleFlip = () => {
    setIsFlipped(!isFlipped);
  };

  return (
    <div className="w-full max-w-md mx-auto aspect-[4/3] relative perspective-1000">
      <motion.div
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
        className="w-full h-full relative preserve-3d"
      >
        {/* Front of the Card */}
        <Card
          onClick={handleFlip}
          className={cn(
            "absolute inset-0 w-full h-full backface-hidden cursor-pointer",
            "bg-[#11111f]/60 backdrop-blur-xl border border-white/10 rounded-2xl p-6",
            "flex flex-col justify-between hover:border-brand-500/40 transition-all select-none shadow-glow-sm"
          )}
        >
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-bold tracking-wider uppercase bg-brand-500/20 text-brand-400 px-2 py-0.5 rounded-md border border-brand-500/20">
              {card.topic}
            </span>
            <span className={cn(
              "text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-md",
              card.difficulty === "easy" && "bg-emerald-500/20 text-emerald-400 border border-emerald-500/20",
              card.difficulty === "medium" && "bg-amber-500/20 text-amber-400 border border-amber-500/20",
              card.difficulty === "hard" && "bg-red-500/20 text-red-400 border border-red-500/20"
            )}>
              {card.difficulty}
            </span>
          </div>

          <div className="flex-1 flex flex-col justify-center text-center px-4">
            <h3 className="font-outfit font-bold text-white text-lg sm:text-xl leading-relaxed">
              {card.question}
            </h3>
          </div>

          <div className="flex justify-center items-center gap-1.5 text-xs text-slate-500 font-medium">
            <RotateCw className="w-3.5 h-3.5" />
            Click card to reveal answer
          </div>
        </Card>

        {/* Back of the Card */}
        <Card
          className={cn(
            "absolute inset-0 w-full h-full backface-hidden rotate-y-180",
            "bg-[#0e0e18]/90 backdrop-blur-xl border border-white/10 rounded-2xl p-6",
            "flex flex-col justify-between shadow-glow"
          )}
        >
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-bold tracking-wider uppercase bg-violet-500/20 text-violet-400 px-2 py-0.5 rounded-md border border-violet-500/20">
              Answer
            </span>
            <button
              onClick={handleFlip}
              className="p-1 rounded hover:bg-white/5 text-slate-400 hover:text-white"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex-1 flex flex-col justify-center text-center px-4 overflow-y-auto max-h-[160px] my-2 scrollbar-thin">
            <p className="text-slate-200 text-sm sm:text-base leading-relaxed">
              {card.answer}
            </p>
          </div>

          {/* Quick Rate/Action buttons */}
          <div className="grid grid-cols-2 gap-3 pt-4 border-t border-white/6">
            <Button
              size="sm"
              variant="outline"
              onClick={(e) => {
                e.stopPropagation();
                onStatusChange?.(card.id, "learning");
                setIsFlipped(false);
              }}
              className="text-xs bg-white/4 border-white/8 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/20 h-9 gap-1.5 text-slate-300"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Still learning
            </Button>
            <Button
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                onStatusChange?.(card.id, "mastered");
                setIsFlipped(false);
              }}
              className="text-xs bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-medium h-9 gap-1.5 shadow-glow-sm"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Mastered!
            </Button>
          </div>
        </Card>
      </motion.div>
    </div>
  );
}
