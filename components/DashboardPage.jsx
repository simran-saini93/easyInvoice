"use client";

import { useState, useEffect, useCallback } from "react";
import {
  FileText, CheckCircle, AlertCircle, Clock,
  TrendingUp, TrendingDown, Repeat, Plus,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/useAuthStore";
import { getInvoices, getInvoiceStats } from "@/lib/operations/invoiceOperations";
import { formatDateByLang } from "@/lib/utils";
import { supabase } from "@/lib/supabaseClient";

const STATUS_STYLES = {
  paid:    "bg-emerald-100 dark:bg-emerald-500/[.12] text-emerald-700 dark:text-emerald-400",
  unpaid:  "bg-red-100 dark:bg-red-500/[.12] text-red-600 dark:text-red-400",
  sent:    "bg-blue-100 dark:bg-blue-500/[.12] text-blue-700 dark:text-blue-400",
  overdue: "bg-amber-100 dark:bg-amber-500/[.12] text-amber-700 dark:text-amber-400",
  draft:   "bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400",
};

const FREQ_COLORS = {
  weekly:    { bg: "bg-amber-100 dark:bg-amber-500/[.12]",    text: "text-amber-700 dark:text-amber-400"    },
  biweekly:  { bg: "bg-purple-100 dark:bg-purple-500/[.12]",  text: "text-purple-700 dark:text-purple-400"  },
  monthly:   { bg: "bg-blue-100 dark:bg-blue-500/[.12]",      text: "text-blue-700 dark:text-blue-400"      },
  quarterly: { bg: "bg-emerald-100 dark:bg-emerald-500/[.12]",text: "text-emerald-700 dark:text-emerald-400"},
};

function fmt(amount, currency = "$") {
  return `${currency}${Number(amount || 0).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

// ─── Stat card ────────────────────────────────────────────────────────────────
function StatCard({ title, value, trend, trendLabel, icon: Icon, iconBg, iconColor }) {
  const isUp = trend === "up";
  return (
    <div className="bg-white dark:bg-[#1c2333] border border-slate-200 dark:border-white/[.07] rounded-2xl p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <p className="text-slate-500 dark:text-slate-400 text-[11px] font-bold uppercase tracking-[.06em]">{title}</p>
        <div className={`w-9 h-9 rounded-[10px] flex items-center justify-center ${iconBg}`}>
          <Icon size={17} className={iconColor} strokeWidth={2} />
        </div>
      </div>
      <p className="text-slate-900 dark:text-white text-[26px] font-extrabold leading-none">{value}</p>
      <p className={`text-xs font-semibold flex items-center gap-1 ${isUp ? "text-emerald-500" : "text-red-400"}`}>
        {isUp ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
        {trendLabel}
      </p>
    </div>
  );
}

// ─── Bar Chart ────────────────────────────────────────────────────────────────
function RevenueChart({ monthly = [], currency = "$" }) {
  const max = Math.max(...monthly.map((m) => Math.max(m.total, m.paid)), 1);

  return (
    <div className="bg-white dark:bg-[#1c2333] border border-slate-200 dark:border-white/[.07] rounded-2xl p-5 h-full">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="text-slate-900 dark:text-white font-bold text-sm">Revenue Overview</h3>
          <p className="text-slate-400 dark:text-slate-500 text-xs mt-0.5">Last 6 months</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500">
            <span className="w-2.5 h-2.5 rounded-sm bg-blue-500/60 dark:bg-blue-500/50 inline-block" />
            Invoiced
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
            Paid
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="flex items-end gap-2.5" style={{ height: "180px" }}>
        {monthly.map((m, i) => {
          const totalH = Math.max((m.total / max) * 160, m.total > 0 ? 6 : 0);
          const paidH  = Math.max((m.paid  / max) * 160, m.paid  > 0 ? 6 : 0);
          return (
            <div key={i} className="flex-1 flex flex-col items-center gap-2 group">
              {/* Tooltip */}
              <div className="relative w-full flex justify-center">
                <div className="absolute bottom-full mb-2 hidden group-hover:flex flex-col items-center z-10 pointer-events-none">
                  <div className="bg-slate-900 dark:bg-slate-700 text-white text-[11px] rounded-lg px-3 py-2 whitespace-nowrap shadow-xl">
                    <p className="font-bold mb-1">{m.month}</p>
                    <p className="text-slate-300">Invoiced: {fmt(m.total, currency)}</p>
                    <p className="text-emerald-400">Paid: {fmt(m.paid, currency)}</p>
                    <p className="text-slate-400">{m.count} invoice{m.count !== 1 ? "s" : ""}</p>
                  </div>
                  <div className="w-2 h-2 bg-slate-900 dark:bg-slate-700 rotate-45 -mt-1" />
                </div>

                {/* Bars */}
                <div className="flex items-end gap-1 w-full justify-center" style={{ height: "160px" }}>
                  <div
                    className="w-5 bg-blue-500/50 dark:bg-blue-500/40 rounded-t-md transition-all duration-500 hover:bg-blue-500/70"
                    style={{ height: `${totalH}px` }}
                  />
                  <div
                    className="w-5 bg-emerald-500 rounded-t-md transition-all duration-500 hover:bg-emerald-400"
                    style={{ height: `${paidH}px` }}
                  />
                </div>
              </div>
              <span className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold">{m.month}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Recurring sidebar ────────────────────────────────────────────────────────
function RecurringSidebar({ recurring = [], currency = "$" }) {
  const router = useRouter();
  return (
    <div className="bg-white dark:bg-[#1c2333] border border-slate-200 dark:border-white/[.07] rounded-2xl overflow-hidden flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-white/[.06]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-[10px] flex items-center justify-center bg-blue-50 dark:bg-blue-500/[.10]">
            <Repeat size={15} className="text-blue-600 dark:text-blue-400" strokeWidth={2} />
          </div>
          <div>
            <h3 className="text-slate-900 dark:text-white font-bold text-sm">Recurring</h3>
            <p className="text-slate-400 dark:text-slate-500 text-xs">
              {recurring.length} active schedule{recurring.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>
        <button
          onClick={() => router.push("/recurring")}
          className="text-blue-600 dark:text-blue-400 text-xs font-bold hover:underline"
        >
          View all →
        </button>
      </div>

      {/* Items */}
      {recurring.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center px-5 py-8 text-center gap-2">
          <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-white/[.05] flex items-center justify-center mb-1">
            <Repeat size={18} className="text-slate-400 dark:text-slate-500" />
          </div>
          <p className="text-slate-600 dark:text-slate-400 text-sm font-semibold">No schedules yet</p>
          <p className="text-slate-400 dark:text-slate-500 text-xs">Automate your repeating billing</p>
          <button
            onClick={() => router.push("/recurring")}
            className="mt-2 flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
          >
            <Plus size={12} /> New Schedule
          </button>
        </div>
      ) : (
        <>
          <div className="flex-1 divide-y divide-slate-50 dark:divide-white/[.03] overflow-y-auto">
            {recurring.map((r) => {
              const c = FREQ_COLORS[r.frequency] || FREQ_COLORS.monthly;
              return (
                <div
                  key={r.id}
                  className="flex items-center justify-between px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-white/[.02] transition-colors cursor-pointer"
                  onClick={() => router.push("/recurring")}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${c.bg}`}>
                      <Repeat size={12} className={c.text} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-slate-900 dark:text-slate-200 text-sm font-semibold truncate">
                        {r.template_payload?.to?.name || "Client"}
                      </p>
                      <p className="text-slate-400 dark:text-slate-500 text-xs truncate">{r.base_description}</p>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0 ml-3">
                    <p className="text-slate-900 dark:text-white text-sm font-bold">
                      {r.currency}{Number(r.total).toFixed(2)}
                    </p>
                    <p className="text-slate-400 dark:text-slate-500 text-xs">
                      {r.next_run_date
                        ? new Date(r.next_run_date).toLocaleDateString("en-US", { month: "short", day: "numeric" })
                        : "—"}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
          {/* Footer */}
          <div className="px-5 py-3 border-t border-slate-100 dark:border-white/[.06]">
            <button
              onClick={() => router.push("/recurring")}
              className="w-full flex items-center justify-center gap-1.5 text-xs font-bold px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              <Plus size={12} /> New Schedule
            </button>
          </div>
        </>
      )}
    </div>
  );
}

