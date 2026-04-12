"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Plus, Pencil, Trash2, Search, Users, Loader2, AlertCircle, CheckCircle, X, ChevronDown } from "lucide-react";
import { useAuthStore }       from "@/store/useAuthStore";
import { useClientStore }     from "@/store/useClientStore";
import { getAvatarColor }     from "@/lib/constants";
import CustomFieldsEditor     from "@/components/CustomFieldsEditor";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const EMPTY_FORM = {
  business_id: "", name: "", business_name: "",
  customer_id: "", email: "", phone: "", address: "",
  custom_fields: [],
};

// ─── Country codes ─────────────────────────────────────────────────────────────

const COUNTRY_CODES = [
  { code: "+1",   country: "US", flag: "🇺🇸", name: "United States" },
  { code: "+1",   country: "CA", flag: "🇨🇦", name: "Canada" },
  { code: "+501", country: "BZ", flag: "🇧🇿", name: "Belize" },
  { code: "+44",  country: "GB", flag: "🇬🇧", name: "United Kingdom" },
  { code: "+91",  country: "IN", flag: "🇮🇳", name: "India" },
  { code: "+232", country: "SL", flag: "🇸🇱", name: "Sierra Leone" },
  { code: "+962", country: "JO", flag: "🇯🇴", name: "Jordan" },
  { code: "+84",  country: "VN", flag: "🇻🇳", name: "Vietnam" },
  { code: "+61",  country: "AU", flag: "🇦🇺", name: "Australia" },
  { code: "+49",  country: "DE", flag: "🇩🇪", name: "Germany" },
  { code: "+33",  country: "FR", flag: "🇫🇷", name: "France" },
  { code: "+34",  country: "ES", flag: "🇪🇸", name: "Spain" },
  { code: "+39",  country: "IT", flag: "🇮🇹", name: "Italy" },
  { code: "+55",  country: "BR", flag: "🇧🇷", name: "Brazil" },
  { code: "+52",  country: "MX", flag: "🇲🇽", name: "Mexico" },
  { code: "+971", country: "AE", flag: "🇦🇪", name: "UAE" },
  { code: "+966", country: "SA", flag: "🇸🇦", name: "Saudi Arabia" },
  { code: "+65",  country: "SG", flag: "🇸🇬", name: "Singapore" },
  { code: "+81",  country: "JP", flag: "🇯🇵", name: "Japan" },
  { code: "+82",  country: "KR", flag: "🇰🇷", name: "South Korea" },
  { code: "+86",  country: "CN", flag: "🇨🇳", name: "China" },
  { code: "+27",  country: "ZA", flag: "🇿🇦", name: "South Africa" },
  { code: "+234", country: "NG", flag: "🇳🇬", name: "Nigeria" },
  { code: "+254", country: "KE", flag: "🇰🇪", name: "Kenya" },
  { code: "+20",  country: "EG", flag: "🇪🇬", name: "Egypt" },
  { code: "+92",  country: "PK", flag: "🇵🇰", name: "Pakistan" },
  { code: "+880", country: "BD", flag: "🇧🇩", name: "Bangladesh" },
  { code: "+7",   country: "RU", flag: "🇷🇺", name: "Russia" },
  { code: "+31",  country: "NL", flag: "🇳🇱", name: "Netherlands" },
  { code: "+46",  country: "SE", flag: "🇸🇪", name: "Sweden" },
  { code: "+47",  country: "NO", flag: "🇳🇴", name: "Norway" },
  { code: "+45",  country: "DK", flag: "🇩🇰", name: "Denmark" },
  { code: "+64",  country: "NZ", flag: "🇳🇿", name: "New Zealand" },
  { code: "+63",  country: "PH", flag: "🇵🇭", name: "Philippines" },
  { code: "+60",  country: "MY", flag: "🇲🇾", name: "Malaysia" },
  { code: "+66",  country: "TH", flag: "🇹🇭", name: "Thailand" },
  { code: "+62",  country: "ID", flag: "🇮🇩", name: "Indonesia" },
  { code: "+972", country: "IL", flag: "🇮🇱", name: "Israel" },
  { code: "+90",  country: "TR", flag: "🇹🇷", name: "Turkey" },
  { code: "+48",  country: "PL", flag: "🇵🇱", name: "Poland" },
  { code: "+32",  country: "BE", flag: "🇧🇪", name: "Belgium" },
  { code: "+41",  country: "CH", flag: "🇨🇭", name: "Switzerland" },
  { code: "+43",  country: "AT", flag: "🇦🇹", name: "Austria" },
  { code: "+351", country: "PT", flag: "🇵🇹", name: "Portugal" },
  { code: "+30",  country: "GR", flag: "🇬🇷", name: "Greece" },
  { code: "+420", country: "CZ", flag: "🇨🇿", name: "Czech Republic" },
  { code: "+36",  country: "HU", flag: "🇭🇺", name: "Hungary" },
  { code: "+40",  country: "RO", flag: "🇷🇴", name: "Romania" },
  { code: "+380", country: "UA", flag: "🇺🇦", name: "Ukraine" },
  { code: "+56",  country: "CL", flag: "🇨🇱", name: "Chile" },
  { code: "+57",  country: "CO", flag: "🇨🇴", name: "Colombia" },
  { code: "+54",  country: "AR", flag: "🇦🇷", name: "Argentina" },
  { code: "+51",  country: "PE", flag: "🇵🇪", name: "Peru" },
  { code: "+58",  country: "VE", flag: "🇻🇪", name: "Venezuela" },
];

