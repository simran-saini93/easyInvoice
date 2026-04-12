"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuthStore } from "@/store/useAuthStore";
import {
  FileText, DollarSign, TrendingUp, AlertCircle, Download,
  FileSpreadsheet, Loader2, RefreshCw, BarChart3, Calendar,
} from "lucide-react";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt(n, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency", currency,
    minimumFractionDigits: 0, maximumFractionDigits: 0,
  }).format(n || 0);
}

function today() {
  return new Date().toISOString().split("T")[0];
}

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().split("T")[0];
}

function startOfMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
}

function startOfWeek() {
  const d   = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return d.toISOString().split("T")[0];
}

const PRESETS = [
  { label: "This Week",  from: startOfWeek,   to: today },
  { label: "This Month", from: startOfMonth,  to: today },
  { label: "Last 30d",   from: () => daysAgo(30), to: today },
  { label: "Last 90d",   from: () => daysAgo(90), to: today },
  { label: "This Year",  from: () => `${new Date().getFullYear()}-01-01`, to: today },
  { label: "Custom",     from: null, to: null },
];

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({ label, value, sub, icon: Icon, iconBg, iconColor }) {
  return (
    <div className="bg-white dark:bg-[#1c2333] border border-slate-200 dark:border-white/[.07] rounded-2xl p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-bold uppercase tracking-[.06em] text-slate-400">{label}</p>
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${iconBg}`}>
          <Icon size={15} className={iconColor} />
        </div>
      </div>
      <p className="text-slate-900 dark:text-white font-extrabold text-2xl">{value}</p>
      {sub && <p className="text-[12px] text-slate-400 font-medium">{sub}</p>}
    </div>
  );
}

// ─── Bar Chart (pure CSS) ─────────────────────────────────────────────────────

function BarChart({ data, currency }) {
  const max = Math.max(...data.map((d) => d.total || 0), 1);
  if (data.length === 0) return <p className="text-slate-400 text-sm text-center py-8">No data for this period</p>;
  return (
    <div className="flex items-end gap-2 h-40 w-full">
      {data.map((d, i) => {
        const h = Math.max((d.total / max) * 100, 2);
        return (
          <div key={i} className="flex-1 flex flex-col items-center gap-1.5 group min-w-0">
            <div className="relative w-full flex items-end justify-center" style={{ height: "120px" }}>
              <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 hidden group-hover:flex flex-col items-center bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[10px] font-bold px-2 py-1 rounded-lg whitespace-nowrap z-10 shadow-lg">
                <span>{fmt(d.total, currency)}</span>
                <span className="opacity-60">{d.count} inv</span>
              </div>
              <div className="w-full rounded-t-lg bg-blue-500 group-hover:bg-blue-400 transition-all duration-300" style={{ height: `${h}%` }} />
            </div>
            <p className="text-[9px] text-slate-400 font-medium truncate w-full text-center">{d.label}</p>
          </div>
        );
      })}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function ReportsPage() {
  const business = useAuthStore((s) => s.business);

  const [data,      setData]      = useState(null);
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState(null);
  const [preset,    setPreset]    = useState(1); // "This Month" default
  const [from,      setFrom]      = useState(startOfMonth());
  const [to,        setTo]        = useState(today());
  const [groupBy,   setGroupBy]   = useState("month"); // "month" | "week"
  const [exporting, setExporting] = useState(null);

  const isCustom = preset === 5;

  const applyPreset = (i) => {
    setPreset(i);
    if (i !== 5) {
      setFrom(PRESETS[i].from());
      setTo(PRESETS[i].to());
    }
  };

  // ── Fetch ──────────────────────────────────────────────────────────────────
  const fetchReports = useCallback(async () => {
    if (!business?.id || !from || !to) return;
    setLoading(true);
    setError(null);
    try {
      const res  = await fetch(`/api/reports?business_id=${business.id}&from=${from}&to=${to}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load");
      setData(json);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [business?.id, from, to]);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  // ── Export PDF ─────────────────────────────────────────────────────────────
  const exportPDF = async () => {
    if (!data) return;
    setExporting("pdf");
    try {
      const { default: jsPDF } = await import("jspdf");
      const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const c   = data.currency;
      const W   = 210;
      const M   = 16;
      let y = 20;

      // Header
      doc.setFillColor(26, 26, 46);
      doc.rect(0, 0, W, 38, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(18); doc.setFont("helvetica", "bold");
      doc.text("Sent Invoices Report", M, 16);
      doc.setFontSize(10); doc.setFont("helvetica", "normal");
      doc.text(`${business?.name}`, M, 26);
      doc.text(`${from} → ${to}`, W - M, 26, { align: "right" });
      doc.text(`Generated ${new Date().toLocaleDateString("en-US", { dateStyle: "long" })}`, W - M, 32, { align: "right" });
      y = 50;

      // Summary
      doc.setTextColor(30, 30, 30);
      doc.setFontSize(13); doc.setFont("helvetica", "bold");
      doc.text("Summary", M, y); y += 8;

      [
        ["Total Invoices Sent", String(data.totalInvoices)],
        ["Total Revenue",       fmt(data.totalRevenue,  c)],
        ["Total Subtotal",      fmt(data.totalSubtotal, c)],
        ["Total Tax",           fmt(data.totalTax,      c)],
        ["Total Discount",      fmt(data.totalDiscount, c)],
      ].forEach(([label, val]) => {
        doc.setFontSize(10); doc.setFont("helvetica", "normal"); doc.setTextColor(80, 80, 80);
        doc.text(label, M + 2, y);
        doc.setFont("helvetica", "bold"); doc.setTextColor(30, 30, 30);
        doc.text(val, 140, y);
        y += 7;
      });
      y += 4;

      // By Month
      doc.setFontSize(13); doc.setFont("helvetica", "bold"); doc.setTextColor(30, 30, 30);
      doc.text("Revenue by Month", M, y); y += 8;
      doc.setFillColor(245, 247, 250);
      doc.rect(M, y - 5, W - M * 2, 7, "F");
      doc.setFontSize(9); doc.setFont("helvetica", "bold"); doc.setTextColor(100, 100, 100);
      doc.text("Period", M + 2, y); doc.text("Invoices", 100, y); doc.text("Revenue", 150, y);
      y += 6;
      data.byMonth.forEach((m, i) => {
        if (i % 2 === 0) { doc.setFillColor(250, 251, 252); doc.rect(M, y - 4, W - M * 2, 7, "F"); }
        doc.setFont("helvetica", "normal"); doc.setTextColor(40, 40, 40);
        doc.text(m.label, M + 2, y); doc.text(String(m.count), 100, y); doc.text(fmt(m.total, c), 150, y);
        y += 7;
      });
      y += 4;

      // Top Clients
      doc.setFontSize(13); doc.setFont("helvetica", "bold"); doc.setTextColor(30, 30, 30);
      doc.text("Top Clients", M, y); y += 8;
      data.topClients.forEach((cl, i) => {
        doc.setFontSize(10); doc.setFont("helvetica", "normal"); doc.setTextColor(80, 80, 80);
        doc.text(`${i + 1}. ${cl.name}`, M + 2, y);
        doc.setFont("helvetica", "bold"); doc.setTextColor(30, 30, 30);
        doc.text(fmt(cl.total, c), 140, y);
        doc.setFont("helvetica", "normal"); doc.setTextColor(120, 120, 120);
        doc.text(`${cl.count} invoice${cl.count !== 1 ? "s" : ""}`, 170, y);
        y += 7;
      });

      // Invoice list
      if (y < 240) {
        y += 4;
        doc.setFontSize(13); doc.setFont("helvetica", "bold"); doc.setTextColor(30, 30, 30);
        doc.text("Invoice List", M, y); y += 8;
        doc.setFillColor(245, 247, 250);
        doc.rect(M, y - 5, W - M * 2, 7, "F");
        doc.setFontSize(8); doc.setFont("helvetica", "bold"); doc.setTextColor(100, 100, 100);
        doc.text("Invoice #", M + 2, y); doc.text("Client", 50, y); doc.text("Date", 110, y); doc.text("Total", 155, y);
        y += 6;
        data.invoices.slice(0, 20).forEach((inv, i) => {
          if (y > 270) return;
          if (i % 2 === 0) { doc.setFillColor(250, 251, 252); doc.rect(M, y - 4, W - M * 2, 7, "F"); }
          doc.setFont("helvetica", "normal"); doc.setTextColor(40, 40, 40);
          doc.text(inv.invoice_number || "—", M + 2, y);
          doc.text((inv.client_name || "—").slice(0, 30), 50, y);
          doc.text(inv.invoice_date || "—", 110, y);
          doc.text(fmt(inv.total, c), 155, y);
          y += 6;
        });
      }

      doc.setFontSize(8); doc.setTextColor(160, 160, 160);
      doc.text("Generated by EasyInvoice", M, 287);
      doc.text(new Date().toLocaleDateString(), W - M, 287, { align: "right" });

      doc.save(`report-${business?.name?.replace(/\s+/g, "-").toLowerCase()}-${from}-${to}.pdf`);
    } catch (err) {
      alert("PDF export failed: " + err.message);
    } finally {
      setExporting(null);
    }
  };

  // ── Export Excel ───────────────────────────────────────────────────────────
  const exportExcel = async () => {
    if (!data) return;
    setExporting("excel");
    try {
      const XLSX = await import("xlsx");
      const wb   = XLSX.utils.book_new();
      const c    = data.currency;

      // Summary sheet
      const ws1 = XLSX.utils.aoa_to_sheet([
        ["EasyInvoice — Sent Invoices Report"],
        [`Business: ${business?.name}`, "", `Period: ${from} to ${to}`],
        [],
        ["SUMMARY"],
        ["Total Invoices Sent", data.totalInvoices],
        ["Total Revenue",       data.totalRevenue],
        ["Total Subtotal",      data.totalSubtotal],
        ["Total Tax",           data.totalTax],
        ["Total Discount",      data.totalDiscount],
        [],
        ["BY MONTH"],
        ["Period", "Invoices", "Revenue"],
        ...data.byMonth.map((m) => [m.label, m.count, m.total]),
        [],
        ["BY WEEK"],
        ["Week", "Invoices", "Revenue"],
        ...data.byWeek.map((w) => [w.label, w.count, w.total]),
        [],
        ["TOP CLIENTS"],
        ["Client", "Invoices", "Revenue"],
        ...data.topClients.map((cl) => [cl.name, cl.count, cl.total]),
      ]);
      ws1["!cols"] = [{ wch: 28 }, { wch: 14 }, { wch: 20 }];
      XLSX.utils.book_append_sheet(wb, ws1, "Summary");

      // All invoices sheet
      const ws2 = XLSX.utils.aoa_to_sheet([
        ["Invoice #", "Client", "Email", "Date", "Due Date", "Subtotal", "Tax", "Discount", "Total", "Currency"],
        ...data.invoices.map((i) => [
          i.invoice_number, i.client_name, i.client_email,
          i.invoice_date, i.due_date,
          i.subtotal, i.tax_amount, i.discount_amount, i.total, i.currency,
        ]),
      ]);
      ws2["!cols"] = [{ wch: 14 }, { wch: 24 }, { wch: 24 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 12 }, { wch: 10 }];
      XLSX.utils.book_append_sheet(wb, ws2, "Invoices");

      XLSX.writeFile(wb, `report-${business?.name?.replace(/\s+/g, "-").toLowerCase()}-${from}-${to}.xlsx`);
    } catch (err) {
      alert("Excel export failed: " + err.message);
    } finally {
      setExporting(null);
    }
  };

  const currency  = data?.currency || "USD";
  const chartData = groupBy === "week" ? (data?.byWeek || []) : (data?.byMonth || []);

  return (
    <div className="p-5 md:p-6 max-w-6xl mx-auto">

      {/* Header */}
      <div className="flex items-start justify-between mb-5 flex-wrap gap-3">
        <div>
          <h2 className="text-slate-900 dark:text-white font-extrabold text-xl">Reports</h2>
          <p className="text-slate-400 dark:text-slate-500 text-sm mt-0.5">Sent invoice revenue & insights</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={fetchReports} disabled={loading} className="h-9 w-9 flex items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 text-slate-500 hover:bg-slate-50 dark:hover:bg-white/[.04] transition-colors disabled:opacity-50">
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          </button>
          <button onClick={exportPDF} disabled={!data || exporting === "pdf"} className="h-9 flex items-center gap-1.5 px-3 rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[.04] text-[12px] font-semibold transition-colors disabled:opacity-50">
            {exporting === "pdf" ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />} PDF
          </button>
          <button onClick={exportExcel} disabled={!data || exporting === "excel"} className="h-9 flex items-center gap-1.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[12px] font-bold transition-colors disabled:opacity-50">
            {exporting === "excel" ? <Loader2 size={13} className="animate-spin" /> : <FileSpreadsheet size={13} />} Excel
          </button>
        </div>
      </div>

      {/* Date range controls */}
      <div className="bg-white dark:bg-[#1c2333] border border-slate-200 dark:border-white/[.07] rounded-2xl p-4 mb-5">
        <div className="flex flex-wrap gap-2 mb-3">
          {PRESETS.map((p, i) => (
            <button key={i} onClick={() => applyPreset(i)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-colors ${preset === i ? "bg-blue-600 text-white" : "bg-slate-100 dark:bg-white/[.06] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/[.1]"}`}>
              {p.label}
            </button>
          ))}
        </div>
        {isCustom && (
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <label className="text-[11px] font-bold uppercase tracking-wide text-slate-400">From</label>
              <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="inp text-[13px] py-1.5 px-2 h-8" />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-[11px] font-bold uppercase tracking-wide text-slate-400">To</label>
              <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="inp text-[13px] py-1.5 px-2 h-8" />
            </div>
            <button onClick={fetchReports} className="h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[12px] font-bold transition-colors">
              Apply
            </button>
          </div>
        )}
        {!isCustom && (
          <p className="text-[12px] text-slate-400">
            <Calendar size={12} className="inline mr-1" />
            {from} → {to}
          </p>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm border bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 mb-5">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {/* Loading */}
      {loading && !data && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
          {[1,2,3,4].map((i) => <div key={i} className="h-28 bg-white dark:bg-[#1c2333] border border-slate-200 dark:border-white/[.07] rounded-2xl animate-pulse" />)}
        </div>
      )}

      {data && (
        <>
          {/* Stat cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
            <StatCard label="Invoices Sent"   value={data.totalInvoices}          sub="In selected period"         icon={FileText}   iconBg="bg-blue-50 dark:bg-blue-500/10"   iconColor="text-blue-600 dark:text-blue-400" />
            <StatCard label="Total Revenue"   value={fmt(data.totalRevenue, currency)}  sub="From sent invoices"    icon={DollarSign} iconBg="bg-emerald-50 dark:bg-emerald-500/10" iconColor="text-emerald-600 dark:text-emerald-400" />
            <StatCard label="Total Tax"       value={fmt(data.totalTax, currency)}      sub="Tax collected"         icon={TrendingUp} iconBg="bg-violet-50 dark:bg-violet-500/10"  iconColor="text-violet-600 dark:text-violet-400" />
            <StatCard label="Total Discount"  value={fmt(data.totalDiscount, currency)} sub="Discounts applied"     icon={BarChart3}  iconBg="bg-amber-50 dark:bg-amber-500/10"    iconColor="text-amber-600 dark:text-amber-400" />
          </div>

          {/* Chart */}
          <div className="bg-white dark:bg-[#1c2333] border border-slate-200 dark:border-white/[.07] rounded-2xl p-5 mb-5">
            <div className="flex items-center justify-between mb-4">
              <p className="text-slate-900 dark:text-white font-bold text-[14px]">Revenue Over Time</p>
              <div className="flex gap-1.5">
                {["month", "week"].map((g) => (
                  <button key={g} onClick={() => setGroupBy(g)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors ${groupBy === g ? "bg-blue-600 text-white" : "bg-slate-100 dark:bg-white/[.06] text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-white/[.1]"}`}>
                    {g === "month" ? "Monthly" : "Weekly"}
                  </button>
                ))}
              </div>
            </div>
            <BarChart data={chartData} currency={currency} />
          </div>

          {/* Top clients + Invoice list */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

            {/* Top clients */}
            <div className="bg-white dark:bg-[#1c2333] border border-slate-200 dark:border-white/[.07] rounded-2xl p-5">
              <p className="text-slate-900 dark:text-white font-bold text-[14px] mb-4">Top Clients</p>
              {data.topClients.length === 0
                ? <p className="text-slate-400 text-sm text-center py-6">No data</p>
                : (
                  <div className="flex flex-col gap-3">
                    {data.topClients.map((cl, i) => {
                      const w = (cl.total / data.topClients[0].total) * 100;
                      return (
                        <div key={i}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[13px] font-semibold text-slate-700 dark:text-slate-200 truncate max-w-[60%]">
                              <span className="text-slate-400 mr-1">#{i + 1}</span>{cl.name}
                            </span>
                            <span className="text-[13px] font-bold text-slate-900 dark:text-white">{fmt(cl.total, currency)}</span>
                          </div>
                          <div className="h-1.5 bg-slate-100 dark:bg-white/[.06] rounded-full overflow-hidden">
                            <div className="h-full bg-blue-500 rounded-full" style={{ width: `${w}%` }} />
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5">{cl.count} invoice{cl.count !== 1 ? "s" : ""}</p>
                        </div>
                      );
                    })}
                  </div>
                )
              }
            </div>

            {/* Recent invoices */}
            <div className="bg-white dark:bg-[#1c2333] border border-slate-200 dark:border-white/[.07] rounded-2xl p-5">
              <p className="text-slate-900 dark:text-white font-bold text-[14px] mb-4">
                Invoices <span className="text-slate-400 font-normal text-[12px]">({data.totalInvoices})</span>
              </p>
              {data.invoices.length === 0
                ? <p className="text-slate-400 text-sm text-center py-6">No sent invoices in this period</p>
                : (
                  <div className="overflow-y-auto max-h-56">
                    <table className="w-full text-[12px]">
                      <thead>
                        <tr className="border-b border-slate-100 dark:border-white/[.05]">
                          {["Invoice #", "Client", "Date", "Total"].map((h) => (
                            <th key={h} className="text-left py-2 text-[10px] font-bold uppercase tracking-wide text-slate-400">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {data.invoices.map((inv) => (
                          <tr key={inv.id} className="border-b border-slate-50 dark:border-white/[.03] hover:bg-slate-50 dark:hover:bg-white/[.02]">
                            <td className="py-2 font-mono text-slate-600 dark:text-slate-300">{inv.invoice_number}</td>
                            <td className="py-2 text-slate-700 dark:text-slate-200 truncate max-w-[80px]">{inv.client_name}</td>
                            <td className="py-2 text-slate-400">{inv.invoice_date}</td>
                            <td className="py-2 font-bold text-slate-900 dark:text-white">{fmt(inv.total, currency)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              }
            </div>
          </div>
        </>
      )}

      {/* Empty state */}
      {!loading && !error && data?.totalInvoices === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center mt-4">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-white/[.05] flex items-center justify-center mb-4">
            <BarChart3 size={26} className="text-slate-400" />
          </div>
          <h3 className="text-slate-900 dark:text-white font-bold text-[15px] mb-1">No sent invoices</h3>
          <p className="text-slate-400 text-sm">No invoices were sent in this date range.</p>
        </div>
      )}
    </div>
  );
}