// ─── Recent invoices — UNTOUCHED ──────────────────────────────────────────────
function RecentInvoices({ invoices = [] }) {
  const router = useRouter();

  const COLORS = [
    "bg-violet-100 dark:bg-violet-500/15 text-violet-700 dark:text-violet-400",
    "bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
    "bg-orange-100 dark:bg-orange-500/15 text-orange-700 dark:text-orange-400",
    "bg-blue-100 dark:bg-blue-500/15 text-blue-700 dark:text-blue-400",
    "bg-pink-100 dark:bg-pink-500/15 text-pink-700 dark:text-pink-400",
  ];

  return (
    <div className="bg-white dark:bg-[#1c2333] border border-slate-200 dark:border-white/[.07] rounded-2xl overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-white/[.06]">
        <div>
          <h3 className="text-slate-900 dark:text-white font-bold text-sm">Recent Invoices</h3>
          <p className="text-slate-400 dark:text-slate-500 text-xs mt-0.5">
            Last {invoices.length} invoice{invoices.length !== 1 ? "s" : ""}
          </p>
        </div>
        <button
          onClick={() => router.push("/invoices")}
          className="text-blue-600 dark:text-blue-400 text-xs font-bold hover:underline"
        >
          View all →
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-100 dark:border-white/[.06]">
              {["Invoice", "Client", "Amount", "Date", "Status"].map((h) => (
                <th key={h} className="px-5 py-3 text-left text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-[.06em]">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 dark:divide-white/[.03]">
            {invoices.length === 0 ? (
              <tr>
                <td colSpan="5" className="px-5 py-10 text-center text-slate-400 dark:text-slate-500 text-sm">
                  No invoices yet. Create your first invoice to get started.
                </td>
              </tr>
            ) : (
              invoices.slice(0, 5).map((inv, idx) => {
                const initials = (inv.client_name || "?").slice(0, 1).toUpperCase();
                const color    = COLORS[idx % COLORS.length];
                return (
                  <tr
                    key={inv.id}
                    onClick={() => router.push(`/invoices/${inv.id}`)}
                    className="hover:bg-slate-50 dark:hover:bg-white/[.02] transition-colors cursor-pointer"
                  >
                    <td className="px-5 py-3.5 text-slate-900 dark:text-white text-sm font-bold">
                      {inv.invoice_number}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-extrabold text-xs flex-shrink-0 ${color}`}>
                          {initials}
                        </div>
                        <span className="text-slate-900 dark:text-slate-200 text-sm">{inv.client_name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-900 dark:text-white text-sm font-bold">
                      {inv.currency}{Number(inv.total).toFixed(2)}
                    </td>
                    <td className="px-5 py-3.5 text-slate-400 dark:text-slate-500 text-sm hidden sm:table-cell">
                      {formatDateByLang(inv.invoice_date, "en")}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full capitalize ${STATUS_STYLES[inv.status] || STATUS_STYLES.draft}`}>
                        {inv.status}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const business = useAuthStore((s) => s.business);

  const [invoices,  setInvoices]  = useState([]);
  const [stats,     setStats]     = useState(null);
  const [recurring, setRecurring] = useState([]);
  const [loading,   setLoading]   = useState(true);

  const currency = business?.currency || "$";

  const load = useCallback(async () => {
    if (!business) return;
    try {
      const [invoicesRes, statsRes, recurringRes] = await Promise.all([
        getInvoices(business.id, { limit: 5 }),
        getInvoiceStats(business.id),
        supabase
          .from("recurring_invoices")
          .select("id, frequency, next_run_date, status, total, currency, template_payload, base_description")
          .eq("business_id", business.id)
          .eq("status", "active")
          .order("next_run_date", { ascending: true })
          .limit(5),
      ]);
      if (invoicesRes.success) setInvoices(invoicesRes.data);
      if (statsRes.success)    setStats(statsRes.data);
      if (!recurringRes.error) setRecurring(recurringRes.data || []);
    } catch (err) {
      console.error("Dashboard load error:", err);
    } finally {
      setLoading(false);
    }
  }, [business]);

  useEffect(() => { load(); }, [load]);

  // Realtime
  useEffect(() => {
    if (!business?.id) return;
    const ch = supabase
      .channel(`dashboard:${business.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "invoices", filter: `business_id=eq.${business.id}` },
        () => load())
      .subscribe();
    return () => supabase.removeChannel(ch);
  }, [business?.id, load]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-65px)]">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-600 dark:text-slate-400">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const statCards = stats ? [
    {
      title:      "Total Invoiced",
      value:      fmt(stats.total_invoiced, currency),
      trend:      "up",
      trendLabel: `${stats.total} invoice${stats.total !== 1 ? "s" : ""} total`,
      icon:       FileText,
      iconBg:     "bg-blue-50 dark:bg-blue-500/[.10]",
      iconColor:  "text-blue-600 dark:text-blue-400",
    },
    {
      title:      "Paid",
      value:      fmt(stats.total_revenue, currency),
      trend:      "up",
      trendLabel: `${stats.paid} paid invoice${stats.paid !== 1 ? "s" : ""}`,
      icon:       CheckCircle,
      iconBg:     "bg-emerald-50 dark:bg-emerald-500/[.10]",
      iconColor:  "text-emerald-600 dark:text-emerald-400",
    },
    {
      title:      "Pending",
      value:      fmt(stats.pending_amount, currency),
      trend:      stats.pending_amount > 0 ? "down" : "up",
      trendLabel: `${stats.sent} awaiting payment`,
      icon:       AlertCircle,
      iconBg:     "bg-amber-50 dark:bg-amber-500/[.10]",
      iconColor:  "text-amber-500 dark:text-amber-400",
    },
    {
      title:      "Overdue",
      value:      fmt(stats.overdue_amount, currency),
      trend:      stats.overdue > 0 ? "down" : "up",
      trendLabel: stats.overdue > 0 ? `${stats.overdue} invoice${stats.overdue !== 1 ? "s" : ""} overdue` : "All caught up",
      icon:       Clock,
      iconBg:     "bg-red-50 dark:bg-red-500/[.10]",
      iconColor:  "text-red-500 dark:text-red-400",
    },
  ] : [];

  return (
    <div className="p-5 md:p-6 flex flex-col gap-5">

      {/* Welcome */}
      {business && (
        <div>
          <h2 className="text-slate-900 dark:text-white font-extrabold text-lg">Welcome back 👋</h2>
          <p className="text-slate-400 dark:text-slate-500 text-sm mt-0.5">
            Here's what's happening with{" "}
            <span className="font-semibold text-blue-600 dark:text-blue-400">{business.name}</span> today.
          </p>
        </div>
      )}

      {/* Stat cards */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((s) => <StatCard key={s.title} {...s} />)}
        </div>
      )}

      {/* Chart + Recurring sidebar */}
      {stats && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5" style={{ minHeight: "280px" }}>
          <div className="lg:col-span-2">
            <RevenueChart monthly={stats.monthly || []} currency={currency} />
          </div>
          <RecurringSidebar recurring={recurring} currency={currency} />
        </div>
      )}

      {/* Recent invoices — untouched */}
      <RecentInvoices invoices={invoices} />

    </div>
  );
}
