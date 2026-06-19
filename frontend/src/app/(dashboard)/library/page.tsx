"use client";

import { useState } from "react";
import { useBooks } from "@/hooks/useBooks";
import { BookCard } from "@/components/library/BookCard";
import { UploadModal } from "@/components/library/UploadModal";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Plus, Filter, BookOpen } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const CATEGORIES = [
  "All",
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

export default function LibraryPage() {
  const { useBooksQuery, useDeleteBookMutation } = useBooks();
  const { data: books = [], isLoading } = useBooksQuery();
  const deleteMutation = useDeleteBookMutation();

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [uploadOpen, setUploadOpen] = useState(false);

  const filteredBooks = books.filter((book) => {
    const matchesSearch =
      book.title.toLowerCase().includes(search.toLowerCase()) ||
      book.author.toLowerCase().includes(search.toLowerCase());
    const matchesCategory =
      selectedCategory === "All" || book.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="font-outfit font-black text-2xl sm:text-3xl text-white">My Library</h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Search, filter, and study your uploaded books and PDFs.
          </p>
        </div>
        <Button
          onClick={() => setUploadOpen(true)}
          className="w-full sm:w-auto bg-gradient-to-r from-brand-600 to-violet-600 hover:from-brand-500 hover:to-violet-500 text-white font-medium shadow-glow"
        >
          <Plus className="w-4 h-4 mr-1.5" />
          Upload Book
        </Button>
      </div>

      {/* Search and Filters */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Input
              type="text"
              placeholder="Search by title, author..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-white/4 border-white/8 text-white placeholder-slate-500 pl-10 focus:border-brand-500/50"
            />
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          </div>
        </div>

        {/* Filter categories chips */}
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border whitespace-nowrap transition-all duration-200 ${
                  active
                    ? "bg-brand-500/10 border-brand-500/30 text-brand-300 shadow-glow-sm"
                    : "bg-white/4 border-white/6 text-slate-400 hover:text-slate-200 hover:border-white/12"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Book Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="h-80 rounded-2xl bg-white/4 animate-pulse border border-white/5"
            />
          ))}
        </div>
      ) : filteredBooks.length > 0 ? (
        <motion.div
          layout
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          <AnimatePresence mode="popLayout">
            {filteredBooks.map((book) => (
              <BookCard
                key={book.id}
                book={book}
                onDelete={(id) => deleteMutation.mutate(id)}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-center space-y-4 border border-dashed border-white/10 bg-white/2 rounded-2xl">
          <div className="p-4 bg-white/4 rounded-full border border-white/8">
            <BookOpen className="w-8 h-8 text-slate-500" />
          </div>
          <div className="space-y-1">
            <h3 className="font-outfit font-bold text-white">No Books Found</h3>
            <p className="text-xs text-slate-400 max-w-xs">
              {search || selectedCategory !== "All"
                ? "Try adjusting your search criteria or category filter chips."
                : "Your library is empty. Let's upload your first textbook!"}
            </p>
          </div>
          <Button
            onClick={() => setUploadOpen(true)}
            size="sm"
            variant="outline"
            className="bg-white/4 border-white/8 hover:bg-white/8"
          >
            Upload PDF
          </Button>
        </div>
      )}

      {/* Upload Modal */}
      <AnimatePresence>
        {uploadOpen && (
          <UploadModal isOpen={uploadOpen} onClose={() => setUploadOpen(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}
