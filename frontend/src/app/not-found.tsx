"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Sparkles, HelpCircle } from "lucide-react";
import { motion } from "framer-motion";

export default function NotFound() {
  return (
    <div className="bg-[#0a0a0f] text-slate-100 min-h-screen relative overflow-hidden bg-noise hero-bg flex items-center justify-center p-4">
      {/* Decorative Orbs */}
      <div className="orb-1 top-[10%] left-[-20%] pointer-events-none" />
      <div className="orb-2 bottom-[10%] right-[-20%] pointer-events-none" />

      <div className="text-center space-y-6 max-w-md relative z-10">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="space-y-4"
        >
          <div className="w-16 h-16 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center mx-auto text-brand-400">
            <HelpCircle className="w-8 h-8" />
          </div>
          <h1 className="font-outfit font-black text-6xl text-white">404</h1>
          <h2 className="font-outfit font-bold text-xl text-slate-200">Lost in the stacks?</h2>
          <p className="text-xs text-slate-400 leading-relaxed max-w-xs mx-auto">
            The study page or book reference you are looking for doesn&apos;t exist, or has been moved to another shelf.
          </p>
        </motion.div>

        <Button asChild size="default" className="bg-gradient-to-r from-brand-600 to-violet-600 hover:from-brand-500 hover:to-violet-500 text-white font-semibold shadow-glow">
          <Link href="/dashboard">Return to Dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
