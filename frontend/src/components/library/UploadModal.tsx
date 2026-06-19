"use client";

import { useState, useRef } from "react";
import { X, Upload, File, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { motion, AnimatePresence } from "framer-motion";
import { useBooks } from "@/hooks/useBooks";

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CATEGORIES = [
  "Computer Science",
  "Engineering",
  "Mathematics",
  "Science",
  "Business & Finance",
  "History",
  "Literature",
  "Language Study",
  "Self-Improvement",
  "Other",
];

export function UploadModal({ isOpen, onClose }: UploadModalProps) {
  const { useUploadBookMutation } = useBooks();
  const uploadMutation = useUploadBookMutation();

  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [category, setCategory] = useState("Computer Science");
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState<"idle" | "uploading" | "processing" | "embedding" | "complete" | "error">("idle");

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && droppedFile.type === "application/pdf") {
      setFile(droppedFile);
      if (!title) {
        // Auto-fill title from filename
        const cleanName = droppedFile.name.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ");
        setTitle(cleanName);
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      if (!title) {
        const cleanName = selectedFile.name.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ");
        setTitle(cleanName);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !title || !author || !category) return;

    setStage("uploading");
    setProgress(0);

    try {
      await uploadMutation.mutateAsync({
        title,
        author,
        category,
        file,
        onProgress: (p) => {
          setProgress(p);
          if (p === 100) {
            setStage("processing");
            // Simulate background processing stages for BookBuddy AI feel
            setTimeout(() => setStage("embedding"), 2000);
            setTimeout(() => {
              setStage("complete");
              setTimeout(() => {
                onClose();
                resetForm();
              }, 1500);
            }, 5000);
          }
        },
      });
    } catch {
      setStage("error");
    }
  };

  const resetForm = () => {
    setTitle("");
    setAuthor("");
    setCategory("Computer Science");
    setFile(null);
    setProgress(0);
    setStage("idle");
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Overlay */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/70 backdrop-blur-md"
        onClick={onClose}
      />

      {/* Modal Card */}
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="relative w-full max-w-lg bg-[#0e0e18] border border-white/10 rounded-2xl p-6 shadow-2xl overflow-hidden"
      >
        {/* Glow decoration */}
        <div className="absolute -top-20 -left-20 w-44 h-44 rounded-full bg-brand-500/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -right-20 w-44 h-44 rounded-full bg-violet-500/10 blur-3xl pointer-events-none" />

        <div className="flex justify-between items-center mb-6">
          <h2 className="font-outfit font-bold text-xl text-white flex items-center gap-2">
            <Upload className="w-5 h-5 text-brand-400" />
            Upload New Book
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/5 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {stage === "idle" ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Drop Zone */}
            <div
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className="border border-dashed border-white/10 hover:border-brand-500/50 hover:bg-white/2 rounded-xl p-8 flex flex-col items-center justify-center gap-3 cursor-pointer transition-all duration-200"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf"
                className="hidden"
                onChange={handleFileChange}
              />
              {file ? (
                <>
                  <div className="p-3 bg-brand-500/10 rounded-xl border border-brand-500/20">
                    <File className="w-8 h-8 text-brand-400" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium text-white truncate max-w-xs">{file.name}</p>
                    <p className="text-xs text-slate-400 mt-1">
                      {(file.size / (1024 * 1024)).toFixed(2)} MB • PDF
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="p-3 bg-white/4 rounded-xl border border-white/8">
                    <Upload className="w-8 h-8 text-slate-400" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium text-slate-200">
                      Drag & drop your PDF file, or <span className="text-brand-400">browse</span>
                    </p>
                    <p className="text-xs text-slate-500 mt-1">Supports PDF up to 50MB</p>
                  </div>
                </>
              )}
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1">Book Title</label>
                <Input
                  required
                  placeholder="Enter book title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="bg-white/4 border-white/8 text-white placeholder-slate-500 focus:border-brand-500/50"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1">Author</label>
                <Input
                  required
                  placeholder="Enter author name"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  className="bg-white/4 border-white/8 text-white placeholder-slate-500 focus:border-brand-500/50"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-10 px-3 py-2 rounded-lg bg-[#141424] border border-white/8 text-slate-200 text-sm focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/50 outline-none"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <Button
              type="submit"
              disabled={!file || !title || !author}
              className="w-full bg-gradient-to-r from-brand-600 to-violet-600 hover:from-brand-500 hover:to-violet-500 text-white font-medium shadow-glow h-11"
            >
              Upload and Analyze
            </Button>
          </form>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 space-y-6">
            <div className="relative">
              {stage === "complete" ? (
                <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 border border-emerald-500/40">
                  <Sparkles className="w-8 h-8" />
                </div>
              ) : (
                <Loader2 className="w-16 h-16 text-brand-500 animate-spin" />
              )}
            </div>

            <div className="text-center space-y-2 max-w-sm">
              <h3 className="font-outfit font-bold text-lg text-white capitalize">
                {stage === "uploading" && `Uploading File... ${progress}%`}
                {stage === "processing" && "Processing PDF Text..."}
                {stage === "embedding" && "Building AI Knowledge Base..."}
                {stage === "complete" && "Ready to Read!"}
                {stage === "error" && "Something went wrong!"}
              </h3>
              <p className="text-xs text-slate-400">
                {stage === "uploading" && "Sending document safely to our servers."}
                {stage === "processing" && "Extracting text and structure for the interactive viewer."}
                {stage === "embedding" && "Splitting text into vectors so BookBuddy AI can answer questions."}
                {stage === "complete" && "The book has been fully indexed. Opening library..."}
                {stage === "error" && "Please check the file format or size and try again."}
              </p>
            </div>

            {stage === "uploading" && (
              <div className="w-full max-w-xs h-2 rounded-full bg-white/5 overflow-hidden">
                <div
                  className="h-full bg-brand-500 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
}