// ─── Phone input with country code ────────────────────────────────────────────

function PhoneInput({ value, onChange }) {
  const [open,    setOpen]    = useState(false);
  const [search,  setSearch]  = useState("");
  const [dialCode, setDialCode] = useState("+501"); // default Belize
  const [local,   setLocal]   = useState("");
  const ref = useRef(null);

  // Parse existing value on mount
  useEffect(() => {
    if (!value) return;
    const match = COUNTRY_CODES.find(c => value.startsWith(c.code));
    if (match) {
      setDialCode(match.code);
      setLocal(value.slice(match.code.length).trim());
    } else {
      setLocal(value);
    }
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleLocalChange = (e) => {
    const val = e.target.value.replace(/[^0-9\s\-]/g, "");
    setLocal(val);
    onChange(val ? `${dialCode} ${val}` : "");
  };

  const handleSelect = (code) => {
    setDialCode(code);
    setOpen(false);
    setSearch("");
    onChange(local ? `${code} ${local}` : "");
  };

  const filtered = COUNTRY_CODES.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.code.includes(search) ||
    c.country.toLowerCase().includes(search.toLowerCase())
  );

  const selected = COUNTRY_CODES.find(c => c.code === dialCode) || COUNTRY_CODES[2];

  return (
    <div ref={ref} className="relative">
      {/* Single unified input field */}
      <div className={`flex items-center bg-slate-50 dark:bg-[#0d1117] border rounded-xl transition-colors ${open ? "border-blue-500" : "border-slate-200 dark:border-white/[.10]"}`}>
        {/* Embedded flag + code trigger */}
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="flex items-center gap-1.5 pl-3 pr-2 py-2.5 flex-shrink-0 border-r border-slate-200 dark:border-white/[.08] hover:bg-slate-100 dark:hover:bg-white/[.04] rounded-l-xl transition-colors"
        >
          <span className="text-base leading-none">{selected.flag}</span>
          <span className="text-[13px] font-medium text-slate-700 dark:text-slate-200">{dialCode}</span>
          <ChevronDown size={11} className={`text-slate-400 transition-transform duration-150 ${open ? "rotate-180" : ""}`} />
        </button>

        {/* Number input — no border, blends into the wrapper */}
        <input
          type="tel"
          value={local}
          onChange={handleLocalChange}
          placeholder="555 0000"
          className="flex-1 min-w-0 bg-transparent px-3 py-2.5 text-[13px] text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-600 outline-none"
        />
      </div>

      {/* Dropdown */}
      {open && (
        <div className="absolute top-full left-0 mt-1 w-72 bg-white dark:bg-[#1c2333] border border-slate-200 dark:border-white/[.10] rounded-xl shadow-xl dark:shadow-black/40 z-50 overflow-hidden">
          {/* Search */}
          <div className="p-2 border-b border-slate-100 dark:border-white/[.07]">
            <input
              autoFocus
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search country…"
              className="w-full px-3 py-1.5 text-[12px] bg-slate-50 dark:bg-[#0d1117] border border-slate-200 dark:border-white/[.08] rounded-lg text-slate-800 dark:text-slate-200 placeholder:text-slate-400 outline-none focus:border-blue-500"
            />
          </div>
          {/* List */}
          <div className="max-h-52 overflow-y-auto">
            {filtered.map((c, i) => (
              <button
                key={`${c.country}-${i}`}
                type="button"
                onClick={() => handleSelect(c.code)}
                className={[
                  "w-full flex items-center gap-3 px-3 py-2 text-left text-[13px] transition-colors",
                  c.code === dialCode
                    ? "bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400"
                    : "text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[.04]",
                ].join(" ")}
              >
                <span className="text-base w-6 text-center flex-shrink-0">{c.flag}</span>
                <span className="flex-1 truncate">{c.name}</span>
                <span className="text-slate-400 dark:text-slate-500 font-mono text-[12px] flex-shrink-0">{c.code}</span>
              </button>
            ))}
            {filtered.length === 0 && (
              <p className="text-center text-[12px] text-slate-400 py-4">No results</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}



function validate(form) {
  if (!form.name.trim()) return "Client name is required.";
  if (!form.business_id) return "Please select which business this client belongs to.";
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

// ─── Client Modal ─────────────────────────────────────────────────────────────

function ClientModal({ open, mode, initial, businesses, defaultBusinessId, onClose, onSave, saving }) {
  const [form, setForm]   = useState(EMPTY_FORM);
  const [error, setError] = useState(null);

  // Initialize form when modal opens — no ref needed, just depend on open+mode+initial
  useEffect(() => {
    if (!open) return;
    setError(null);
    if (mode === "edit" && initial) {
      setForm({
        business_id:   initial.business_id   || defaultBusinessId || "",
        name:          initial.name          || "",
        business_name: initial.business_name || "",
        customer_id:   initial.customer_id   || "",
        email:         initial.email         || "",
        phone:         initial.phone         || "",
        address:       initial.address       || "",
        custom_fields: Array.isArray(initial.custom_fields) ? initial.custom_fields : [],
      });
    } else {
      const autoId = defaultBusinessId || (businesses.length === 1 ? businesses[0].id : "");
      setForm({ ...EMPTY_FORM, business_id: autoId });
    }
  // open is the only trigger we need — mode/initial/defaultBusinessId are stable when open=true
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handleSave = () => {
    const err = validate(form);
    if (err) { setError(err); return; }
    setError(null);
    onSave(form);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bg-white dark:bg-[#161b22] rounded-2xl w-full max-w-[540px] max-h-[90vh] overflow-y-auto shadow-2xl">

        <div className="flex items-center justify-between px-6 pt-6 pb-0">
          <h3 className="text-slate-900 dark:text-white font-extrabold text-[16px]">
            {mode === "add" ? "Add Client" : "Edit Client"}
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
              <Label required>Client Name</Label>
              <input className="inp" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Alex Johnson" autoFocus />
            </div>
            <div>
              <Label>Business / Company</Label>
              <input className="inp" value={form.business_name} onChange={(e) => set("business_name", e.target.value)} placeholder="Acme Corp" />
            </div>
            <div>
              <Label>Email</Label>
              <input className="inp" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="alex@email.com" />
            </div>
            <div>
              <Label>Customer ID</Label>
              <input className="inp" value={form.customer_id} onChange={(e) => set("customer_id", e.target.value)} placeholder="CUST-001" />
            </div>
            <div>
              <Label>Phone</Label>
              <PhoneInput value={form.phone} onChange={(val) => set("phone", val)} />
            </div>
            <div>
              <Label>Address</Label>
              <input className="inp" value={form.address} onChange={(e) => set("address", e.target.value)} placeholder="123 Main St" />
            </div>
          </div>

          {/* Business assignment — always show so user knows which business client belongs to */}
          <div>
            <Label required>Assign to Business</Label>
            <select className="inp" value={form.business_id} onChange={(e) => set("business_id", e.target.value)}>
              <option value="">Select business...</option>
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>

          {/* Custom fields */}
          <div className="border border-slate-200 dark:border-white/[.07] rounded-xl p-4">
            <CustomFieldsEditor
              fields={form.custom_fields}
              onChange={(fields) => set("custom_fields", fields)}
            />
          </div>

          <div className="flex gap-3 pt-1">
            <button onClick={onClose} className="flex-1 py-[11px] rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 font-semibold text-[13px] hover:bg-slate-50 dark:hover:bg-white/[.04] transition-colors">
              Cancel
            </button>
            <button onClick={handleSave} disabled={saving} className="flex-[2] py-[11px] rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold text-[13px] flex items-center justify-center gap-2 transition-colors">
              {saving && <Loader2 size={14} className="animate-spin" />}
              {mode === "add" ? "Save Client" : "Save Changes"}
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
        <h3 className="text-slate-900 dark:text-white font-extrabold text-[16px] mb-1.5">Delete Client?</h3>
        <p className="text-slate-500 dark:text-slate-400 text-[13px] mb-5">
          This will permanently delete <strong className="text-slate-700 dark:text-slate-200">{name}</strong>. This cannot be undone.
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

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ClientsPage() {
  // Granular selectors — component only re-renders when these specific values change
  const businesses    = useAuthStore((s) => s.businesses);
  const activeBusiness = useAuthStore((s) => s.business);
  const businessIdStr = useAuthStore((s) => s.businesses.map((b) => b.id).join(","));
  const { clients, error, loadClients, createClient, updateClient, deleteClient, clearError } = useClientStore();

  const [search,      setSearch]      = useState("");
  const [loaded,      setLoaded]      = useState(false);
  const [modal,       setModal]       = useState({ open: false, mode: "add", data: null });
  const [deleteModal, setDeleteModal] = useState({ open: false, data: null });
  const [saving,      setSaving]      = useState(false);
  const [deleting,    setDeleting]    = useState(false);
  const [toast,       setToast]       = useState(null);

  const bizMap = useMemo(
    () => Object.fromEntries(businesses.map((b) => [b.id, b.name])),
    [businesses]
  );

  useEffect(() => {
    if (!businessIdStr) { setLoaded(true); return; }
    // Debounce — wait 300ms before fetching to avoid firing during active saves
    const timer = setTimeout(() => {
      loadClients(businessIdStr.split(",")).then(() => setLoaded(true));
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessIdStr]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const showToast = (msg, type = "success") => setToast({ msg, type });

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return clients;
    return clients.filter((c) =>
      c.name.toLowerCase().includes(q)           ||
      c.email?.toLowerCase().includes(q)         ||
      c.business_name?.toLowerCase().includes(q) ||
      c.customer_id?.toLowerCase().includes(q)   ||
      c.phone?.toLowerCase().includes(q)
    );
  }, [clients, search]);

  const modalRef = useRef(modal);
  modalRef.current = modal;

  const handleSave = async (form) => {
    console.log("[handleSave] START", form);
    setSaving(true);
    const currentModal = modalRef.current;
    const payload = {
      business_id:   form.business_id,
      name:          form.name.trim(),
      business_name: form.business_name?.trim() || null,
      customer_id:   form.customer_id?.trim()   || null,
      email:         form.email?.trim()          || null,
      phone:         form.phone?.trim()          || null,
      address:       form.address?.trim()        || null,
      custom_fields: form.custom_fields.filter((cf) => cf.label?.trim()),
    };
    try {
      console.log("[handleSave] calling createClient/updateClient");
      const result = currentModal.mode === "add"
        ? await createClient(payload)
        : await updateClient(currentModal.data.id, payload);
      console.log("[handleSave] result", result);
      if (result.success) {
        setModal({ open: false, mode: "add", data: null });
        showToast(currentModal.mode === "add" ? "Client created." : "Client updated.");
      } else {
        showToast(result.error || "Something went wrong.", "error");
      }
    } catch (e) {
      console.error("[handleSave] CATCH", e);
      showToast(e.message || "Something went wrong.", "error");
    } finally {
      console.log("[handleSave] FINALLY - setSaving false");
      setSaving(false);
    }
  };

  const handleDelete = useCallback(async () => {
    if (!deleteModal.data) return;
    setDeleting(true);
    const result = await deleteClient(deleteModal.data.id);
    setDeleting(false);
    if (result.success) {
      setDeleteModal({ open: false, data: null });
      showToast("Client deleted.");
    } else {
      showToast(result.error || "Failed to delete.", "error");
    }
  }, [deleteModal.data, deleteClient]);

  return (
    <div className="p-5 md:p-6">
      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg text-sm font-semibold ${toast.type === "error" ? "bg-red-600 text-white" : "bg-slate-900 dark:bg-white text-white dark:text-slate-900"}`}>
          {toast.type === "error" ? <AlertCircle size={15} /> : <CheckCircle size={15} />}
          {toast.msg}
        </div>
      )}

      {error && <div className="mb-4"><AlertBanner message={error} onClose={clearError} /></div>}

      <div className="flex items-start justify-between mb-6 flex-wrap gap-3">
        <div>
          <h2 className="text-slate-900 dark:text-white font-extrabold text-xl">Clients</h2>
          <p className="text-slate-400 dark:text-slate-500 text-sm mt-0.5">
            {clients.length > 0 ? `${clients.length} client${clients.length === 1 ? "" : "s"}` : "Manage your client directory"}
          </p>
        </div>
        <button onClick={() => setModal({ open: true, mode: "add", data: null })} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-bold px-4 py-2.5 rounded-xl transition-colors shadow-sm shadow-blue-200 dark:shadow-blue-900/30">
          <Plus size={14} strokeWidth={2.5} /> Add Client
        </button>
      </div>

      {clients.length > 0 && (
        <div className="mb-4 max-w-xs relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search clients..." className="inp pl-9 text-sm" />
        </div>
      )}

      {!loaded && (
        <div className="bg-white dark:bg-[#1c2333] border border-slate-200 dark:border-white/[.07] rounded-2xl h-48 animate-pulse" />
      )}

      {loaded && clients.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-white/[.05] flex items-center justify-center mb-4">
            <Users size={26} className="text-slate-400" />
          </div>
          <h3 className="text-slate-900 dark:text-white font-bold text-[15px] mb-1">No clients yet</h3>
          <p className="text-slate-400 text-sm mb-5">Add your first client to start building your directory.</p>
          <button onClick={() => setModal({ open: true, mode: "add", data: null })} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-bold px-4 py-2.5 rounded-xl transition-colors">
            <Plus size={14} strokeWidth={2.5} /> Add Client
          </button>
        </div>
      )}

      {clients.length > 0 && filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <p className="text-slate-400 text-sm">No clients match <strong>"{search}"</strong></p>
          <button onClick={() => setSearch("")} className="text-blue-500 text-sm mt-2 hover:underline">Clear search</button>
        </div>
      )}

      {filtered.length > 0 && (
        <div className="bg-white dark:bg-[#1c2333] border border-slate-200 dark:border-white/[.07] rounded-2xl overflow-hidden">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-slate-100 dark:border-white/[.06]">
                {["Client", "Business", "Customer ID", "Contact", "Custom Fields", "Actions"].map((h) => (
                  <th key={h} className="px-5 py-3 text-left text-[11px] font-bold uppercase tracking-[.06em] text-slate-400">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((client, i) => {
                const color   = getAvatarColor(i);
                const initial = client.name.charAt(0).toUpperCase();
                const customFields = Array.isArray(client.custom_fields) ? client.custom_fields.filter((cf) => cf.label && cf.value) : [];

                return (
                  <tr key={client.id} className="border-b border-slate-50 dark:border-white/[.03] last:border-0 hover:bg-slate-50 dark:hover:bg-white/[.02] transition-colors">
                    {/* Client */}
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-[10px] flex items-center justify-center font-extrabold text-[13px] flex-shrink-0" style={{ background: color.bg, color: color.text }}>
                          {initial}
                        </div>
                        <div>
                          <p className="text-slate-900 dark:text-white font-semibold text-[13px]">{client.name}</p>
                          {client.email && <p className="text-slate-400 text-[11px] mt-0.5">{client.email}</p>}
                        </div>
                      </div>
                    </td>
                    {/* Business */}
                    <td className="px-5 py-3.5 text-[13px] text-slate-500 dark:text-slate-400">
                      {client.business_name || bizMap[client.business_id] || "—"}
                    </td>
                    {/* Customer ID */}
                    <td className="px-5 py-3.5">
                      {client.customer_id
                        ? <span className="inline-block bg-slate-100 dark:bg-white/[.06] text-slate-500 dark:text-slate-400 text-[11px] font-bold px-2 py-0.5 rounded-md">{client.customer_id}</span>
                        : <span className="text-slate-300 dark:text-white/20 text-[13px]">—</span>}
                    </td>
                    {/* Contact */}
                    <td className="px-5 py-3.5">
                      {client.phone   && <p className="text-slate-500 dark:text-slate-400 text-[12px]">{client.phone}</p>}
                      {client.address && <p className="text-slate-400 dark:text-slate-500 text-[11px] mt-0.5">{client.address}</p>}
                      {!client.phone && !client.address && <span className="text-slate-300 dark:text-white/20 text-[13px]">—</span>}
                    </td>
                    {/* Custom fields */}
                    <td className="px-5 py-3.5">
                      {customFields.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {customFields.slice(0, 2).map((cf, j) => (
                            <span key={j} className="inline-flex items-center gap-1 bg-slate-100 dark:bg-white/[.05] text-slate-500 dark:text-slate-400 text-[11px] font-medium px-2 py-0.5 rounded-md" title={`${cf.label}: ${cf.value}`}>
                              <span className="text-slate-400 dark:text-slate-500">{cf.label}:</span> {cf.value}
                            </span>
                          ))}
                          {customFields.length > 2 && (
                            <span className="text-[11px] text-slate-400">+{customFields.length - 2}</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-300 dark:text-white/20 text-[13px]">—</span>
                      )}
                    </td>
                    {/* Actions */}
                    <td className="px-5 py-3.5">
                      <div className="flex gap-2">
                        <button onClick={() => setModal({ open: true, mode: "edit", data: client })} className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/[.08] text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/[.04] text-[11px] font-semibold transition-colors">
                          <Pencil size={11} /> Edit
                        </button>
                        <button onClick={() => setDeleteModal({ open: true, data: client })} className="p-1.5 rounded-lg border border-red-200 dark:border-red-500/20 bg-red-50 dark:bg-red-500/[.06] hover:bg-red-100 dark:hover:bg-red-500/10 text-red-500 transition-colors">
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ClientModal
        open={modal.open} mode={modal.mode} initial={modal.data}
        businesses={businesses} defaultBusinessId={activeBusiness?.id}
        onClose={() => setModal({ open: false, mode: "add", data: null })}
        onSave={handleSave} saving={saving}
      />
      <DeleteModal
        open={deleteModal.open} name={deleteModal.data?.name}
        onClose={() => setDeleteModal({ open: false, data: null })}
        onConfirm={handleDelete} deleting={deleting}
      />
    </div>
  );
}
