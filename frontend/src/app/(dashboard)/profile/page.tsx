"use client";

import { useEffect, useState } from "react";
import { authApi } from "@/lib/api";
import { getCachedUser, setCachedUser, logout } from "@/lib/auth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { User, Lock, Trash2, Mail, ShieldAlert, Sparkles } from "lucide-react";
import toast from "react-hot-toast";

export default function ProfilePage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const cached = getCachedUser();
    if (cached) {
      setName(cached.name);
      setEmail(cached.email);
    }
  }, []);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) return;

    setLoading(true);
    try {
      const updatedUser = await authApi.updateProfile({ name });
      setCachedUser(updatedUser);
      toast.success("Profile details updated successfully!");
    } catch {
      toast.error("Failed to update profile details");
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) return;

    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match!");
      return;
    }

    setLoading(true);
    try {
      await authApi.changePassword({ currentPassword, newPassword });
      toast.success("Password changed successfully!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Failed to change password. Make sure current password is correct.");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (
      !confirm(
        "WARNING: Are you absolutely sure you want to delete your BookBuddy account? This will permanently wipe all your uploaded books, chats, flashcards, and notes."
      )
    ) {
      return;
    }

    try {
      await authApi.deleteAccount();
      toast.success("Account successfully deleted. Goodbye!");
      logout();
    } catch {
      toast.error("Failed to delete account");
    }
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="font-outfit font-black text-2xl sm:text-3xl text-white flex items-center gap-2">
          <User className="w-7 h-7 text-brand-400" />
          User Profile Settings
        </h1>
        <p className="text-xs sm:text-sm text-slate-400">
          Manage your personal details, credentials, and account status.
        </p>
      </div>

      {/* Profile Details */}
      <Card className="p-5 bg-[#11111f]/40 backdrop-blur-xl border border-white/6 space-y-4">
        <h3 className="font-outfit font-bold text-sm text-white flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-brand-400" />
          Personal Information
        </h3>

        <form onSubmit={handleUpdateProfile} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-400 block mb-1">Full Name</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your Name"
              className="bg-white/4 border-white/8 text-white focus:border-brand-500/50"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-400 block mb-1">Email Address</label>
            <div className="relative">
              <Input
                disabled
                value={email}
                className="bg-white/2 border-white/6 text-slate-400 pl-10 cursor-not-allowed"
              />
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            </div>
            <span className="text-[10px] text-slate-500 mt-1 block">Contact support to modify email address.</span>
          </div>

          <Button type="submit" disabled={loading} className="bg-brand-600 hover:bg-brand-500 text-white font-medium">
            Save Changes
          </Button>
        </form>
      </Card>

      {/* Change Password */}
      <Card className="p-5 bg-[#11111f]/40 backdrop-blur-xl border border-white/6 space-y-4">
        <h3 className="font-outfit font-bold text-sm text-white flex items-center gap-1.5">
          <Lock className="w-4 h-4 text-brand-400" />
          Update Credentials
        </h3>

        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-400 block mb-1">Current Password</label>
            <Input
              type="password"
              placeholder="••••••••"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="bg-white/4 border-white/8 text-white focus:border-brand-500/50"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-400 block mb-1">New Password</label>
              <Input
                type="password"
                placeholder="••••••••"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="bg-white/4 border-white/8 text-white focus:border-brand-500/50"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400 block mb-1">Confirm New Password</label>
              <Input
                type="password"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="bg-white/4 border-white/8 text-white focus:border-brand-500/50"
              />
            </div>
          </div>

          <Button type="submit" disabled={loading} className="bg-brand-600 hover:bg-brand-500 text-white font-medium">
            Change Password
          </Button>
        </form>
      </Card>

      {/* Danger Zone */}
      <Card className="p-5 bg-red-500/5 border border-red-500/15 rounded-xl space-y-4">
        <h3 className="font-outfit font-bold text-sm text-red-400 flex items-center gap-1.5">
          <ShieldAlert className="w-4 h-4" />
          Danger Zone
        </h3>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <p className="text-xs font-semibold text-slate-300">Permanently delete your account</p>
            <p className="text-[10px] text-slate-400 leading-normal max-w-sm mt-0.5">
              Once selected, all stored vector database embeddings, test history, notes, and profile settings are deleted immediately.
            </p>
          </div>
          <Button onClick={handleDeleteAccount} variant="destructive" className="bg-red-600 hover:bg-red-500 text-white gap-1.5 h-10 w-full sm:w-auto">
            <Trash2 className="w-4 h-4" />
            Delete Account
          </Button>
        </div>
      </Card>
    </div>
  );
}
