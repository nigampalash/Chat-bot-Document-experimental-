"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Sidebar } from "@/components/layout/Sidebar";
import { Menu, Bell, Search, Sparkles } from "lucide-react";
import { isAuthenticated } from "@/lib/auth";
import { motion } from "framer-motion";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (!isAuthenticated()) {
      router.push("/login");
    }
  }, [router]);

  if (!mounted) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-brand-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="bg-[#0a0a0f] text-slate-100 min-h-screen flex">
      {/* Sidebar Navigation */}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-[260px] sidebar-collapsed:lg:pl-[72px] transition-all duration-300">
        {/* Top Navbar Header */}
        <header className="h-16 border-b border-white/6 flex items-center justify-between px-4 sm:px-6 lg:px-8 bg-[#0a0a0f]/60 backdrop-blur-md sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-white/10 text-slate-400 hover:text-white transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Quick search placeholder/aesthetic */}
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/4 border border-white/6 text-slate-500 hover:text-slate-400 cursor-pointer text-xs w-60 transition-all">
              <Search className="w-3.5 h-3.5" />
              <span>Search books, notes, topics...</span>
              <kbd className="ml-auto bg-white/8 text-[9px] px-1.5 py-0.5 rounded border border-white/8">⌘K</kbd>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Quick Stats or Premium badge */}
            <div className="hidden md:flex items-center gap-1 bg-brand-500/10 text-brand-400 border border-brand-500/20 px-2.5 py-1 rounded-full text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              Pro Companion
            </div>

            {/* Notification bell */}
            <button className="p-2 rounded-xl border border-white/10 text-slate-400 hover:text-white transition-all relative">
              <Bell className="w-4 h-4" />
              <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-brand-500 rounded-full" />
            </button>
          </div>
        </header>

        {/* Dynamic Page content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
