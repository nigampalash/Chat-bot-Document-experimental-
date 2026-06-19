"use client";

import { useState, useEffect } from "react";
import { useBooks } from "@/hooks/useBooks";
import { flashcardsApi } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FlipCard } from "@/components/flashcards/FlipCard";
import {
  CreditCard,
  Plus,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Trophy,
} from "lucide-react";
import { Flashcard, FlashcardDeck } from "@/types";
import toast from "react-hot-toast";

export default function FlashcardsPage() {
  const { useBooksQuery } = useBooks();
  const { data: books = [] } = useBooksQuery();

  const [selectedBookId, setSelectedBookId] = useState("");
  const [deck, setDeck] = useState<FlashcardDeck | null>(null);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  // Load deck when book is selected
  useEffect(() => {
    if (selectedBookId) {
      fetchDeck(selectedBookId);
    } else {
      setDeck(null);
    }
  }, [selectedBookId]);

  const fetchDeck = async (bookId: string) => {
    setLoading(true);
    try {
      const data = await flashcardsApi.getDeck(bookId);
      setDeck(data);
      setCurrentIndex(0);
    } catch {
      // Create empty fallback structure if none exists
      setDeck({
        id: bookId,
        bookId,
        bookTitle: books.find((b) => b.id === bookId)?.title || "",
        total: 0,
        mastered: 0,
        learning: 0,
        newCards: 0,
        flashcards: [],
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    if (!selectedBookId) return;
    setGenerating(true);

    try {
      await flashcardsApi.generate({
        bookId: selectedBookId,
        numCards: 10,
      });
      toast.success("Study deck generated successfully!");
      fetchDeck(selectedBookId);
    } catch {
      toast.error("Failed to generate flashcards");
    } finally {
      setGenerating(false);
    }
  };

  const handleStatusChange = async (cardId: string, status: "new" | "learning" | "mastered") => {
    if (!deck) return;
    try {
      await flashcardsApi.updateStatus(cardId, status);
      // Local state update for immediate UI feedback
      const updatedCards = deck.flashcards.map((c) => {
        if (c.id === cardId) {
          return { ...c, status };
        }
        return c;
      });

      const mastered = updatedCards.filter((c) => c.status === "mastered").length;
      const learning = updatedCards.filter((c) => c.status === "learning").length;

      setDeck({
        ...deck,
        mastered,
        learning,
        flashcards: updatedCards,
      });

      toast.success(status === "mastered" ? "Marked as Mastered!" : "Marked for Review");
      
      // Auto advance to next slide
      if (currentIndex < deck.flashcards.length - 1) {
        setTimeout(() => {
          setCurrentIndex(currentIndex + 1);
        }, 300);
      }
    } catch {
      toast.error("Failed to update status");
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handleNext = () => {
    if (deck && currentIndex < deck.flashcards.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="font-outfit font-black text-2xl sm:text-3xl text-white flex items-center gap-2">
            <CreditCard className="w-7 h-7 text-brand-400" />
            3D Flashcards
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Active recall study decks. Test your recall and track mastery.
          </p>
        </div>
      </div>

      {/* Setup Options card */}
      <Card className="p-4 bg-[#11111f]/40 backdrop-blur-xl border border-white/6 flex flex-col sm:flex-row gap-4 items-end">
        <div className="flex-1 w-full">
          <label className="text-xs font-semibold text-slate-400 block mb-1.5">Select Textbook Deck</label>
          <select
            value={selectedBookId}
            onChange={(e) => setSelectedBookId(e.target.value)}
            className="w-full h-10 px-3 py-2 rounded-lg bg-[#141424] border border-white/8 text-slate-200 text-sm focus:border-brand-500/50 outline-none"
          >
            <option value="">Select a book</option>
            {books.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title}
              </option>
            ))}
          </select>
        </div>

        {selectedBookId && deck && deck.flashcards.length === 0 && (
          <Button
            onClick={handleGenerate}
            disabled={generating}
            className="w-full sm:w-auto bg-gradient-to-r from-brand-600 to-violet-600 hover:from-brand-500 hover:to-violet-500 text-white font-medium shadow-glow h-10"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Plus className="w-4 h-4 mr-1.5" />
                Generate Flashcards
              </>
            )}
          </Button>
        )}
      </Card>

      {/* Main Flashcard Section */}
      {loading ? (
        <div className="h-72 flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
          <p className="text-xs text-slate-400">Loading flashcard decks...</p>
        </div>
      ) : deck && deck.flashcards.length > 0 ? (
        <div className="space-y-6">
          {/* Stats Bar */}
          <div className="grid grid-cols-3 gap-3">
            <Card className="p-3 bg-[#11111f]/40 border-white/6 text-center">
              <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Total Cards</span>
              <p className="text-lg font-outfit font-black text-white">{deck.flashcards.length}</p>
            </Card>
            <Card className="p-3 bg-[#11111f]/40 border-white/6 text-center">
              <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Learning</span>
              <p className="text-lg font-outfit font-black text-amber-400">{deck.learning}</p>
            </Card>
            <Card className="p-3 bg-[#11111f]/40 border-white/6 text-center">
              <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Mastered</span>
              <p className="text-lg font-outfit font-black text-emerald-400">{deck.mastered}</p>
            </Card>
          </div>

          {/* Card Viewer with side buttons */}
          <div className="flex items-center gap-4">
            <Button
              onClick={handlePrev}
              disabled={currentIndex === 0}
              variant="outline"
              className="h-10 w-10 p-0 rounded-full bg-white/4 border-white/8 text-slate-400 hover:text-white"
            >
              <ChevronLeft className="w-5 h-5" />
            </Button>

            <div className="flex-1">
              <FlipCard
                card={deck.flashcards[currentIndex]}
                onStatusChange={handleStatusChange}
              />
            </div>

            <Button
              onClick={handleNext}
              disabled={currentIndex === deck.flashcards.length - 1}
              variant="outline"
              className="h-10 w-10 p-0 rounded-full bg-white/4 border-white/8 text-slate-400 hover:text-white"
            >
              <ChevronRight className="w-5 h-5" />
            </Button>
          </div>

          <div className="text-center text-xs text-slate-500 font-semibold">
            Card {currentIndex + 1} of {deck.flashcards.length}
          </div>
        </div>
      ) : selectedBookId ? (
        <Card className="p-12 text-center border border-dashed border-white/10 bg-white/2 rounded-2xl space-y-4">
          <p className="text-slate-400 text-sm">No flashcards found for this deck yet.</p>
          <Button
            onClick={handleGenerate}
            disabled={generating}
            className="bg-brand-600 hover:bg-brand-500 text-white font-medium"
          >
            {generating ? "Generating..." : "Generate Decks"}
          </Button>
        </Card>
      ) : (
        <div className="text-center py-16 text-slate-500 text-xs">
          Select a book from the dropdown above to load active flashcard learning decks.
        </div>
      )}
    </div>
  );
}
