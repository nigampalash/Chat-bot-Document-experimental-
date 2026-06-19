"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Loader2, Mail, Lock } from "lucide-react";
import { authApi } from "@/lib/api";
import { setToken, setCachedUser } from "@/lib/auth";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;

    setLoading(true);
    try {
      const data = await authApi.login({ email, password });
      setToken(data.access_token);
      setCachedUser(data.user);
      toast.success(`Welcome back, ${data.user.name}!`);
      router.push("/dashboard");
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#0a0a0f] text-slate-100 min-h-screen relative overflow-hidden bg-noise hero-bg flex items-center justify-center p-4">
      {/* Decorative Orbs */}
      <div className="orb-1 top-[10%] left-[-20%] pointer-events-none" />
      <div className="orb-2 bottom-[10%] right-[-20%] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2.5 group justify-center mb-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 flex items-center justify-center shadow-glow">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <span className="font-outfit font-black text-2xl text-white">
              BookBuddy <span className="gradient-text">AI</span>
            </span>
          </Link>
          <h1 className="font-outfit font-bold text-xl text-white">Welcome Back</h1>
          <p className="text-xs text-slate-400 mt-1">Sign in to resume your interactive study sessions</p>
        </div>

        <Card className="p-6 bg-[#0f0f1b]/60 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl relative">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-400 block mb-1">Email Address</label>
              <div className="relative">
                <Input
                  required
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-white/4 border-white/8 text-white placeholder-slate-500 pl-10 focus:border-brand-500/50"
                />
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-semibold text-slate-400">Password</label>
                <Link href="#" className="text-[10px] text-brand-400 hover:text-brand-300 font-bold transition-colors">
                  Forgot Password?
                </Link>
              </div>
              <div className="relative">
                <Input
                  required
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-white/4 border-white/8 text-white placeholder-slate-500 pl-10 focus:border-brand-500/50"
                />
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-brand-600 to-violet-600 hover:from-brand-500 hover:to-violet-500 text-white font-semibold shadow-glow h-11"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 w-4 h-4 animate-spin" />
                  Signing In...
                </>
              ) : (
                "Sign In"
              )}
            </Button>
          </form>

          <div className="text-center mt-6 pt-4 border-t border-white/6">
            <p className="text-xs text-slate-400">
              Don&apos;t have an account?{" "}
              <Link href="/register" className="text-brand-400 hover:text-brand-300 font-bold transition-colors">
                Sign Up Free
              </Link>
            </p>
          </div>
        </Card>
      </motion.div>
    </div>
  );
}
