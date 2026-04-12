"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Pencil, Trash2, CheckCircle, Building2, Loader2, AlertCircle, X, Camera, ImageOff } from "lucide-react";
import { useRef } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useAuthStore }        from "@/store/useAuthStore";
import { CURRENCIES, getBusinessAvatarColor } from "@/lib/constants";
import CustomFieldsEditor      from "@/components/CustomFieldsEditor";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const EMPTY_FORM = {
  name: "", email: "", phone: "", address: "",
  currency: "USD", default_tax_rate: "0", default_discount_rate: "0",
  custom_fields: [],
  invoice_number: "INV-001",
};

function parseInvoiceNumber(value) {
  const trimmed = (value || "").trim();

  // No dash = only a number, no prefix
  if (!trimmed.includes("-")) {
    const num = parseInt(trimmed, 10);
    return {
      invoice_prefix:  "",
      invoice_counter: isNaN(num) ? 0 : Math.max(0, num - 1),
    };
  }

  const match = trimmed.match(/^(.*)-(\d+)$/);
  if (!match) return { invoice_prefix: "INV", invoice_counter: 0 };
  return {
    invoice_prefix:  match[1].toUpperCase(),
    invoice_counter: Math.max(0, parseInt(match[2], 10) - 1),
  };
}

function validate(form) {
  if (!form.name.trim()) return "Business name is required.";
  const tax  = parseFloat(form.default_tax_rate);
  const disc = parseFloat(form.default_discount_rate);
  if (isNaN(tax)  || tax  < 0 || tax  > 100) return "Tax rate must be between 0 and 100.";
  if (isNaN(disc) || disc < 0 || disc > 100) return "Discount rate must be between 0 and 100.";
  return null;
}

// ─── Shared sub-components ────────────────────────────────────────────────────

function AlertBanner({ message, onClose }) {
  if (!message) return null;
  return (
    <div className="flex items-start gap-3 px-4 py-3 rounded-xl text-sm border bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-700 dark:text-red-400">
      <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
      <span className="flex-1">{message}</span>
      {onClose && <button onClick={onClose} className="opacity-60 hover:opacity-100"><X size={14} /></button>}
    </div>
  );
}

function Label({ children, required }) {
  return (
    <label className="block text-[11px] font-bold uppercase tracking-[.05em] text-slate-500 dark:text-slate-400 mb-1.5">
      {children}{required && <span className="text-red-500 ml-0.5">*</span>}
    </label>
  );
}

// ─── Business Modal ───────────────────────────────────────────────────────────

