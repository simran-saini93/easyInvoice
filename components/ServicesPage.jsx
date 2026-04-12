"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Plus, Pencil, Trash2, Search, Briefcase,
  Loader2, AlertCircle, CheckCircle, X, DollarSign, Tag, Save,
} from "lucide-react";
import { useAuthStore }    from "@/store/useAuthStore";
import { useServiceStore } from "@/store/useServiceStore";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const EMPTY_FORM = { name: "", rate: "", description: "" };

function validate(form) {
  if (!form.name.trim())             return "Service name is required.";
  if (form.rate === "" || isNaN(parseFloat(form.rate))) return "Rate is required.";
  if (parseFloat(form.rate) < 0)     return "Rate cannot be negative.";
  return null;
}

// ─── Alert Banner ─────────────────────────────────────────────────────────────

function AlertBanner({ message, onClose }) {
  if (!message) return null;
  return (
    <div className="flex items-start gap-3 px-4 py-3 rounded-xl text-sm border bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-700 dark:text-red-400">
      <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
      <span className="flex-1">{message}</span>
      {onClose && (
        <button onClick={onClose} className="opacity-60 hover:opacity-100">
          <X size={14} />
        </button>
      )}
    </div>
  );
}

// ─── Label ────────────────────────────────────────────────────────────────────

function Label({ children, required }) {
  return (
    <label className="block text-[11px] font-bold uppercase tracking-[.05em] text-slate-500 dark:text-slate-400 mb-1.5">
      {children}{required && <span className="text-red-500 ml-0.5">*</span>}
    </label>
  );
}

// ─── Service Modal ────────────────────────────────────────────────────────────

