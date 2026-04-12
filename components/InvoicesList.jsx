"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Plus, Eye, FileText, Search,
  Loader2, AlertCircle, RefreshCw,
  CheckCircle, Clock, AlertTriangle,
} from "lucide-react";
import { useAuthStore }    from "@/store/useAuthStore";
import { supabase }         from "@/lib/supabaseClient";
import { useInvoiceStore } from "@/store/useInvoiceStore";
import { fetchInvoices }   from "@/lib/operations/invoiceOperations";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";

const fmtAmount = (amount, currency) => {
  const symbols = { USD: "$", BZD: "BZD", EUR: "€", GBP: "£", CAD: "CA$", AUD: "A$" };
  const sym = symbols[currency] || currency || "$";
  return `${sym}${Number(amount || 0).toLocaleString("en", { minimumFractionDigits: 2 })}`;
};

const AVATAR_COLORS = [
  { bg: "bg-blue-100   dark:bg-blue-500/15",   text: "text-blue-600   dark:text-blue-400"   },
  { bg: "bg-green-100  dark:bg-green-500/15",  text: "text-green-600  dark:text-green-400"  },
  { bg: "bg-violet-100 dark:bg-violet-500/15", text: "text-violet-600 dark:text-violet-400" },
  { bg: "bg-orange-100 dark:bg-orange-500/15", text: "text-orange-600 dark:text-orange-400" },
  { bg: "bg-pink-100   dark:bg-pink-500/15",   text: "text-pink-600   dark:text-pink-400"   },
  { bg: "bg-teal-100   dark:bg-teal-500/15",   text: "text-teal-600   dark:text-teal-400"   },
  { bg: "bg-yellow-100 dark:bg-yellow-500/15", text: "text-yellow-600 dark:text-yellow-400" },
  { bg: "bg-red-100    dark:bg-red-500/15",    text: "text-red-600    dark:text-red-400"    },
];

const avatarColor = (name = "") => {
  const idx = (name.charCodeAt(0) || 0) % AVATAR_COLORS.length;
  return AVATAR_COLORS[idx];
};

// ─── Status ───────────────────────────────────────────────────────────────────

const STATUS = {
  sent:    { label: "Sent",    cls: "bg-blue-50   dark:bg-blue-500/10   text-blue-600   dark:text-blue-400   border-blue-200   dark:border-blue-500/20"   },
  draft:   { label: "Draft",   cls: "bg-slate-100 dark:bg-white/[.05]   text-slate-500  dark:text-slate-400  border-slate-200  dark:border-white/[.08]"   },
  paid:    { label: "Paid",    cls: "bg-green-50  dark:bg-green-500/10  text-green-600  dark:text-green-400  border-green-200  dark:border-green-500/20"  },
  unpaid:  { label: "Unpaid",  cls: "bg-red-50    dark:bg-red-500/10    text-red-600    dark:text-red-400    border-red-200    dark:border-red-500/20"    },
  overdue: { label: "Overdue", cls: "bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-200 dark:border-orange-500/20" },
};

const resolveStatus = (inv) => {
  if (inv.status === "paid")    return STATUS.paid;
  if (inv.status === "overdue") return STATUS.overdue;
  if (inv.status === "unpaid")  return STATUS.unpaid;
  if (inv.committed)            return STATUS.sent;
  return STATUS.draft;
};

const StatusBadge = ({ inv }) => {
  const s = resolveStatus(inv);
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${s.cls}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
      {s.label}
    </span>
  );
};

// ─── Stat card ────────────────────────────────────────────────────────────────

