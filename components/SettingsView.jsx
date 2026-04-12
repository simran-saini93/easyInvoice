"use client";

import React, { useState, useRef } from "react";
import {
  ArrowLeft, Briefcase, ChevronRight, CreditCard, HelpCircle, Plus,
  Shield, Trash2, Bell, Building2, Pencil, X,
  Loader2, Upload, ImageIcon, AlertCircle,
} from "lucide-react";
import { useInvoiceStore } from "@/store/useInvoiceStore";
import { useAuthStore } from "@/store/useAuthStore";
import { supabase } from "@/lib/supabaseClient";
import { translations } from "@/lib/i18n";
import SectionTitle from "./form/SectionTitle";

const colorClasses = {
  orange: "bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400",
  green:  "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400",
  slate:  "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
  purple: "bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400",
  blue:   "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400",
};

const CURRENCIES = [
  { symbol: "$",   label: "USD — US Dollar" },
  { symbol: "€",   label: "EUR — Euro" },
  { symbol: "£",   label: "GBP — British Pound" },
  { symbol: "CA$", label: "CAD — Canadian Dollar" },
  { symbol: "A$",  label: "AUD — Australian Dollar" },
  { symbol: "BZ$", label: "BZD — Belize Dollar" },
  { symbol: "₹",   label: "INR — Indian Rupee" },
  { symbol: "¥",   label: "JPY — Japanese Yen" },
  { symbol: "Le",  label: "SLL — Sierra Leone Leone" },
  { symbol: "₫",   label: "VND — Vietnamese Dong" },
  { symbol: "JD",  label: "JOD — Jordanian Dinar" },
];

const MAX_FILE_SIZE = 2 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const inputClass = "w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-600 text-sm";
const labelClass = "block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide mb-1.5";

// ─── Avatar colors by first letter ──────────────────────────────
const avatarColors = [
  "bg-blue-100 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400",
  "bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400",
  "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400",
  "bg-orange-100 text-orange-600 dark:bg-orange-500/20 dark:text-orange-400",
  "bg-pink-100 text-pink-600 dark:bg-pink-500/20 dark:text-pink-400",
  "bg-cyan-100 text-cyan-600 dark:bg-cyan-500/20 dark:text-cyan-400",
];

function getAvatarColor(name = "") {
  const idx = name.charCodeAt(0) % avatarColors.length;
  return avatarColors[idx];
}

