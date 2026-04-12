"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/useAuthStore";
import { supabase } from "@/lib/supabaseClient";
import {
  Lock,
  Mail,
  Trash2,
  Eye,
  EyeOff,
  CheckCircle,
  AlertCircle,
  Loader2,
} from "lucide-react";

// ─── Reusable Alert ──────────────────────────────────────────────
function Alert({ type, message }) {
  if (!message) return null;
  const isSuccess = type === "success";
  return (
    <div className={`flex items-start gap-3 px-4 py-3 rounded-lg text-sm border ${
      isSuccess
        ? "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 text-green-700 dark:text-green-400"
        : "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-700 dark:text-red-400"
    }`}>
      {isSuccess
        ? <CheckCircle size={18} className="flex-shrink-0 mt-0.5" />
        : <AlertCircle size={18} className="flex-shrink-0 mt-0.5" />}
      <p>{message}</p>
    </div>
  );
}

// ─── Section Card ────────────────────────────────────────────────
function SectionCard({ icon: Icon, title, description, children }) {
  return (
    <div className="bg-white dark:bg-[#1c2333] rounded-2xl border border-slate-200 dark:border-white/[.07] shadow-sm overflow-hidden">
      <div className="px-6 py-5 border-b border-slate-100 dark:border-white/[.06] flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-500/[.10] flex items-center justify-center">
          <Icon size={18} className="text-blue-600 dark:text-blue-400" />
        </div>
        <div>
          <h3 className="font-semibold text-slate-900 dark:text-white text-sm">{title}</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{description}</p>
        </div>
      </div>
      <div className="px-6 py-5">{children}</div>
    </div>
  );
}