const StatCard = ({ label, value, sub, icon: Icon, accent }) => (
  <div className="relative overflow-hidden rounded-2xl p-5 bg-white dark:bg-[#111318] border border-slate-200 dark:border-white/[.07] shadow-sm dark:shadow-none hover:-translate-y-0.5 hover:shadow-md transition-all duration-200">
    <div className={`absolute top-0 left-0 right-0 h-[3px] rounded-t-2xl opacity-70 ${accent}`} />
    <div className="flex items-start justify-between mb-3 mt-1">
      <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">{label}</p>
      <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
        accent.includes("blue")   ? "bg-blue-50 dark:bg-blue-500/10 text-blue-500"     :
        accent.includes("green")  ? "bg-green-50 dark:bg-green-500/10 text-green-500"  :
        accent.includes("yellow") ? "bg-yellow-50 dark:bg-yellow-500/10 text-yellow-500" :
        "bg-red-50 dark:bg-red-500/10 text-red-500"
      }`}>
        <Icon size={14} />
      </div>
    </div>
    <p className="text-[26px] font-extrabold text-slate-900 dark:text-white tracking-tight leading-none">{value}</p>
    {sub && <p className="text-[11px] font-medium mt-2 text-slate-400 dark:text-slate-500">{sub}</p>}
  </div>
);

// ─── Filter pill ──────────────────────────────────────────────────────────────

const FilterPill = ({ label, active, onClick }) => (
  <button
    onClick={onClick}
    className={[
      "px-3.5 py-1.5 rounded-full text-[12px] font-bold border transition-all",
      active
        ? "bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-200 dark:shadow-blue-900/30"
        : "bg-transparent text-slate-500 dark:text-slate-400 border-slate-200 dark:border-white/[.08] hover:border-slate-300 dark:hover:border-white/[.15] hover:text-slate-700 dark:hover:text-slate-200",
    ].join(" ")}
  >
    {label}
  </button>
);

// ─── Main ─────────────────────────────────────────────────────────────────────

const FILTERS = ["All", "Sent", "Paid", "Unpaid", "Overdue", "Draft"];

export default function InvoicesList() {
  const router = useRouter();

  // Granular selectors — prevents whole-store re-renders interrupting fetch
  const userId     = useAuthStore((s) => s.user?.id);
  const businessId = useAuthStore((s) => s.business?.id);
  const business   = useAuthStore((s) => s.business);

  const resetInvoice = useInvoiceStore((s) => s.resetInvoice);

  const [invoices, setInvoices] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState(null);
  const [search,   setSearch]   = useState("");
  const [filter,   setFilter]   = useState("All");

  const load = useCallback(async () => {
    if (!userId || !businessId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchInvoices(userId, businessId);
      setInvoices(data);
    } catch (err) {
      setError(err.message || "Failed to load invoices");
    } finally {
      setLoading(false);
    }
  }, [userId, businessId]);

  // Reload when user or business changes
  useEffect(() => { load(); }, [load]);

  // Realtime subscription — auto-refresh when invoices change
  useEffect(() => {
    if (!userId || !businessId) return;

    const channel = supabase
      .channel(`invoices:${businessId}`)
      .on(
        "postgres_changes",
        {
          event:  "*",
          schema: "public",
          table:  "invoices",
          filter: `business_id=eq.${businessId}`,
        },
        () => load()
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [userId, businessId, load]);

  const handleNew  = () => { resetInvoice(); router.push("/invoices/new"); };
  const handleView = (id) => router.push(`/invoices/${id}`);

  // ── Filtered list ──────────────────────────────────────────────────────────
  const displayed = invoices.filter((inv) => {
    const q           = search.toLowerCase();
    const statusLabel = resolveStatus(inv).label.toLowerCase();
    const matchSearch = !q ||
      inv.invoice_number?.toLowerCase().includes(q) ||
      inv.client_name?.toLowerCase().includes(q) ||
      inv.client_email?.toLowerCase().includes(q);
    const matchFilter = filter === "All" || statusLabel === filter.toLowerCase();
    return matchSearch && matchFilter;
  });

  // ── Stats ──────────────────────────────────────────────────────────────────
  const cur        = business?.currency || invoices[0]?.currency || "USD";
  const totalAmt   = invoices.reduce((s, i) => s + Number(i.total || 0), 0);
  const paidAmt    = invoices.filter((i) => i.status === "paid").reduce((s, i) => s + Number(i.total || 0), 0);
  const unpaidCnt  = invoices.filter((i) => i.status === "unpaid" || (!i.committed && i.status !== "paid" && i.status !== "overdue")).length;
  const unpaidAmt  = invoices.filter((i) => i.status === "unpaid" || (!i.committed && i.status !== "paid" && i.status !== "overdue")).reduce((s, i) => s + Number(i.total || 0), 0);
  const overdueCnt = invoices.filter((i) => i.status === "overdue").length;
  const overdueAmt = invoices.filter((i) => i.status === "overdue").reduce((s, i) => s + Number(i.total || 0), 0);

  return (
    <div className="min-h-full bg-slate-50 dark:bg-[#0a0b0f] p-6 md:p-7">

      {/* ── Page header ── */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-[22px] font-extrabold text-slate-900 dark:text-white tracking-tight">Invoices</h1>
          <p className="text-[13px] text-slate-400 dark:text-slate-500 mt-0.5">
            {business?.name ? `${business.name} · ` : ""}{invoices.length} total
          </p>
        </div>
        <button
          onClick={handleNew}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-bold transition-all shadow-sm shadow-blue-200 dark:shadow-blue-900/30 hover:-translate-y-0.5"
        >
          <Plus size={14} /> New Invoice
        </button>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatCard label="Total Invoiced" value={fmtAmount(totalAmt, cur)}   sub={`${invoices.length} invoices`}         icon={FileText}      accent="bg-blue-500"   />
        <StatCard label="Paid"           value={fmtAmount(paidAmt, cur)}    sub={`${invoices.filter(i=>i.status==="paid").length} invoices`} icon={CheckCircle} accent="bg-green-500"  />
        <StatCard label="Unpaid"         value={fmtAmount(unpaidAmt, cur)}  sub={`${unpaidCnt} invoices`}               icon={Clock}         accent="bg-yellow-500" />
        <StatCard label="Overdue"        value={fmtAmount(overdueAmt, cur)} sub={`${overdueCnt} invoices overdue`}      icon={AlertTriangle} accent="bg-red-500"    />
      </div>

      {/* ── Table card ── */}
      <div className="bg-white dark:bg-[#111318] border border-slate-200 dark:border-white/[.07] rounded-2xl overflow-hidden shadow-sm dark:shadow-none">

        {/* Toolbar */}
        <div className="flex items-center gap-2.5 px-5 py-4 border-b border-slate-100 dark:border-white/[.06] flex-wrap">
          <span className="text-[14px] font-bold text-slate-900 dark:text-white">All Invoices</span>
          <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-white/[.05] border border-slate-200 dark:border-white/[.08] px-2 py-0.5 rounded-full">
            {invoices.length}
          </span>
          <div className="flex items-center gap-1.5 flex-wrap">
            {FILTERS.map((f) => (
              <FilterPill key={f} label={f} active={filter === f} onClick={() => setFilter(f)} />
            ))}
          </div>
          <div className="ml-auto flex items-center gap-2 bg-slate-50 dark:bg-[#0d1117] border border-slate-200 dark:border-white/[.08] rounded-xl px-3 py-2 focus-within:border-blue-500 transition-colors">
            <Search size={13} className="text-slate-400 dark:text-slate-500 flex-shrink-0" />
            <input
              type="text"
              placeholder="Search by number or client…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-transparent border-none outline-none text-[12px] text-slate-700 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-600 w-44"
            />
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center gap-3 py-20 text-slate-400 dark:text-slate-500">
            <Loader2 size={18} className="animate-spin" />
            <span className="text-[13px]">Loading invoices…</span>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mx-5 my-4 flex items-center gap-3 px-4 py-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-600 dark:text-red-400 text-[13px]">
            <AlertCircle size={15} className="flex-shrink-0" />
            <span className="flex-1">{error}</span>
            <button onClick={load} className="flex items-center gap-1 text-[11px] font-bold hover:opacity-80">
              <RefreshCw size={11} /> Retry
            </button>
          </div>
        )}

        {/* Empty */}
        {!loading && !error && displayed.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-white/[.04] border border-slate-200 dark:border-white/[.07] flex items-center justify-center mb-4">
              <FileText size={22} className="text-slate-300 dark:text-slate-600" />
            </div>
            <p className="text-[14px] font-semibold text-slate-500 dark:text-slate-400">
              {search || filter !== "All" ? "No invoices match your filters" : "No invoices yet"}
            </p>
            <p className="text-[12px] text-slate-400 dark:text-slate-600 mt-1">
              {search || filter !== "All" ? "Try adjusting your search or filter" : "Click New Invoice to create your first one"}
            </p>
            {!search && filter === "All" && (
              <button onClick={handleNew} className="mt-5 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-bold transition-all">
                <Plus size={14} /> New Invoice
              </button>
            )}
          </div>
        )}

        {/* Table */}
        {!loading && !error && displayed.length > 0 && (
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-[#0d1117] border-b border-slate-100 dark:border-white/[.05]">
                <th className="text-left text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest px-5 py-3 w-[150px]">Invoice</th>
                <th className="text-left text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest px-4 py-3">Client</th>
                <th className="text-right text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest px-4 py-3 w-[120px]">Amount</th>
                <th className="text-right text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest px-4 py-3 w-[110px]">Date</th>
                <th className="text-center text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest px-4 py-3 w-[100px]">Status</th>
                <th className="w-[80px] px-5 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {displayed.map((inv) => {
                const col = avatarColor(inv.client_name);
                return (
                  <tr
                    key={inv.id}
                    className="border-b border-slate-50 dark:border-white/[.04] last:border-0 hover:bg-slate-50 dark:hover:bg-white/[.02] transition-colors cursor-pointer"
                    onClick={() => handleView(inv.id)}
                  >
                    <td className="px-5 py-3.5 w-[150px]">
                      <span className="font-mono text-[12px] font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/20 px-2 py-1 rounded-lg whitespace-nowrap">
                        {inv.invoice_number}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[12px] font-bold flex-shrink-0 border border-slate-200 dark:border-white/[.08] ${col.bg} ${col.text}`}>
                          {(inv.client_name || "?").charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-slate-800 dark:text-slate-200 truncate">{inv.client_name || "—"}</p>
                          {inv.client_email && <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate">{inv.client_email}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right w-[120px]">
                      <span className="text-[13px] font-bold text-slate-800 dark:text-slate-200 font-mono whitespace-nowrap">
                        {fmtAmount(inv.total, inv.currency)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right w-[110px]">
                      <span className="text-[12px] text-slate-400 dark:text-slate-500 whitespace-nowrap">
                        {fmtDate(inv.invoice_date)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-center w-[100px]">
                      <StatusBadge inv={inv} />
                    </td>
                    <td className="px-5 py-3.5 text-right w-[80px]">
                      <button
                        onClick={(e) => { e.stopPropagation(); handleView(inv.id); }}
                        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/[.08] bg-white dark:bg-white/[.03] text-slate-500 dark:text-slate-400 hover:border-blue-400 dark:hover:border-blue-500/50 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10 text-[11px] font-bold transition-all whitespace-nowrap ml-auto"
                      >
                        <Eye size={11} /> View
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