// ─── Business Avatar ─────────────────────────────────────────────
function BusinessAvatar({ biz }) {
  if (biz.logo_url) {
    return (
      <div className="w-9 h-9 rounded-xl overflow-hidden flex-shrink-0">
        <img src={biz.logo_url} alt={biz.name} className="w-full h-full object-cover" />
      </div>
    );
  }
  return (
    <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 font-bold text-sm ${getAvatarColor(biz.name)}`}>
      {biz.name?.charAt(0).toUpperCase()}
    </div>
  );
}

// ─── Edit Business Form ──────────────────────────────────────────
function EditBusinessForm({ business, onSave, onCancel }) {
  const { user } = useAuthStore();
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    email: business.email || "",
    phone: business.phone || "",
    address: business.address || "",
    currency: business.currency || "$",
    logo_type: business.logo_type || "text",
    logo_text: business.logo_text || "",
    logo_url: business.logo_url || "",
    default_tax_rate: business.default_tax_rate || 0,
    default_discount_rate: business.default_discount_rate || 0,
  });

  const [logoPreview, setLogoPreview] = useState(business.logo_url || null);
  const [logoStoragePath, setLogoStoragePath] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (field, value) => {
    setError(""); setUploadError("");
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError("");
    if (!ALLOWED_TYPES.includes(file.type)) { setUploadError("Only JPG, PNG, or WebP."); return; }
    if (file.size > MAX_FILE_SIZE) { setUploadError("Image must be under 2MB."); return; }
    setLogoPreview(URL.createObjectURL(file));
    setUploading(true);
    try {
      const ext = file.name.split(".").pop();
      const filePath = `${user.id}/logo-${Date.now()}.${ext}`;
      if (logoStoragePath) await supabase.storage.from("logos").remove([logoStoragePath]);
      const { error: uploadErr } = await supabase.storage.from("logos").upload(filePath, file, { upsert: true });
      if (uploadErr) throw uploadErr;
      const { data } = supabase.storage.from("logos").getPublicUrl(filePath);
      setLogoStoragePath(filePath);
      setForm((prev) => ({ ...prev, logo_url: data.publicUrl }));
    } catch {
      setUploadError("Upload failed. Please try again.");
      setLogoPreview(business.logo_url || null);
    } finally { setUploading(false); }
  };

  const handleRemoveLogo = async () => {
    if (logoStoragePath) { await supabase.storage.from("logos").remove([logoStoragePath]); setLogoStoragePath(null); }
    setLogoPreview(null);
    setForm((prev) => ({ ...prev, logo_url: "" }));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSave = async () => {
    setSaving(true); setError("");
    try {
      const { error: updateError } = await supabase.from("businesses").update({
        email: form.email, phone: form.phone, address: form.address,
        currency: form.currency, logo_type: form.logo_type,
        logo_text: form.logo_text, logo_url: form.logo_url || null,
        default_tax_rate: form.default_tax_rate,
        default_discount_rate: form.default_discount_rate,
      }).eq("id", business.id);
      if (updateError) throw updateError;
      await useAuthStore.getState().loadBusinesses();
      onSave();
    } catch (err) {
      setError(err.message || "Failed to save changes.");
    } finally { setSaving(false); }
  };

  return (
    <div className="p-6 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-700">
      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-4">Editing — {business.name}</p>
      <div className="grid grid-cols-2 gap-4">
        {error && (
          <div className="col-span-2 flex items-start gap-2 px-3 py-2.5 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-600 dark:text-red-400">
            <AlertCircle size={16} className="flex-shrink-0 mt-0.5" /> {error}
          </div>
        )}
        <div><label className={labelClass}>Email</label><input type="email" value={form.email} onChange={(e) => handleChange("email", e.target.value)} placeholder="business@example.com" className={inputClass} /></div>
        <div><label className={labelClass}>Phone</label><input type="tel" value={form.phone} onChange={(e) => handleChange("phone", e.target.value)} placeholder="+1 234 567 8900" className={inputClass} /></div>
        <div className="col-span-2"><label className={labelClass}>Address</label><textarea value={form.address} onChange={(e) => handleChange("address", e.target.value)} placeholder="123 Main St, City, Country" rows={2} className={`${inputClass} resize-none`} /></div>

        <div>
          <label className={labelClass}>Currency</label>
          <select value={form.currency} onChange={(e) => handleChange("currency", e.target.value)} className={inputClass}>
            {CURRENCIES.map((c) => <option key={c.symbol} value={c.symbol} className="bg-white dark:bg-slate-900">{c.symbol} — {c.label}</option>)}
          </select>
        </div>
        <div>
          <label className={labelClass}>Logo Style</label>
          <div className="grid grid-cols-2 gap-2">
            {["text", "image"].map((type) => (
              <button key={type} onClick={() => handleChange("logo_type", type)}
                className={`py-3 rounded-lg border text-sm font-medium transition-all ${form.logo_type === type ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400" : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400"}`}>
                {type === "text" ? "Text" : "Image"}
              </button>
            ))}
          </div>
        </div>

        {form.logo_type === "text" && (
          <div><label className={labelClass}>Logo Text</label><input type="text" value={form.logo_text} onChange={(e) => handleChange("logo_text", e.target.value)} placeholder={business.name} className={inputClass} /></div>
        )}

        {form.logo_type === "image" && (
          <div className="col-span-2">
            <label className={labelClass}>Logo Image</label>
            <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFileSelect} className="hidden" />
            {uploadError && <div className="mb-2 text-xs text-red-600 dark:text-red-400 flex items-center gap-1.5"><AlertCircle size={14} /> {uploadError}</div>}
            {logoPreview ? (
              <div className="relative w-full h-24 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden bg-white dark:bg-slate-900 flex items-center justify-center">
                <img src={logoPreview} alt="Logo" className="max-h-full max-w-full object-contain p-2" />
                {uploading && <div className="absolute inset-0 bg-white/70 dark:bg-slate-900/70 flex items-center justify-center"><Loader2 size={20} className="animate-spin text-blue-600" /></div>}
                {!uploading && <button onClick={handleRemoveLogo} className="absolute top-2 right-2 w-6 h-6 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center"><X size={12} /></button>}
              </div>
            ) : (
              <button onClick={() => fileInputRef.current?.click()} className="w-full h-24 rounded-lg border-2 border-dashed border-slate-300 dark:border-slate-600 hover:border-blue-400 bg-slate-50 dark:bg-slate-900 flex flex-col items-center justify-center gap-1.5 group transition-all">
                <ImageIcon size={18} className="text-slate-400 group-hover:text-blue-500" />
                <span className="text-xs text-slate-500 group-hover:text-blue-500">Click to upload</span>
              </button>
            )}
            {logoPreview && !uploading && (
              <button onClick={() => fileInputRef.current?.click()} className="mt-1.5 w-full py-1.5 text-xs text-slate-500 hover:text-blue-600 flex items-center justify-center gap-1.5 transition-colors">
                <Upload size={12} /> Change image
              </button>
            )}
          </div>
        )}

        <div><label className={labelClass}>Default Tax Rate (%)</label><input type="number" min="0" max="100" step="0.1" value={form.default_tax_rate} onChange={(e) => handleChange("default_tax_rate", parseFloat(e.target.value) || 0)} className={inputClass} /></div>
        <div><label className={labelClass}>Default Discount Rate (%)</label><input type="number" min="0" max="100" step="0.1" value={form.default_discount_rate} onChange={(e) => handleChange("default_discount_rate", parseFloat(e.target.value) || 0)} className={inputClass} /></div>

        <div className="col-span-2 flex gap-2 pt-1">
          <button onClick={onCancel} className="flex-1 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-medium text-sm transition-colors">Cancel</button>
          <button onClick={handleSave} disabled={saving || uploading} className="flex-[2] py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:cursor-not-allowed text-white font-bold rounded-lg text-sm flex items-center justify-center gap-2 transition-colors">
            {saving ? <><Loader2 size={16} className="animate-spin" /> Saving...</> : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Add Business Form ───────────────────────────────────────────
function AddBusinessForm({ onSave, onCancel }) {
  const { createBusiness, loading } = useAuthStore();
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  const handleAdd = async () => {
    if (!name.trim()) { setError("Business name is required."); return; }
    setError("");
    const result = await createBusiness({ name: name.trim() });
    if (result.success) onSave();
    else setError(result.error || "Failed to create business.");
  };

  return (
    <div className="p-6 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-700">
      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-4">New Business</p>
      <div className="flex gap-3">
        <div className="flex-1">
          {error && <p className="text-xs text-red-500 mb-1.5">{error}</p>}
          <input
            type="text" value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
            placeholder="e.g. Acme Studio"
            autoFocus
            className={inputClass}
          />
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1.5">You can edit all other details after creating.</p>
        </div>
        <div className="flex flex-col gap-2">
          <button onClick={handleAdd} disabled={loading} className="px-4 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold rounded-lg text-sm flex items-center gap-2 transition-colors whitespace-nowrap">
            {loading ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
            {loading ? "Creating..." : "Create"}
          </button>
          <button onClick={onCancel} className="px-4 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-medium text-sm rounded-lg transition-colors text-center">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main SettingsView ───────────────────────────────────────────
export default function SettingsView() {
  const lang = useInvoiceStore((s) => s.lang);
  const t = (k) => translations[lang]?.[k] || k;
  const activeSettingsTab = useInvoiceStore((s) => s.activeSettingsTab);
  const setActiveSettingsTab = useInvoiceStore((s) => s.setActiveSettingsTab);
  const setStep = useInvoiceStore((s) => s.setStep);
  const savedServices = useInvoiceStore((s) => s.savedServices);
  const newService = useInvoiceStore((s) => s.newService);
  const setNewServiceField = useInvoiceStore((s) => s.setNewServiceField);
  const addService = useInvoiceStore((s) => s.addService);
  const deleteService = useInvoiceStore((s) => s.deleteService);
  const currency = useInvoiceStore((s) => s.currency);
  const { businesses, business: activeBusiness, selectBusiness, deleteBusiness } = useAuthStore();

  const [editingId, setEditingId] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const handleDelete = async (id) => {
    if (!confirm("Delete this business? This cannot be undone.")) return;
    setDeletingId(id);
    await deleteBusiness(id);
    setDeletingId(null);
  };

  // ── Profile sub-view ─────────────────────────────────────────────
  if (activeSettingsTab === "profile") {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        <button onClick={() => setActiveSettingsTab("main")} className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-medium hover:underline text-sm">
          <ArrowLeft size={15} /> Back to Settings
        </button>

        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Business Profiles</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{businesses.length} business{businesses.length !== 1 ? "es" : ""}</p>
          </div>
          {!showAddForm && (
            <button
              onClick={() => { setShowAddForm(true); setEditingId(null); }}
              className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors shadow-sm"
            >
              <Plus size={15} /> Add Business
            </button>
          )}
        </div>

        {/* Table card */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">

          {/* Add form */}
          {showAddForm && (
            <AddBusinessForm onSave={() => setShowAddForm(false)} onCancel={() => setShowAddForm(false)} />
          )}

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700">
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Business</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Email</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Currency</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Status</th>
                  <th className="px-5 py-3 text-right text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {businesses.length === 0 && !showAddForm && (
                  <tr>
                    <td colSpan="5" className="px-5 py-12 text-center">
                      <Building2 size={32} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
                      <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">No businesses yet</p>
                      <p className="text-slate-400 dark:text-slate-500 text-xs mt-1">Click "Add Business" to get started</p>
                    </td>
                  </tr>
                )}
                {businesses.map((biz) => {
                  const isActive = activeBusiness?.id === biz.id;
                  const isEditing = editingId === biz.id;
                  const isDeleting = deletingId === biz.id;

                  return (
                    <React.Fragment key={biz.id}>
                      <tr className={`transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/40 ${
                        isActive ? "bg-emerald-50/50 dark:bg-emerald-900/10" : ""
                      }`}>
                        {/* Business name + avatar */}
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <BusinessAvatar biz={biz} />
                            <span className={`font-semibold text-sm ${isActive ? "text-slate-900 dark:text-white" : "text-slate-700 dark:text-slate-200"}`}>
                              {biz.name}
                            </span>
                          </div>
                        </td>

                        {/* Email */}
                        <td className="px-5 py-3.5 text-sm text-slate-500 dark:text-slate-400">
                          {biz.email || <span className="text-slate-300 dark:text-slate-600">—</span>}
                        </td>

                        {/* Currency */}
                        <td className="px-5 py-3.5 text-sm font-mono text-slate-500 dark:text-slate-400">
                          {biz.currency || "$"}
                        </td>

                        {/* Status */}
                        <td className="px-5 py-3.5">
                          {isActive ? (
                            <span className="inline-flex items-center gap-1.5 bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-xs font-bold px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-500/20">
                              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 text-xs font-semibold px-2.5 py-1 rounded-full">
                              Inactive
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="px-5 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {!isActive && (
                              <button
                                onClick={() => selectBusiness(biz.id)}
                                className="text-xs px-2.5 py-1.5 bg-slate-100 dark:bg-slate-700 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 hover:text-emerald-600 dark:hover:text-emerald-400 text-slate-600 dark:text-slate-300 rounded-lg font-semibold transition-colors"
                              >
                                Switch
                              </button>
                            )}
                            <button
                              onClick={() => { setEditingId(isEditing ? null : biz.id); setShowAddForm(false); }}
                              className="p-2 rounded-lg text-slate-400 dark:text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                              title="Edit"
                            >
                              {isEditing ? <X size={15} /> : <Pencil size={15} />}
                            </button>
                            <button
                              onClick={() => handleDelete(biz.id)}
                              disabled={isDeleting}
                              className="p-2 rounded-lg text-slate-400 dark:text-slate-500 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-50 transition-colors"
                              title="Delete"
                            >
                              {isDeleting ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Edit form row */}
                      {isEditing && (
                        <tr>
                          <td colSpan="5" className="p-0">
                            <EditBusinessForm
                              business={biz}
                              onSave={() => setEditingId(null)}
                              onCancel={() => setEditingId(null)}
                            />
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // ── Services sub-view ────────────────────────────────────────────
  if (activeSettingsTab === "services") {
    return (
      <div className="max-w-xl mx-auto space-y-6">
        <button onClick={() => setActiveSettingsTab("main")} className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-medium hover:underline text-sm">
          <ArrowLeft size={15} /> Back to Settings
        </button>
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700">
          <SectionTitle icon={Briefcase} title={t("manageServices")} />
          <div className="flex gap-2 mb-6">
            <input type="text" placeholder={t("serviceName")} className="flex-1 p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded focus:outline-none focus:border-blue-500 text-sm text-slate-900 dark:text-white" value={newService.name} onChange={(e) => setNewServiceField("name", e.target.value)} />
            <input type="number" placeholder={t("rate")} className="w-24 p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded focus:outline-none focus:border-blue-500 text-sm text-slate-900 dark:text-white" value={newService.rate} onChange={(e) => setNewServiceField("rate", e.target.value)} />
            <button onClick={addService} className="bg-blue-600 text-white px-4 py-2 rounded font-bold hover:bg-blue-700"><Plus size={20} /></button>
          </div>
          <div className="space-y-2">
            <h4 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">{t("myServices")}</h4>
            {savedServices.length === 0 ? (
              <p className="text-slate-400 text-sm text-center py-4">{t("noServices")}</p>
            ) : (
              savedServices.map((s) => (
                <div key={s.id} className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-700 rounded">
                  <div>
                    <p className="font-bold text-slate-700 dark:text-slate-200 text-sm">{s.name}</p>
                    <p className="text-xs text-slate-500">{currency}{s.rate}</p>
                  </div>
                  <button onClick={() => deleteService(s.id)} className="text-red-500 hover:text-red-700"><Trash2 size={16} /></button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── Main menu ────────────────────────────────────────────────────
  return (
    <div className="max-w-xl mx-auto space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
      <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-6">{t("settings")}</h2>

      <div className="bg-white dark:bg-slate-800 rounded-xl overflow-hidden shadow-sm border border-slate-100 dark:border-slate-700">
        <div className="p-4 border-b border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50">
          <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Account</h3>
        </div>
        <button onClick={() => setActiveSettingsTab("profile")} className="w-full flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors border-b border-slate-100 dark:border-slate-700 text-left">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${colorClasses.blue}`}><Building2 size={20} /></div>
            <div>
              <p className="font-medium text-slate-700 dark:text-slate-200">Business Profiles</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{businesses.length} business{businesses.length !== 1 ? "es" : ""} · Active: {activeBusiness?.name || "None"}</p>
            </div>
          </div>
          <ChevronRight size={18} className="text-slate-400" />
        </button>
        <button onClick={() => setActiveSettingsTab("services")} className="w-full flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors text-left">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${colorClasses.purple}`}><Briefcase size={20} /></div>
            <div>
              <p className="font-medium text-slate-700 dark:text-slate-200">{t("manageServices")}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Edit saved services</p>
            </div>
          </div>
          <ChevronRight size={18} className="text-slate-400" />
        </button>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl overflow-hidden shadow-sm border border-slate-100 dark:border-slate-700">
        <div className="p-4 border-b border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50">
          <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">General</h3>
        </div>
        {[
          { icon: Bell, label: t("notifications"), sub: "Manage alerts", color: "orange" },
          { icon: CreditCard, label: t("subscription"), sub: "Free Plan", color: "green" },
        ].map((item, i) => (
          <button key={i} className="w-full flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors border-b border-slate-100 dark:border-slate-700 last:border-0 text-left">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${colorClasses[item.color]}`}><item.icon size={20} /></div>
              <div>
                <p className="font-medium text-slate-700 dark:text-slate-200">{item.label}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{item.sub}</p>
              </div>
            </div>
            <ChevronRight size={18} className="text-slate-400" />
          </button>
        ))}
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl overflow-hidden shadow-sm border border-slate-100 dark:border-slate-700">
        <div className="p-4 border-b border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50">
          <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Support</h3>
        </div>
        {[
          { icon: HelpCircle, label: t("helpSupport"), color: "slate" },
          { icon: Shield, label: t("privacyPolicy"), color: "slate" },
        ].map((item, i) => (
          <button key={i} className="w-full flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors border-b border-slate-100 dark:border-slate-700 last:border-0 text-left">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${colorClasses[item.color]}`}><item.icon size={20} /></div>
              <p className="font-medium text-slate-700 dark:text-slate-200">{item.label}</p>
            </div>
            <ChevronRight size={18} className="text-slate-400" />
          </button>
        ))}
      </div>

      <button onClick={() => setStep("form")} className="w-full mt-8 py-4 text-center text-blue-600 dark:text-blue-400 font-bold hover:underline">
        {t("backToEditor")}
      </button>
    </div>
  );
}