function ServiceModal({ open, mode, initial, currency, onClose, onSave, saving }) {
  const [form,  setForm]  = useState(EMPTY_FORM);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setForm(
      mode === "edit" && initial
        ? { name: initial.name || "", rate: String(initial.rate ?? ""), description: initial.description || "" }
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

  return (
    <div
      className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white dark:bg-[#161b22] rounded-2xl w-full max-w-[440px] shadow-2xl">

        <div className="flex items-center justify-between px-6 pt-6 pb-0">
          <h3 className="text-slate-900 dark:text-white font-extrabold text-[16px]">
            {mode === "add" ? "Add Service" : "Edit Service"}
          </h3>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 dark:border-white/10 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X size={15} />
          </button>
        </div>

        <div className="px-6 py-5 flex flex-col gap-4">
          {error && <AlertBanner message={error} onClose={() => setError(null)} />}

          <div>
            <Label required>Service Name</Label>
            <input
              className="inp"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="e.g. Web Development, Logo Design"
              autoFocus
            />
          </div>

          <div>
            <Label required>Rate ({currency})</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-semibold pointer-events-none">
                {currency}
              </span>
              <input
                className="inp pl-8"
                type="number"
                min="0"
                step="0.01"
                value={form.rate}
                onChange={(e) => set("rate", e.target.value)}
                placeholder="0.00"
              />
            </div>
          </div>

          <div>
            <Label>Description <span className="normal-case font-normal text-slate-400">(optional)</span></Label>
            <textarea
              className="inp resize-none"
              rows={3}
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              placeholder="Brief description of this service..."
            />
          </div>

          <div className="flex gap-3 pt-1">
            <button
              onClick={onClose}
              className="flex-1 py-[11px] rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 font-semibold text-[13px] hover:bg-slate-50 dark:hover:bg-white/[.04] transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex-[2] py-[11px] rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold text-[13px] flex items-center justify-center gap-2 transition-colors"
            >
              {saving && <Loader2 size={14} className="animate-spin" />}
              {mode === "add" ? "Save Service" : "Save Changes"}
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
    <div
      className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white dark:bg-[#161b22] rounded-2xl w-full max-w-[380px] p-6 shadow-2xl">
        <div className="w-12 h-12 rounded-[14px] bg-red-50 dark:bg-red-500/10 flex items-center justify-center mb-4">
          <Trash2 size={22} className="text-red-500" />
        </div>
        <h3 className="text-slate-900 dark:text-white font-extrabold text-[16px] mb-1.5">Delete Service?</h3>
        <p className="text-slate-500 dark:text-slate-400 text-[13px] mb-5">
          Permanently delete <strong className="text-slate-700 dark:text-slate-200">{name}</strong>. This cannot be undone.
        </p>
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-[11px] rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 font-semibold text-[13px] hover:bg-slate-50 dark:hover:bg-white/[.04] transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={deleting}
            className="flex-1 py-[11px] rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-bold text-[13px] flex items-center justify-center gap-2 transition-colors"
          >
            {deleting && <Loader2 size={14} className="animate-spin" />}
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function ServicesPage() {
  const business       = useAuthStore((s) => s.business);
  const updateBusiness = useAuthStore((s) => s.updateBusiness);
  const selectBusiness = useAuthStore((s) => s.selectBusiness);
  const services      = useServiceStore((s) => s.services);
  const loading       = useServiceStore((s) => s.loading);
  const error         = useServiceStore((s) => s.error);
  const loadServices  = useServiceStore((s) => s.loadServices);
  const createService = useServiceStore((s) => s.createService);
  const updateService = useServiceStore((s) => s.updateService);
  const deleteService = useServiceStore((s) => s.deleteService);
  const clearError    = useServiceStore((s) => s.clearError);

  const currency = business?.currency || "$";

  const [search,      setSearch]      = useState("");
  const [modal,       setModal]       = useState({ open: false, mode: "add", data: null });
  const [deleteModal, setDeleteModal] = useState({ open: false, data: null });
  const [saving,      setSaving]      = useState(false);
  const [deleting,    setDeleting]    = useState(false);
  const [toast,       setToast]       = useState(null);
  const [itemLabel,   setItemLabel]   = useState(business?.item_label || "Service");
  const [labelSaving, setLabelSaving] = useState(false);
  const [labelSaved,  setLabelSaved]  = useState(false);

  // Keep local label in sync if business changes
  useEffect(() => {
    setItemLabel(business?.item_label || "Service");
  }, [business?.item_label]);

  const handleSaveLabel = async () => {
    if (!itemLabel.trim()) return;
    setLabelSaving(true);
    const result = await updateBusiness({ item_label: itemLabel.trim() });
    if (result?.success !== false) {
      // Re-select active business by ID so the updated item_label is reflected
      selectBusiness(business.id);
    }
    setLabelSaving(false);
    setLabelSaved(true);
    setTimeout(() => setLabelSaved(false), 2000);
  };

  // Load on mount / business change
  useEffect(() => {
    if (business?.id) loadServices(business.id);
  }, [business?.id]);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const showToast = (msg, type = "success") => setToast({ msg, type });

  // Filtered list
  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return services;
    return services.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.description?.toLowerCase().includes(q)
    );
  }, [services, search]);

  // Save handler
  const handleSave = useCallback(async (form) => {
    setSaving(true);
    const result = modal.mode === "add"
      ? await createService(business.id, form)
      : await updateService(modal.data.id, form);
    setSaving(false);
    if (result.success) {
      setModal({ open: false, mode: "add", data: null });
      showToast(modal.mode === "add" ? "Service created." : "Service updated.");
    } else {
      showToast(result.error || "Something went wrong.", "error");
    }
  }, [modal, business?.id, createService, updateService]);

  // Delete handler
  const handleDelete = useCallback(async () => {
    if (!deleteModal.data) return;
    setDeleting(true);
    const result = await deleteService(deleteModal.data.id);
    setDeleting(false);
    if (result.success) {
      setDeleteModal({ open: false, data: null });
      showToast("Service deleted.");
    } else {
      showToast(result.error || "Failed to delete.", "error");
    }
  }, [deleteModal.data, deleteService]);

  // No active business guard
  if (!business) {
    return (
      <div className="p-5 md:p-6 flex flex-col items-center justify-center py-20 text-center">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-white/[.05] flex items-center justify-center mb-4">
          <Briefcase size={26} className="text-slate-400" />
        </div>
        <h3 className="text-slate-900 dark:text-white font-bold text-[15px] mb-1">No active business</h3>
        <p className="text-slate-400 text-sm">Select or create a business to manage its services.</p>
      </div>
    );
  }

  return (
    <div className="p-5 md:p-6">

      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg text-sm font-semibold ${toast.type === "error" ? "bg-red-600 text-white" : "bg-slate-900 dark:bg-white text-white dark:text-slate-900"}`}>
          {toast.type === "error" ? <AlertCircle size={15} /> : <CheckCircle size={15} />}
          {toast.msg}
        </div>
      )}

      {error && (
        <div className="mb-4">
          <AlertBanner message={error} onClose={clearError} />
        </div>
      )}

      {/* Page header */}
      <div className="flex items-start justify-between mb-6 flex-wrap gap-3">
        <div>
          <h2 className="text-slate-900 dark:text-white font-extrabold text-xl">Services</h2>
          <p className="text-slate-400 dark:text-slate-500 text-sm mt-0.5">
            {business.name} · {services.length > 0 ? `${services.length} service${services.length === 1 ? "" : "s"}` : "No services yet"}
          </p>
        </div>
        <button
          onClick={() => setModal({ open: true, mode: "add", data: null })}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-bold px-4 py-2.5 rounded-xl transition-colors shadow-sm shadow-blue-200 dark:shadow-blue-900/30"
        >
          <Plus size={14} strokeWidth={2.5} /> Add Service
        </button>
      </div>

      {/* Item label settings card */}
      <div className="bg-white dark:bg-[#1c2333] border border-slate-200 dark:border-white/[.07] rounded-2xl p-5 mb-6">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-[10px] bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center flex-shrink-0 mt-0.5">
            <Tag size={16} className="text-blue-600 dark:text-blue-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-slate-900 dark:text-white font-bold text-[13px] mb-0.5">Invoice Line Item Label</p>
            <p className="text-slate-400 dark:text-slate-500 text-[12px] mb-3">
              This label appears in the invoice form when inserting a service. Use "Service", "Product", "Item", etc.
            </p>
            <div className="flex items-center gap-2 max-w-xs">
              <input
                className="inp flex-1 text-sm"
                value={itemLabel}
                onChange={(e) => setItemLabel(e.target.value)}
                placeholder="Service"
                maxLength={30}
              />
              <button
                onClick={handleSaveLabel}
                disabled={labelSaving || !itemLabel.trim()}
                className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-[12px] font-bold transition-colors flex-shrink-0"
              >
                {labelSaving
                  ? <Loader2 size={13} className="animate-spin" />
                  : labelSaved
                  ? <CheckCircle size={13} />
                  : <Save size={13} />}
                {labelSaving ? "Saving…" : labelSaved ? "Saved!" : "Save"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Search */}
      {services.length > 0 && (
        <div className="mb-4 max-w-xs relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search services..."
            className="inp pl-9 text-sm"
          />
        </div>
      )}

      {/* Loading skeleton */}
      {loading && services.length === 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-white dark:bg-[#1c2333] border border-slate-200 dark:border-white/[.07] rounded-2xl h-36 animate-pulse" />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && services.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-white/[.05] flex items-center justify-center mb-4">
            <Briefcase size={26} className="text-slate-400" />
          </div>
          <h3 className="text-slate-900 dark:text-white font-bold text-[15px] mb-1">No services yet</h3>
          <p className="text-slate-400 text-sm mb-5">Add your first service to use it across invoices.</p>
          <button
            onClick={() => setModal({ open: true, mode: "add", data: null })}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-bold px-4 py-2.5 rounded-xl transition-colors"
          >
            <Plus size={14} strokeWidth={2.5} /> Add Service
          </button>
        </div>
      )}

      {/* No search results */}
      {!loading && services.length > 0 && filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <p className="text-slate-400 text-sm">No services match <strong>"{search}"</strong></p>
          <button onClick={() => setSearch("")} className="text-blue-500 text-sm mt-2 hover:underline">
            Clear search
          </button>
        </div>
      )}

      {/* Services grid */}
      {filtered.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((service) => (
            <div
              key={service.id}
              className="bg-white dark:bg-[#1c2333] border border-slate-200 dark:border-white/[.07] rounded-2xl p-5 flex flex-col gap-3 group hover:border-blue-500/30 dark:hover:border-blue-500/20 transition-all"
            >
              {/* Top row */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-[10px] bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center flex-shrink-0">
                    <Briefcase size={16} className="text-blue-600 dark:text-blue-400" />
                  </div>
                  <p className="text-slate-900 dark:text-white font-bold text-[14px] truncate">
                    {service.name}
                  </p>
                </div>

                {/* Actions — visible on hover */}
                <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                  <button
                    onClick={() => setModal({ open: true, mode: "edit", data: service })}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/[.08] text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/[.04] text-[11px] font-semibold transition-colors"
                  >
                    <Pencil size={11} /> Edit
                  </button>
                  <button
                    onClick={() => setDeleteModal({ open: true, data: service })}
                    className="p-1.5 rounded-lg border border-red-200 dark:border-red-500/20 bg-red-50 dark:bg-red-500/[.06] hover:bg-red-100 dark:hover:bg-red-500/10 text-red-500 transition-colors"
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              </div>

              {/* Description */}
              {service.description && (
                <p className="text-slate-500 dark:text-slate-400 text-[12px] leading-relaxed line-clamp-2">
                  {service.description}
                </p>
              )}

              {/* Rate */}
              <div className="flex items-center justify-between mt-auto pt-3 border-t border-slate-100 dark:border-white/[.05]">
                <span className="text-[11px] font-bold uppercase tracking-[.05em] text-slate-400">Rate</span>
                <span className="text-[15px] font-extrabold text-slate-900 dark:text-white">
                  {currency}{Number(service.rate).toFixed(2)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modals */}
      <ServiceModal
        open={modal.open}
        mode={modal.mode}
        initial={modal.data}
        currency={currency}
        onClose={() => setModal({ open: false, mode: "add", data: null })}
        onSave={handleSave}
        saving={saving}
      />
      <DeleteModal
        open={deleteModal.open}
        name={deleteModal.data?.name}
        onClose={() => setDeleteModal({ open: false, data: null })}
        onConfirm={handleDelete}
        deleting={deleting}
      />
    </div>
  );
}
