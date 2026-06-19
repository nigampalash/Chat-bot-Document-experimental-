"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function ReaderRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/library");
  }, [router]);

  return (
    <div className="h-[calc(100vh-120px)] flex flex-col items-center justify-center space-y-4">
      <div className="w-8 h-8 rounded-full border-2 border-brand-500 border-t-transparent animate-spin" />
      <p className="text-sm text-slate-400">Redirecting to Library to select a book to read...</p>
    </div>
  );
}
