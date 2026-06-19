"use client";

import { useEffect, useState } from "react";
import { adminApi } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Shield,
  BookOpen,
  Users,
  HardDrive,
  Database,
  Trash2,
  RefreshCw,
  Loader2,
  Check,
} from "lucide-react";
import { AdminStats, AdminBook, AdminUser } from "@/types";
import toast from "react-hot-toast";

export default function AdminPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [books, setBooks] = useState<AdminBook[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);

  // Operation specific loading flags
  const [rebuildAllLoading, setRebuildAllLoading] = useState(false);
  const [rebuildBookId, setRebuildBookId] = useState<string | null>(null);

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const [statsData, booksData, usersData] = await Promise.all([
        adminApi.getStats(),
        adminApi.getBooks(),
        adminApi.getUsers(),
      ]);
      setStats(statsData);
      setBooks(booksData);
      setUsers(usersData);
    } catch {
      toast.error("Failed to load admin telemetry data");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteBook = async (bookId: string) => {
    if (!confirm("Are you sure you want to delete this book system-wide?")) return;
    try {
      await adminApi.deleteBook(bookId);
      setBooks((prev) => prev.filter((b) => b.id !== bookId));
      toast.success("Book deleted successfully");
    } catch {
      toast.error("Failed to delete book");
    }
  };

  const handleRebuildEmbeddings = async (bookId: string) => {
    setRebuildBookId(bookId);
    try {
      await adminApi.rebuildEmbeddings(bookId);
      toast.success("Embeddings rebuild triggered!");
      fetchAdminData();
    } catch {
      toast.error("Failed to trigger rebuild");
    } finally {
      setRebuildBookId(null);
    }
  };

  const handleRebuildAllEmbeddings = async () => {
    if (!confirm("Rebuild embeddings for all uploaded PDFs? This is a resource-intensive operation.")) return;
    setRebuildAllLoading(true);
    try {
      await adminApi.rebuildAllEmbeddings();
      toast.success("Embeddings rebuild triggered for all books!");
    } catch {
      toast.error("Failed to rebuild all embeddings");
    } finally {
      setRebuildAllLoading(false);
    }
  };

  const handleUserRoleToggle = async (userId: string, currentRole: "student" | "admin") => {
    const nextRole = currentRole === "admin" ? "student" : "admin";
    try {
      await adminApi.updateUserRole(userId, nextRole);
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: nextRole } : u))
      );
      toast.success("User role updated successfully");
    } catch {
      toast.error("Failed to update user role");
    }
  };

  if (loading) {
    return (
      <div className="h-[calc(100vh-120px)] flex flex-col items-center justify-center space-y-4">
        <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
        <p className="text-sm text-slate-400">Loading admin control panel telemetry...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="font-outfit font-black text-2xl sm:text-3xl text-white flex items-center gap-2">
            <Shield className="w-7 h-7 text-brand-400" />
            Admin Panel
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            System administration console. Manage books, vector indexes, and user accounts.
          </p>
        </div>
        <Button
          onClick={handleRebuildAllEmbeddings}
          disabled={rebuildAllLoading}
          variant="outline"
          className="bg-white/4 border-white/8 text-slate-200 gap-1.5 h-10 w-full sm:w-auto"
        >
          {rebuildAllLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Database className="w-4 h-4" />
          )}
          Rebuild All Vectors
        </Button>
      </div>

      {/* Stats Summary Widgets */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total Books", value: stats.totalBooks, icon: BookOpen, color: "text-blue-400 bg-blue-500/10" },
            { label: "Total Users", value: stats.totalUsers, icon: Users, color: "text-brand-400 bg-brand-500/10" },
            { label: "Queries Today", value: stats.queriesToday, icon: Database, color: "text-violet-400 bg-violet-500/10" },
            { label: "Storage Used", value: `${stats.storageUsedMb.toFixed(1)} MB`, icon: HardDrive, color: "text-emerald-400 bg-emerald-500/10" },
          ].map((stat) => (
            <Card key={stat.label} className="p-4 bg-[#11111f]/40 border-white/6 flex items-center gap-3">
              <div className={`p-2 rounded-lg ${stat.color}`}>
                <stat.icon className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">{stat.label}</span>
                <p className="text-lg font-outfit font-black text-white mt-0.5">{stat.value}</p>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Book database table list */}
      <div className="space-y-4">
        <h2 className="font-outfit font-bold text-lg text-white">System Books ({books.length})</h2>
        <Card className="bg-[#11111f]/40 border-white/6 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/2 border-b border-white/6 text-slate-400 uppercase tracking-wider font-bold">
                <tr>
                  <th className="p-4">Book Title</th>
                  <th className="p-4">Uploader</th>
                  <th className="p-4">Embeddings status</th>
                  <th className="p-4">Chunks</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6 text-slate-300">
                {books.map((b) => (
                  <tr key={b.id} className="hover:bg-white/2 transition-colors">
                    <td className="p-4">
                      <p className="font-semibold text-white">{b.title}</p>
                      <p className="text-[10px] text-slate-500">by {b.author}</p>
                    </td>
                    <td className="p-4">{b.uploadedByEmail}</td>
                    <td className="p-4">
                      {b.embeddingsBuilt ? (
                        <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px]">
                          Built
                        </Badge>
                      ) : (
                        <Badge className="bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px]">
                          Pending
                        </Badge>
                      )}
                    </td>
                    <td className="p-4">{b.chunksProcessed}</td>
                    <td className="p-4 text-right space-x-2">
                      <Button
                        onClick={() => handleRebuildEmbeddings(b.id)}
                        disabled={rebuildBookId === b.id}
                        size="sm"
                        variant="ghost"
                        className="h-8 w-8 p-0 text-slate-400 hover:text-white"
                        title="Rebuild Vectors"
                      >
                        {rebuildBookId === b.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <RefreshCw className="w-3.5 h-3.5" />
                        )}
                      </Button>
                      <Button
                        onClick={() => handleDeleteBook(b.id)}
                        size="sm"
                        variant="ghost"
                        className="h-8 w-8 p-0 text-slate-400 hover:text-red-400"
                        title="Delete Book"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Users database list */}
      <div className="space-y-4">
        <h2 className="font-outfit font-bold text-lg text-white">System Users ({users.length})</h2>
        <Card className="bg-[#11111f]/40 border-white/6 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/2 border-b border-white/6 text-slate-400 uppercase tracking-wider font-bold">
                <tr>
                  <th className="p-4">User Details</th>
                  <th className="p-4">Role status</th>
                  <th className="p-4">Books Accessed</th>
                  <th className="p-4">Last Active</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6 text-slate-300">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-white/2 transition-colors">
                    <td className="p-4">
                      <p className="font-semibold text-white">{u.name}</p>
                      <p className="text-[10px] text-slate-500">{u.email}</p>
                    </td>
                    <td className="p-4">
                      <Badge className={u.role === "admin" ? "bg-red-500/10 text-red-400 border border-red-500/20" : "bg-blue-500/10 text-blue-400 border border-blue-500/20"}>
                        {u.role}
                      </Badge>
                    </td>
                    <td className="p-4">{u.booksAccessed}</td>
                    <td className="p-4">{new Date(u.lastActiveAt).toLocaleDateString()}</td>
                    <td className="p-4 text-right">
                      <Button
                        onClick={() => handleUserRoleToggle(u.id, u.role)}
                        size="sm"
                        variant="outline"
                        className="text-[10px] h-7 px-2 border-white/8 hover:bg-white/6"
                      >
                        Toggle Role
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
