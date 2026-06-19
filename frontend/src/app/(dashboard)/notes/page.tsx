"use client";

import { useState, useEffect } from "react";
import { useBooks } from "@/hooks/useBooks";
import { notesApi } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  FileText,
  Plus,
  Loader2,
  Sparkles,
  Copy,
  Trash2,
  BookOpen,
  Download,
} from "lucide-react";
import { Note, GenerateNotesPayload } from "@/types";
import toast from "react-hot-toast";

export default function NotesPage() {
  const { useBooksQuery } = useBooks();
  const { data: books = [] } = useBooksQuery();

  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedBookId, setSelectedBookId] = useState("");
  const [style, setStyle] = useState<"summary" | "detailed" | "bullet" | "concept_map">("summary");
  const [activeNote, setActiveNote] = useState<Note | null>(null);

  useEffect(() => {
    fetchNotes();
  }, []);

  const fetchNotes = async () => {
    try {
      const data = await notesApi.list();
      setNotes(data);
    } catch {
      // Fallback fallback simulated notes
      setNotes([
        {
          id: "1",
          userId: "1",
          bookTitle: "Database Management Systems",
          title: "ACID Properties Summary",
          content: "Atomicity: All operations in a transaction succeed or all fail.\nConsistency: Database transition must maintain schema constraints.\nIsolation: Transactions execute independently without intermediate state bleed.\nDurability: Committed updates survive system crashes.",
          tags: ["DBMS", "Revision"],
          isAiGenerated: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ]);
    }
  };

  const handleGenerate = async () => {
    if (!selectedBookId) return;
    setLoading(true);

    try {
      const newNote = await notesApi.generate({
        bookId: selectedBookId,
        style,
      });
      toast.success("Study guide notes generated!");
      setNotes((prev) => [newNote, ...prev]);
      setActiveNote(newNote);
    } catch {
      toast.error("Failed to generate study notes");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await notesApi.delete(id);
      setNotes((prev) => prev.filter((n) => n.id !== id));
      if (activeNote?.id === id) setActiveNote(null);
      toast.success("Note deleted");
    } catch {
      toast.error("Failed to delete note");
    }
  };

  const handleCopy = () => {
    if (!activeNote) return;
    navigator.clipboard.writeText(activeNote.content);
    toast.success("Notes copied to clipboard!");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="font-outfit font-black text-2xl sm:text-3xl text-white flex items-center gap-2">
            <FileText className="w-7 h-7 text-brand-400" />
            Study Notes & Summaries
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Generate bullet points, structured summaries, and cheat sheets from textbooks.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column: Generate & Saved Notes List */}
        <div className="space-y-6 md:col-span-1">
          {/* Note Generator */}
          <Card className="p-4 bg-[#11111f]/40 backdrop-blur-xl border border-white/6 space-y-4">
            <h3 className="font-outfit font-bold text-sm text-white flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-brand-400" />
              Generate Study Guide
            </h3>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1">Select Textbook</label>
                <select
                  value={selectedBookId}
                  onChange={(e) => setSelectedBookId(e.target.value)}
                  className="w-full h-10 px-3 py-2 rounded-lg bg-[#141424] border border-white/8 text-slate-200 text-sm focus:border-brand-500/50 outline-none"
                >
                  <option value="">Choose book</option>
                  {books.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1">Style Format</label>
                <select
                  value={style}
                  onChange={(e) => setStyle(e.target.value as any)}
                  className="w-full h-10 px-3 py-2 rounded-lg bg-[#141424] border border-white/8 text-slate-200 text-sm focus:border-brand-500/50 outline-none"
                >
                  <option value="summary">Summary</option>
                  <option value="detailed">Detailed Study Sheet</option>
                  <option value="bullet">Bullet Points</option>
                  <option value="concept_map">Concept Map</option>
                </select>
              </div>

              <Button
                onClick={handleGenerate}
                disabled={!selectedBookId || loading}
                className="w-full bg-gradient-to-r from-brand-600 to-violet-600 text-white font-medium h-10 shadow-glow"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Generating Study Guide...
                  </>
                ) : (
                  "Generate Notes"
                )}
              </Button>
            </div>
          </Card>

          {/* Saved Notes List */}
          <div className="space-y-2.5">
            <h3 className="font-outfit font-bold text-sm text-white">Saved Notes</h3>
            <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1 scrollbar-thin">
              {notes.length > 0 ? (
                notes.map((note) => {
                  const active = activeNote?.id === note.id;
                  return (
                    <div
                      key={note.id}
                      onClick={() => setActiveNote(note)}
                      className={`p-3 rounded-xl border flex justify-between items-center cursor-pointer transition-all duration-200 ${
                        active
                          ? "bg-brand-500/10 border-brand-500/20 text-brand-300"
                          : "bg-white/4 border-white/6 text-slate-400 hover:text-slate-200 hover:bg-white/6"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-white truncate">{note.title}</p>
                        <p className="text-[10px] text-slate-500 truncate">{note.bookTitle || "General Note"}</p>
                      </div>
                      <button
                        onClick={(e) => handleDelete(note.id, e)}
                        className="p-1 hover:bg-red-500/10 hover:text-red-400 rounded transition-colors text-slate-500 ml-2"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })
              ) : (
                <p className="text-xs text-slate-500 text-center py-8">No study notes found.</p>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Active Note Render Panel */}
        <div className="md:col-span-2">
          {activeNote ? (
            <Card className="p-6 bg-[#0e0e18]/80 backdrop-blur-xl border border-white/6 h-full flex flex-col justify-between space-y-4 min-h-[400px]">
              <div className="space-y-4">
                <div className="flex justify-between items-start gap-4">
                  <div>
                    <h2 className="font-outfit font-bold text-lg text-white">{activeNote.title}</h2>
                    <p className="text-xs text-brand-400 font-medium">{activeNote.bookTitle || "General study resource"}</p>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      onClick={handleCopy}
                      size="sm"
                      variant="ghost"
                      className="h-8 w-8 p-0 text-slate-400 hover:text-white"
                      title="Copy to clipboard"
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <div className="text-slate-300 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap border border-white/6 p-4 rounded-xl bg-white/2 max-h-[450px] overflow-y-auto scrollbar-thin font-mono">
                  {activeNote.content}
                </div>
              </div>

              <div className="text-[10px] text-slate-500 text-right font-medium">
                Last updated {new Date(activeNote.updatedAt).toLocaleDateString()}
              </div>
            </Card>
          ) : (
            <Card className="h-full min-h-[400px] flex flex-col items-center justify-center text-center p-6 border border-dashed border-white/10 bg-[#11111f]/20">
              <BookOpen className="w-10 h-10 text-slate-600 mb-3" />
              <h3 className="font-outfit font-bold text-white text-sm">No Note Selected</h3>
              <p className="text-xs text-slate-500 max-w-xs leading-normal">
                Click a note card from the sidebar list or generate a new study guide summary using the left controller.
              </p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