// ─── Password Input ──────────────────────────────────────────────
function PasswordInput({ value, onChange, placeholder, disabled }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        type={show ? "text" : "password"}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        disabled={disabled}
        className="w-full px-4 py-3 bg-slate-50 dark:bg-[#0d1117] border border-slate-200 dark:border-white/[.10] rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-600 pr-11 disabled:opacity-50"
      />
      <button
        type="button"
        onClick={() => setShow((p) => !p)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
      >
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────
export default function AccountPage() {
  const router = useRouter();
  const { user, signOut } = useAuthStore();

  // Change Password
  const [pwForm, setPwForm]     = useState({ current: "", newPw: "", confirm: "" });
  const [pwStatus, setPwStatus] = useState({ loading: false, success: "", error: "" });

  // Change Email
  const [newEmail, setNewEmail]       = useState("");
  const [emailStatus, setEmailStatus] = useState({ loading: false, success: "", error: "" });

  // Delete Account
  const [deleteConfirm, setDeleteConfirm]           = useState("");
  const [deleteStatus, setDeleteStatus]             = useState({ loading: false, error: "" });
  const [showDeleteWarning, setShowDeleteWarning]   = useState(false);

  // ── Change Password ──────────────────────────────────────────
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwStatus({ loading: true, success: "", error: "" });
    if (!pwForm.current || !pwForm.newPw || !pwForm.confirm) {
      setPwStatus({ loading: false, success: "", error: "Please fill in all fields." }); return;
    }
    if (pwForm.newPw.length < 6) {
      setPwStatus({ loading: false, success: "", error: "New password must be at least 6 characters." }); return;
    }
    if (pwForm.newPw !== pwForm.confirm) {
      setPwStatus({ loading: false, success: "", error: "New passwords do not match." }); return;
    }
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email: user.email, password: pwForm.current });
      if (signInError) throw new Error("Current password is incorrect.");
      const { error } = await supabase.auth.updateUser({ password: pwForm.newPw });
      if (error) throw error;
      setPwStatus({ loading: false, success: "Password updated successfully.", error: "" });
      setPwForm({ current: "", newPw: "", confirm: "" });
    } catch (err) {
      setPwStatus({ loading: false, success: "", error: err.message || "Failed to update password." });
    }
  };

  // ── Change Email ─────────────────────────────────────────────
  const handleChangeEmail = async (e) => {
    e.preventDefault();
    setEmailStatus({ loading: true, success: "", error: "" });
    if (!newEmail.trim()) {
      setEmailStatus({ loading: false, success: "", error: "Please enter a new email address." }); return;
    }
    if (newEmail === user?.email) {
      setEmailStatus({ loading: false, success: "", error: "This is already your current email." }); return;
    }
    try {
      const { error } = await supabase.auth.updateUser({ email: newEmail });
      if (error) throw error;
      setEmailStatus({ loading: false, success: `Confirmation sent to ${newEmail}. Check your inbox to confirm the change.`, error: "" });
      setNewEmail("");
    } catch (err) {
      setEmailStatus({ loading: false, success: "", error: err.message || "Failed to update email." });
    }
  };

  // ── Delete Account ───────────────────────────────────────────
  const handleDeleteAccount = async () => {
    if (deleteConfirm !== user?.email) {
      setDeleteStatus({ loading: false, error: "Email does not match. Please type your email exactly." }); return;
    }
    setDeleteStatus({ loading: true, error: "" });
    try {
      const { error } = await supabase.rpc("delete_user");
      if (error) throw error;
      await signOut();
      router.push("/signup");
    } catch {
      setDeleteStatus({ loading: false, error: "To delete your account, please contact support or set up the delete_user database function." });
    }
  };

  return (
    <div className="p-5 md:p-6">
      <div className="max-w-2xl mx-auto space-y-6">

        {/* Page header */}
        <div>
          <h2 className="text-slate-900 dark:text-white font-extrabold text-lg">Account Settings</h2>
          <p className="text-slate-400 dark:text-slate-500 text-sm mt-0.5">
            Manage your login credentials and account security.
          </p>
          <div className="inline-flex items-center gap-2 mt-3 px-3 py-1.5 bg-white dark:bg-[#1c2333] border border-slate-200 dark:border-white/[.07] rounded-full text-xs text-slate-600 dark:text-slate-400">
            <Mail size={12} />
            {user?.email}
          </div>
        </div>

        {/* ── Change Password ── */}
        <SectionCard icon={Lock} title="Change Password" description="Update your password to keep your account secure.">
          <form onSubmit={handleChangePassword} className="space-y-4">
            <Alert type={pwStatus.success ? "success" : "error"} message={pwStatus.success || pwStatus.error} />
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide mb-1.5">Current Password</label>
              <PasswordInput value={pwForm.current} onChange={(e) => setPwForm((p) => ({ ...p, current: e.target.value }))} placeholder="Enter current password" disabled={pwStatus.loading} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide mb-1.5">New Password</label>
              <PasswordInput value={pwForm.newPw} onChange={(e) => setPwForm((p) => ({ ...p, newPw: e.target.value }))} placeholder="Min. 6 characters" disabled={pwStatus.loading} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide mb-1.5">Confirm New Password</label>
              <PasswordInput value={pwForm.confirm} onChange={(e) => setPwForm((p) => ({ ...p, confirm: e.target.value }))} placeholder="Repeat new password" disabled={pwStatus.loading} />
            </div>
            <button type="submit" disabled={pwStatus.loading} className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:cursor-not-allowed text-white font-bold py-3 rounded-lg transition-colors flex items-center justify-center gap-2">
              {pwStatus.loading ? <Loader2 size={18} className="animate-spin" /> : <Lock size={18} />}
              {pwStatus.loading ? "Updating..." : "Update Password"}
            </button>
          </form>
        </SectionCard>

        {/* ── Change Email ── */}
        <SectionCard icon={Mail} title="Change Email" description="A confirmation will be sent to your new email address.">
          <form onSubmit={handleChangeEmail} className="space-y-4">
            <Alert type={emailStatus.success ? "success" : "error"} message={emailStatus.success || emailStatus.error} />
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide mb-1.5">New Email Address</label>
              <input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="newemail@example.com" disabled={emailStatus.loading}
                className="w-full px-4 py-3 bg-slate-50 dark:bg-[#0d1117] border border-slate-200 dark:border-white/[.10] rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-600 disabled:opacity-50" />
            </div>
            <button type="submit" disabled={emailStatus.loading} className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:cursor-not-allowed text-white font-bold py-3 rounded-lg transition-colors flex items-center justify-center gap-2">
              {emailStatus.loading ? <Loader2 size={18} className="animate-spin" /> : <Mail size={18} />}
              {emailStatus.loading ? "Sending..." : "Update Email"}
            </button>
          </form>
        </SectionCard>

        {/* ── Delete Account ── */}
        <SectionCard icon={Trash2} title="Delete Account" description="Permanently delete your account and all associated data.">
          {!showDeleteWarning ? (
            <button onClick={() => setShowDeleteWarning(true)} className="w-full border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-900/10 hover:bg-red-100 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400 font-semibold py-3 rounded-lg transition-colors text-sm">
              Delete My Account
            </button>
          ) : (
            <div className="space-y-4">
              <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                <p className="text-sm text-red-700 dark:text-red-400 font-semibold mb-1">⚠ This action is irreversible</p>
                <p className="text-xs text-red-600 dark:text-red-500">All your businesses, invoices, clients, and data will be permanently deleted. This cannot be undone.</p>
              </div>
              <Alert type="error" message={deleteStatus.error} />
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide mb-1.5">Type your email to confirm</label>
                <input type="email" value={deleteConfirm} onChange={(e) => setDeleteConfirm(e.target.value)} placeholder={user?.email} disabled={deleteStatus.loading}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-[#0d1117] border border-red-200 dark:border-red-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-600 disabled:opacity-50" />
              </div>
              <div className="flex gap-3">
                <button onClick={() => { setShowDeleteWarning(false); setDeleteConfirm(""); setDeleteStatus({ loading: false, error: "" }); }}
                  className="flex-1 py-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0d1117] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium text-sm transition-colors">
                  Cancel
                </button>
                <button onClick={handleDeleteAccount} disabled={deleteStatus.loading || deleteConfirm !== user?.email}
                  className="flex-[2] bg-red-600 hover:bg-red-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:cursor-not-allowed text-white font-bold py-3 rounded-lg transition-colors flex items-center justify-center gap-2 text-sm">
                  {deleteStatus.loading ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                  {deleteStatus.loading ? "Deleting..." : "Permanently Delete"}
                </button>
              </div>
            </div>
          )}
        </SectionCard>

      </div>
    </div>
  );
}