function BusinessModal({ open, mode, initial, onClose, onSave, saving }) {
  const [form, setForm]   = useState(EMPTY_FORM);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setForm(
      mode === "edit" && initial
        ? {
            name:                  initial.name                  || "",
            email:                 initial.email                 || "",
            phone:                 initial.phone                 || "",
            address:               initial.address               || "",
            currency:              initial.currency              || "USD",
            default_tax_rate:      String(initial.default_tax_rate      ?? 0),
            default_discount_rate: String(initial.default_discount_rate ?? 0),
            custom_fields:         Array.isArray(initial.custom_fields) ? initial.custom_fields : [],
            invoice_number:        (() => {
              const p = initial.invoice_prefix;
              const c = initial.invoice_counter || 0;
              const n = c + 1;
              if (!p) return String(n).padStart(3, "0");
              return p + "-" + String(n).padStart(3, "0");
            })(),
          }
        : EMPTY_FORM
    );
  }, [open, mode, initial]);

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handleSave = () => {
    const err = validate(form);
    if (err) { setError(err); return; }
    setError(null);
    onSave(form);
  };

  if (!open) return null;

  // Derive prefix and series from invoice_number
  const hasPrefix = form.invoice_number.includes("-");
  const prefixVal = hasPrefix ? form.invoice_number.split("-")[0] : "";
  const seriesVal = hasPrefix
    ? form.invoice_number.split("-").slice(1).join("-")
    : form.invoice_number;

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bg-white dark:bg-[#161b22] rounded-2xl w-full max-w-[540px] max-h-[90vh] overflow-y-auto shadow-2xl">

        <div className="flex items-center justify-between px-6 pt-6 pb-0">
          <h3 className="text-slate-900 dark:text-white font-extrabold text-[16px]">
            {mode === "add" ? "Add Business" : "Edit Business"}
          </h3>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 dark:border-white/10 text-slate-400 hover:text-slate-600 transition-colors">
            <X size={15} />
          </button>
        </div>

        <div className="px-6 py-5 flex flex-col gap-4">
          {error && <AlertBanner message={error} onClose={() => setError(null)} />}

          {/* Basic info */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label required>Business Name</Label>
              <input className="inp" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Acme Studio" autoFocus />
            </div>
            <div>
              <Label>Email</Label>
              <input className="inp" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="hello@business.com" />
            </div>
            <div>
              <Label>Phone</Label>
              <input className="inp" value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+1 555 0000" />
            </div>
            <div>
              <Label>Address</Label>
              <input className="inp" value={form.address} onChange={(e) => set("address", e.target.value)} placeholder="123 Main St" />
            </div>
          </div>

          {/* Invoice defaults */}
          <div className="bg-slate-50 dark:bg-[#0d1117] border border-slate-200 dark:border-white/[.07] rounded-xl p-4">
            <p className="text-[11px] font-bold uppercase tracking-[.06em] text-slate-400 mb-3">Invoice Defaults</p>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-[.05em] text-slate-500 dark:text-slate-400 mb-1.5">Invoice Prefix</label>
                <input
                  className="inp font-mono uppercase"
                  value={prefixVal}
                  onChange={(e) => {
                    const prefix = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
                    const series = seriesVal || "001";
                    set("invoice_number", prefix ? prefix + "-" + series : series);
                  }}
                  placeholder="INV (optional)"
                  maxLength={10}
                />
                <p className="text-[11px] text-slate-400 mt-1">Leave empty for number only</p>
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-[.05em] text-slate-500 dark:text-slate-400 mb-1.5">Starting Number</label>
                <input
                  className="inp font-mono"
                  value={seriesVal}
                  onChange={(e) => {
                    const series = e.target.value.replace(/[^0-9]/g, "");
                    set("invoice_number", prefixVal ? prefixVal + "-" + series : series);
                  }}
                  placeholder="001"
                  maxLength={10}
                />
                <p className="text-[11px] text-slate-400 mt-1">e.g. 001, 078</p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label>Currency</Label>
                <select className="inp" value={form.currency} onChange={(e) => set("currency", e.target.value)}>
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>{c.code} — {c.label.split("—")[1]?.trim()}</option>
                  ))}
                </select>
              </div>
              <div>
                <Label>Tax %</Label>
                <input className="inp" type="number" min="0" max="100" step="0.01" value={form.default_tax_rate} onChange={(e) => set("default_tax_rate", e.target.value)} />
              </div>
              <div>
                <Label>Discount %</Label>
                <input className="inp" type="number" min="0" max="100" step="0.01" value={form.default_discount_rate} onChange={(e) => set("default_discount_rate", e.target.value)} />
              </div>
            </div>
          </div>

          {/* Custom fields */}
          <div className="border border-slate-200 dark:border-white/[.07] rounded-xl p-4">
            <CustomFieldsEditor
              fields={form.custom_fields}
              onChange={(fields) => set("custom_fields", fields)}
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-1">
            <button onClick={onClose} className="flex-1 py-[11px] rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 font-semibold text-[13px] hover:bg-slate-50 dark:hover:bg-white/[.04] transition-colors">
              Cancel
            </button>
            <button onClick={handleSave} disabled={saving} className="flex-[2] py-[11px] rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold text-[13px] flex items-center justify-center gap-2 transition-colors">
              {saving && <Loader2 size={14} className="animate-spin" />}
              {mode === "add" ? "Save Business" : "Save Changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Delete Modal ─────────────────────────────────────────────────────────────

function DeleteModal({ open, name, onClose, onConfirm, deleting }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bg-white dark:bg-[#161b22] rounded-2xl w-full max-w-[380px] p-6 shadow-2xl">
        <div className="w-12 h-12 rounded-[14px] bg-red-50 dark:bg-red-500/10 flex items-center justify-center mb-4">
          <Trash2 size={22} className="text-red-500" />
        </div>
        <h3 className="text-slate-900 dark:text-white font-extrabold text-[16px] mb-1.5">Delete Business?</h3>
        <p className="text-slate-500 dark:text-slate-400 text-[13px] mb-5">
          This will permanently delete <strong className="text-slate-700 dark:text-slate-200">{name}</strong> and all its data. This cannot be undone.
        </p>
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-[11px] rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 font-semibold text-[13px] hover:bg-slate-50 dark:hover:bg-white/[.04] transition-colors">Cancel</button>
          <button onClick={onConfirm} disabled={deleting} className="flex-1 py-[11px] rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-bold text-[13px] flex items-center justify-center gap-2 transition-colors">
            {deleting && <Loader2 size={14} className="animate-spin" />} Delete
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Business Avatar with Logo Upload ─────────────────────────────────────────

function BusinessAvatar({ biz, color, onLogoChange, userId }) {
  const fileRef     = useRef(null);
  const [hover,     setHover]     = useState(false);
  const [uploading, setUploading] = useState(false);

  const hasLogo = !!biz.logo_image_url;

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];
    if (!validTypes.includes(file.type)) { alert("Please upload a PNG, JPG, WebP, or SVG file."); return; }
    if (file.size > 2 * 1024 * 1024)    { alert("Image must be under 2MB.");                      return; }

    setUploading(true);
    try {
      const ext      = file.name.split(".").pop();
      const filePath = `${userId}/${biz.id}/logo.${ext}`;
      const { error: uploadError } = await supabase.storage.from("logos").upload(filePath, file, { upsert: true, contentType: file.type });
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from("logos").getPublicUrl(filePath);
      await onLogoChange(biz.id, `${data.publicUrl}?t=${Date.now()}`);
    } catch (err) {
      alert(`Upload failed: ${err.message}`);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleRemove = async (e) => {
    e.stopPropagation();
    setUploading(true);
    try {
      await supabase.storage.from("logos").remove([
        `${userId}/${biz.id}/logo.png`, `${userId}/${biz.id}/logo.jpg`,
        `${userId}/${biz.id}/logo.jpeg`, `${userId}/${biz.id}/logo.webp`,
        `${userId}/${biz.id}/logo.svg`,
      ]);
      await onLogoChange(biz.id, null);
    } catch (err) {
      alert(`Remove failed: ${err.message}`);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="relative w-12 h-12 flex-shrink-0 cursor-pointer" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} onClick={() => !hasLogo && fileRef.current?.click()}>
      {hasLogo
        ? <img src={biz.logo_image_url} alt={biz.name} className="w-12 h-12 rounded-[14px] object-cover" />
        : <div className="w-12 h-12 rounded-[14px] flex items-center justify-center text-white font-extrabold text-xl" style={{ background: color }}>{biz.name.charAt(0).toUpperCase()}</div>
      }
      {(hover || uploading) && (
        <div className="absolute inset-0 rounded-[14px] bg-black/60 flex items-center justify-center gap-1.5">
          {uploading ? <Loader2 size={16} className="text-white animate-spin" /> : (
            <>
              <button onClick={(e) => { e.stopPropagation(); fileRef.current?.click(); }} className="p-1 rounded-lg hover:bg-white/20 text-white" title="Upload logo"><Camera size={14} /></button>
              {hasLogo && <button onClick={handleRemove} className="p-1 rounded-lg hover:bg-white/20 text-white" title="Remove logo"><ImageOff size={14} /></button>}
            </>
          )}
        </div>
      )}
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="hidden" onChange={handleFileChange} />
    </div>
  );
}

// ─── Business Card ────────────────────────────────────────────────────────────

function BusinessCard({ biz, index, isActive, onEdit, onDelete, onSetActive, setActiveLoading, onLogoChange, userId }) {
  const color    = getBusinessAvatarColor(index);
  const currency = CURRENCIES.find((c) => c.code === biz.currency);

  return (
    <div className="bg-white dark:bg-[#1c2333] border border-slate-200 dark:border-white/[.07] rounded-2xl p-5 flex flex-col gap-4 relative">
      {isActive && (
        <span className="absolute top-4 right-4 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-500/20">● Active</span>
      )}
      <div className="flex items-center gap-3 pr-16">
        <BusinessAvatar biz={biz} color={color} onLogoChange={onLogoChange} userId={userId} />
        <div className="min-w-0">
          <h3 className="text-slate-900 dark:text-white font-bold text-[15px] truncate">{biz.name}</h3>
          {biz.email && <p className="text-slate-400 text-[12px] truncate mt-0.5">{biz.email}</p>}
        </div>
      </div>
      <div className="grid grid-cols-3 bg-slate-50 dark:bg-[#0d1117] rounded-xl overflow-hidden border border-slate-100 dark:border-white/[.05]">
        {[
          { label: "Currency", value: currency?.code || biz.currency || "—" },
          { label: "Tax",      value: `${parseFloat(biz.default_tax_rate      || 0).toFixed(1)}%` },
          { label: "Discount", value: `${parseFloat(biz.default_discount_rate || 0).toFixed(1)}%` },
        ].map((item, i) => (
          <div key={item.label} className={`py-3 text-center ${i > 0 ? "border-l border-slate-100 dark:border-white/[.05]" : ""}`}>
            <p className="text-[10px] font-bold uppercase tracking-[.06em] text-slate-400">{item.label}</p>
            <p className="text-slate-900 dark:text-white font-extrabold text-[15px] mt-1">{item.value}</p>
          </div>
        ))}
      </div>
      {Array.isArray(biz.custom_fields) && biz.custom_fields.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {biz.custom_fields.slice(0, 3).map((cf, i) => cf.label && (
            <span key={i} className="inline-flex items-center gap-1 bg-slate-100 dark:bg-white/[.05] text-slate-500 dark:text-slate-400 text-[11px] font-medium px-2 py-0.5 rounded-md">{cf.label}</span>
          ))}
          {biz.custom_fields.length > 3 && <span className="text-[11px] text-slate-400">+{biz.custom_fields.length - 3} more</span>}
        </div>
      )}
      <div className="flex gap-2">
        <button onClick={() => onEdit(biz)} className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 dark:border-white/[.08] text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/[.04] text-[12px] font-semibold transition-colors">
          <Pencil size={13} /> Edit
        </button>
        {isActive ? (
          <div className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-blue-600 text-white text-[12px] font-bold cursor-default select-none">
            <CheckCircle size={13} /> Active
          </div>
        ) : (
          <button onClick={() => onSetActive(biz.id)} disabled={setActiveLoading === biz.id} className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 dark:border-white/[.08] text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/[.04] text-[12px] font-semibold transition-colors disabled:opacity-50">
            {setActiveLoading === biz.id ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle size={13} />} Set Active
          </button>
        )}
        <button onClick={() => onDelete(biz)} className="flex-shrink-0 w-9 flex items-center justify-center rounded-xl border border-red-200 dark:border-red-500/20 bg-red-50 dark:bg-red-500/[.06] hover:bg-red-100 dark:hover:bg-red-500/10 text-red-500 transition-colors">
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function BusinessesPage() {
  const businesses     = useAuthStore((s) => s.businesses);
  const activeBusiness = useAuthStore((s) => s.business);
  const loading        = useAuthStore((s) => s.loading);
  const error          = useAuthStore((s) => s.error);
  const user           = useAuthStore((s) => s.user);
  const createBusiness = useAuthStore((s) => s.createBusiness);
  const updateBusiness = useAuthStore((s) => s.updateBusiness);
  const deleteBusiness = useAuthStore((s) => s.deleteBusiness);
  const selectBusiness = useAuthStore((s) => s.selectBusiness);
  const clearError     = useAuthStore((s) => s.clearError);

  const [modal,            setModal]            = useState({ open: false, mode: "add", data: null });
  const [deleteModal,      setDeleteModal]      = useState({ open: false, data: null });
  const [saving,           setSaving]           = useState(false);
  const [deleting,         setDeleting]         = useState(false);
  const [setActiveLoading, setSetActiveLoading] = useState(null);
  const [toast,            setToast]            = useState(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const showToast = (msg, type = "success") => setToast({ msg, type });

  const handleSave = useCallback(async (form) => {
    setSaving(true);
    const payload = {
      name:                  form.name.trim(),
      email:                 form.email?.trim()    || null,
      phone:                 form.phone?.trim()    || null,
      address:               form.address?.trim()  || null,
      currency:              form.currency,
      default_tax_rate:      parseFloat(form.default_tax_rate)      || 0,
      default_discount_rate: parseFloat(form.default_discount_rate) || 0,
      custom_fields:         form.custom_fields.filter((cf) => cf.label?.trim()),
      ...parseInvoiceNumber(form.invoice_number),
    };
    const result = modal.mode === "add"
      ? await createBusiness(payload)
      : await updateBusiness(payload);
    setSaving(false);
    if (result.success) {
      setModal({ open: false, mode: "add", data: null });
      showToast(modal.mode === "add" ? "Business created." : "Business updated.");
    } else {
      showToast(result.error || "Something went wrong.", "error");
    }
  }, [modal.mode, createBusiness, updateBusiness]);

  const handleDelete = useCallback(async () => {
    if (!deleteModal.data) return;
    setDeleting(true);
    const result = await deleteBusiness(deleteModal.data.id);
    setDeleting(false);
    if (result.success) {
      setDeleteModal({ open: false, data: null });
      showToast("Business deleted.");
    } else {
      showToast(result.error || "Failed to delete.", "error");
    }
  }, [deleteModal.data, deleteBusiness]);

  const handleSetActive = useCallback(async (id) => {
    setSetActiveLoading(id);
    selectBusiness(id);
    await new Promise((r) => setTimeout(r, 300));
    setSetActiveLoading(null);
    showToast("Active business switched.");
  }, [selectBusiness]);

  const handleLogoChange = useCallback(async (bizId, logoUrl) => {
    const result = await updateBusiness({ id: bizId, logo_image_url: logoUrl });
    if (result?.success) showToast(logoUrl ? "Logo updated." : "Logo removed.");
    else showToast(result?.error || "Failed to update logo.", "error");
  }, [updateBusiness]);

  return (
    <div className="p-5 md:p-6">
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg text-sm font-semibold ${toast.type === "error" ? "bg-red-600 text-white" : "bg-slate-900 dark:bg-white text-white dark:text-slate-900"}`}>
          {toast.type === "error" ? <AlertCircle size={15} /> : <CheckCircle size={15} />}
          {toast.msg}
        </div>
      )}

      {error && <div className="mb-4"><AlertBanner message={error} onClose={clearError} /></div>}

      <div className="flex items-start justify-between mb-6 flex-wrap gap-3">
        <div>
          <h2 className="text-slate-900 dark:text-white font-extrabold text-xl">Businesses</h2>
          <p className="text-slate-400 dark:text-slate-500 text-sm mt-0.5">Manage your business profiles</p>
        </div>
        <button onClick={() => setModal({ open: true, mode: "add", data: null })} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-bold px-4 py-2.5 rounded-xl transition-colors shadow-sm shadow-blue-200 dark:shadow-blue-900/30">
          <Plus size={14} strokeWidth={2.5} /> Add Business
        </button>
      </div>

      {loading && businesses.length === 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2].map((i) => <div key={i} className="bg-white dark:bg-[#1c2333] border border-slate-200 dark:border-white/[.07] rounded-2xl h-[240px] animate-pulse" />)}
        </div>
      )}

      {!loading && businesses.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-white/[.05] flex items-center justify-center mb-4">
            <Building2 size={26} className="text-slate-400" />
          </div>
          <h3 className="text-slate-900 dark:text-white font-bold text-[15px] mb-1">No businesses yet</h3>
          <p className="text-slate-400 text-sm mb-5">Add your first business profile to get started.</p>
          <button onClick={() => setModal({ open: true, mode: "add", data: null })} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-bold px-4 py-2.5 rounded-xl transition-colors">
            <Plus size={14} strokeWidth={2.5} /> Add Business
          </button>
        </div>
      )}

      {businesses.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {businesses.map((biz, i) => (
            <BusinessCard
              key={biz.id} biz={biz} index={i}
              isActive={activeBusiness?.id === biz.id}
              onEdit={(b)   => setModal({ open: true, mode: "edit", data: b })}
              onDelete={(b) => setDeleteModal({ open: true, data: b })}
              onSetActive={handleSetActive}
              setActiveLoading={setActiveLoading}
              onLogoChange={handleLogoChange}
              userId={user?.id}
            />
          ))}
          <button onClick={() => setModal({ open: true, mode: "add", data: null })} className="border-2 border-dashed border-slate-200 dark:border-white/[.08] rounded-2xl p-10 flex flex-col items-center justify-center gap-2.5 cursor-pointer hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-500/[.04] transition-all group">
            <div className="w-11 h-11 rounded-[13px] bg-blue-50 dark:bg-blue-500/[.10] flex items-center justify-center group-hover:bg-blue-100 dark:group-hover:bg-blue-500/20 transition-colors">
              <Plus size={20} className="text-blue-600 dark:text-blue-400" strokeWidth={2.5} />
            </div>
            <p className="text-blue-600 dark:text-blue-400 font-bold text-[13px]">Add New Business</p>
            <p className="text-slate-400 text-[12px]">Set up another profile</p>
          </button>
        </div>
      )}

      <BusinessModal open={modal.open} mode={modal.mode} initial={modal.data} onClose={() => setModal({ open: false, mode: "add", data: null })} onSave={handleSave} saving={saving} />
      <DeleteModal   open={deleteModal.open} name={deleteModal.data?.name} onClose={() => setDeleteModal({ open: false, data: null })} onConfirm={handleDelete} deleting={deleting} />
    </div>
  );
}
