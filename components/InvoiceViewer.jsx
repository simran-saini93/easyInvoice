"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Download, Printer, Loader2, AlertCircle, Mail, Check } from "lucide-react";
import { supabase }                          from "@/lib/supabaseClient";
import { generateA4PDF, downloadPDF }        from "@/lib/generators/pdfGenerator";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";

const fmt = (v, cur) => `${cur}${Number(v || 0).toFixed(2)}`;

// ─── Invoice renderer ─────────────────────────────────────────────────────────
// payload shape (from buildPayload):
//   { logo, from, to, items, notes, terms, footer, showDueDate, printLayout }
// financial data comes from inv columns:
//   tax_rate, discount_rate, subtotal, tax_amount, discount_amount, total

function InvoiceView({ inv }) {
  // payload IS the invoice data — not payload.invoiceData
  const p   = inv.payload   || {};
  const cur = inv.currency  || "$";

  const logo  = p.logo  || {};
  const from  = p.from  || {};
  const to    = p.to    || {};
  const items = p.items || [];
  const notes   = p.notes  || "";
  const terms   = p.terms  || "";
  const footer  = p.footer || "";

  // Use stored financials from DB columns (most accurate)
  const subtotal    = Number(inv.subtotal        || 0);
  const taxRate     = Number(inv.tax_rate        || 0);
  const discRate    = Number(inv.discount_rate   || 0);
  const taxAmt      = Number(inv.tax_amount      || 0);
  const discAmt     = Number(inv.discount_amount || 0);
  const total       = Number(inv.total           || 0);

  return (
    <div
      id="a4-invoice-print"
      className="bg-white"
      style={{ width: "210mm", minHeight: "297mm" }}
    >
      {/* ── Header ── */}
      <div className="p-10 border-b border-slate-100">

        {/* Logo */}
        <div className="mb-6">
          {logo.type === "image" && logo.image
            ? <img src={logo.image} alt="Logo" className="h-14 object-contain" />
            : logo.type === "text" && logo.text
              ? <h1 className="text-3xl font-bold text-slate-900 tracking-tight">{logo.text}</h1>
              : null}
        </div>

        <div className="flex justify-between items-start gap-6">
          {/* From */}
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">From</p>
            {from.name    && <p className="text-xl font-bold text-slate-800">{from.name}</p>}
            {from.email   && <p className="text-slate-500 text-sm">{from.email}</p>}
            {from.phone   && <p className="text-slate-500 text-sm">{from.phone}</p>}
            {from.address && <p className="text-slate-500 text-sm whitespace-pre-line">{from.address}</p>}
            {(from.customFields || []).map((cf, i) =>
              cf.value ? (
                <p key={i} className="text-slate-500 text-sm">
                  <span className="font-medium text-slate-600">{cf.label}:</span> {cf.value}
                </p>
              ) : null
            )}
          </div>

          {/* Invoice meta */}
          <div className="text-right">
            <h2 className="text-5xl font-thin text-slate-100 tracking-widest uppercase mb-4">Invoice</h2>
            <div className="space-y-1.5">
              <div className="flex justify-end gap-8">
                <span className="text-[11px] text-slate-400 uppercase tracking-wide font-semibold">Invoice #</span>
                <span className="text-blue-600 font-bold text-sm">{inv.invoice_number}</span>
              </div>
              <div className="flex justify-end gap-8">
                <span className="text-[11px] text-slate-400 uppercase tracking-wide font-semibold">Date</span>
                <span className="text-slate-700 text-sm">{fmtDate(inv.invoice_date)}</span>
              </div>
              {inv.due_date && (
                <div className="flex justify-end gap-8">
                  <span className="text-[11px] text-slate-400 uppercase tracking-wide font-semibold">Due Date</span>
                  <span className="text-slate-700 text-sm">{fmtDate(inv.due_date)}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Bill To ── */}
      <div className="px-10 py-8 border-b border-slate-100">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Bill To</p>
        <p className="text-xl font-bold text-slate-800">{to.name || inv.client_name || "—"}</p>
        {to.businessName && <p className="text-slate-600 text-sm font-medium mt-0.5">{to.businessName}</p>}
        {to.customerId && (
          <span className="inline-block mt-1 bg-slate-100 text-slate-500 text-[11px] font-bold px-2 py-0.5 rounded-md">
            ID: {to.customerId}
          </span>
        )}
        <div className="mt-1.5 space-y-0.5">
          {to.email   && <p className="text-slate-500 text-sm">{to.email}</p>}
          {to.phone   && <p className="text-slate-500 text-sm">{to.phone}</p>}
          {to.address && <p className="text-slate-500 text-sm whitespace-pre-line">{to.address}</p>}
          {(to.customFields || []).map((cf, i) =>
            cf.value ? (
              <p key={i} className="text-slate-500 text-sm">
                <span className="font-medium text-slate-600">{cf.label}:</span> {cf.value}
              </p>
            ) : null
          )}
        </div>
      </div>

      {/* ── Items ── */}
      <div className="px-10 py-6">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-slate-100">
              <th className="text-left text-[10px] font-bold text-slate-400 uppercase tracking-widest pb-3">Description</th>
              <th className="text-center text-[10px] font-bold text-slate-400 uppercase tracking-widest pb-3 w-20">Qty</th>
              <th className="text-right text-[10px] font-bold text-slate-400 uppercase tracking-widest pb-3 w-28">Rate</th>
              <th className="text-right text-[10px] font-bold text-slate-400 uppercase tracking-widest pb-3 w-28">Amount</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 && (
              <tr><td colSpan={4} className="py-6 text-center text-slate-300 text-sm">No items</td></tr>
            )}
            {items.map((item, idx) => (
              <tr key={idx} className="border-b border-slate-50 last:border-0">
                <td className="py-3.5 pr-4 text-slate-700 font-medium text-sm">{item.description}</td>
                <td className="py-3.5 text-center text-slate-500 text-sm">{item.quantity}</td>
                <td className="py-3.5 text-right text-slate-500 text-sm">{fmt(item.rate, cur)}</td>
                <td className="py-3.5 text-right text-slate-800 font-semibold text-sm">
                  {fmt(Number(item.quantity) * Number(item.rate), cur)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ── Totals ── */}
      <div className="px-10 pb-8 flex justify-end">
        <div className="w-64 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-slate-500">Subtotal</span>
            <span className="text-slate-700 font-medium">{fmt(subtotal, cur)}</span>
          </div>
          {taxRate > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Tax ({taxRate}%)</span>
              <span className="text-slate-700 font-medium">{fmt(taxAmt, cur)}</span>
            </div>
          )}
          {discRate > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Discount ({discRate}%)</span>
              <span className="text-red-500 font-medium">−{fmt(discAmt, cur)}</span>
            </div>
          )}
          <div className="h-px bg-slate-200 pt-1" />
          <div className="flex justify-between items-center">
            <span className="font-bold text-slate-800 text-base">Total</span>
            <span className="font-extrabold text-blue-600 text-xl">{fmt(total, cur)}</span>
          </div>
        </div>
      </div>

      {/* ── Notes & Terms ── */}
      {(notes || terms) && (
        <div className="px-10 py-8 border-t border-slate-100 grid grid-cols-2 gap-8">
          {notes && (
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Notes</p>
              <p className="text-sm text-slate-600 whitespace-pre-wrap">{notes}</p>
            </div>
          )}
          {terms && (
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Terms</p>
              <p className="text-sm text-slate-600 whitespace-pre-wrap">{terms}</p>
            </div>
          )}
        </div>
      )}

      {/* ── Footer ── */}
      {footer && (
        <div className="mt-auto px-10 py-5 border-t border-slate-100 bg-slate-50/50 text-center">
          <p className="text-xs text-slate-400 whitespace-pre-wrap leading-relaxed">{footer}</p>
        </div>
      )}
    </div>
  );
}

// ─── Main component ────────────────────────────────────────────────────────────

export default function InvoiceViewer({ invoiceId }) {
  const router = useRouter();
  const [inv,     setInv]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);
  const [dlBusy,    setDlBusy]    = useState(false);
  const [dlError,   setDlError]   = useState(null);
  const [emailBusy, setEmailBusy] = useState(false);
  const [waBusy,    setWaBusy]    = useState(false);
  const [actionDone, setActionDone] = useState(null); // "email" | "whatsapp"

  useEffect(() => {
    if (!invoiceId) return;
    (async () => {
      try {
        const { data, error } = await supabase
          .from("invoices")
          .select("*")
          .eq("id", invoiceId)
          .single();
        if (error) throw error;
        setInv(data);
      } catch (err) {
        setError(err.message || "Invoice not found");
      } finally {
        setLoading(false);
      }
    })();
  }, [invoiceId]);

  // Build invoiceData from stored payload for PDF generation
  const buildInvoiceDataForPDF = (inv) => {
    const p = inv.payload || {};
    // Must match the exact shape of invoiceData in useInvoiceStore
    // which is what buildInvoiceHTML / generateA4PDF expects
    return {
      invoiceNumber:     inv.invoice_number,
      customInvoiceNumber: true,           // prevent auto-increment on render
      date:              inv.invoice_date,
      dueDate:           inv.due_date      || "",
      showDueDate:       !!inv.due_date,
      logo:              p.logo            || { type: "text", text: "", image: "" },
      from:              { name: "", email: "", phone: "", address: "", customFields: [], ...(p.from || {}) },
      to:                { name: "", email: "", phone: "", address: "", businessName: "", customerId: "", customFields: [], ...(p.to || {}) },
      items:             (p.items || []).map(item => ({
        id:          item.id          || String(Math.random()),
        description: item.description || "",
        quantity:    Number(item.quantity || 0),
        rate:        Number(item.rate     || 0),
      })),
      notes:             p.notes        || "",
      terms:             p.terms        || "",
      taxRate:           Number(inv.tax_rate      || 0),
      discountRate:      Number(inv.discount_rate || 0),
      footer:            p.footer || "",
    };
  };

  // Currency symbol — stored as symbol in DB (e.g. "$", "£") not code
  const currencySymbol = inv?.currency || "$";

  const handleDownload = async () => {
    if (!inv) return;
    setDlBusy(true);
    setDlError(null);
    try {
      const invoiceData = buildInvoiceDataForPDF(inv);
      const blob = await generateA4PDF(invoiceData, currencySymbol, "en");
      downloadPDF(blob, inv.invoice_number);
    } catch (err) {
      setDlError(err.message || "Download failed");
    } finally {
      setDlBusy(false);
    }
  };

  const handlePrint = () => window.print();

  const handleEmail = async () => {
    const clientEmail = inv.client_email || inv.payload?.to?.email;
    if (!clientEmail) { setDlError("No client email on this invoice."); return; }
    setEmailBusy(true); setDlError(null);
    try {
      const invoiceData = buildInvoiceDataForPDF(inv);
      const blob    = await generateA4PDF(invoiceData, currencySymbol, "en");
      const base64  = await new Promise((res, rej) => {
        const r = new FileReader();
        r.onloadend = () => res(r.result.split(",")[1]);
        r.onerror = rej;
        r.readAsDataURL(blob);
      });

      const cur  = inv.currency || "$";
      const total = Number(inv.total || 0).toFixed(2);
      const items = (inv.payload?.items || []).map((i) =>
        `<tr>
          <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;">${i.description}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;text-align:center;">${i.quantity}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;text-align:right;">${cur}${Number(i.rate).toFixed(2)}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;text-align:right;font-weight:600;">${cur}${(Number(i.quantity)*Number(i.rate)).toFixed(2)}</td>
        </tr>`
      ).join("");

      const html = `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:600px;margin:0 auto;color:#1e293b;">
        <div style="background:#2563eb;padding:32px;border-radius:12px 12px 0 0;">
          <h1 style="margin:0;color:#fff;font-size:24px;font-weight:800;">Invoice ${inv.invoice_number}</h1>
          <p style="margin:8px 0 0;color:rgba(255,255,255,0.75);font-size:14px;">From ${inv.payload?.from?.name || ""}</p>
        </div>
        <div style="background:#fff;padding:32px;border:1px solid #e2e8f0;border-top:none;">
          <p style="margin:0 0 24px;font-size:14px;color:#64748b;">Hi ${inv.client_name || "there"},<br/><br/>Please find your invoice attached.</p>
          <table style="width:100%;border-collapse:collapse;font-size:13px;">
            <thead><tr style="background:#f8fafc;">
              <th style="padding:10px 12px;text-align:left;font-size:11px;text-transform:uppercase;color:#94a3b8;">Description</th>
              <th style="padding:10px 12px;text-align:center;font-size:11px;text-transform:uppercase;color:#94a3b8;">Qty</th>
              <th style="padding:10px 12px;text-align:right;font-size:11px;text-transform:uppercase;color:#94a3b8;">Rate</th>
              <th style="padding:10px 12px;text-align:right;font-size:11px;text-transform:uppercase;color:#94a3b8;">Amount</th>
            </tr></thead>
            <tbody>${items}</tbody>
          </table>
          <div style="margin-top:20px;padding:16px;background:#f0f6ff;border:1px solid #dbeafe;border-radius:10px;display:flex;justify-content:space-between;">
            <span style="font-weight:700;color:#2563eb;">Total Due</span>
            <span style="font-size:20px;font-weight:900;color:#1d4ed8;">${cur}${total}</span>
          </div>
        </div>
        <div style="background:#f8fafc;padding:16px 32px;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 12px 12px;text-align:center;">
          <p style="margin:0;font-size:11px;color:#94a3b8;">Sent via EasyInvoice</p>
        </div>
      </div>`;

      const res = await fetch("/api/send-invoice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to:            clientEmail,
          subject:       `Invoice ${inv.invoice_number} from ${inv.payload?.from?.name || ""}`,
          html,
          pdfBase64:     base64,
          invoiceNumber: inv.invoice_number,
        }),
      });
      const result = await res.json();
      if (!res.ok || result.error) throw new Error(result.error || "Failed to send email");
      setActionDone("email");
      setTimeout(() => setActionDone(null), 2500);
    } catch (err) {
      setDlError(err.message || "Email failed");
    } finally {
      setEmailBusy(false);
    }
  };

  const handleWhatsApp = async () => {
    setWaBusy(true); setDlError(null);
    const phone   = (inv.client_phone || inv.payload?.to?.phone || "").replace(/\D/g, "");
    const total   = Number(inv.total || 0).toFixed(2);
    const dueDate = inv.due_date ? fmtDate(inv.due_date) : null;
    const filePath = `${inv.business_id}/${inv.invoice_number}.pdf`;

    const buildMsg = (pdfUrl) => encodeURIComponent(
      `Hi ${inv.client_name || ""},\n\n` +
      (pdfUrl ? `Please find your invoice here:\n${pdfUrl}\n\n` : "") +
      `*Invoice:* ${inv.invoice_number}\n` +
      `*Amount Due:* ${currencySymbol}${total}\n` +
      (dueDate ? `*Due Date:* ${dueDate}\n` : "") +
      `\nFrom: ${inv.payload?.from?.name || ""}`
    );

    let pdfUrl = null;
    try {
      // First check if PDF already exists in Supabase (was uploaded from PreviewView)
      const { data: existingUrl } = supabase.storage.from("invoices").getPublicUrl(filePath);

      // Try a HEAD request to verify the file actually exists
      const check = await fetch(existingUrl.publicUrl, { method: "HEAD" }).catch(() => null);

      if (check?.ok) {
        // File already exists — reuse it, no need to regenerate
        pdfUrl = existingUrl.publicUrl;
      } else {
        // File doesn't exist — generate and upload
        const invoiceData = buildInvoiceDataForPDF(inv);
        const blob = await generateA4PDF(invoiceData, currencySymbol, "en");
        const { error: uploadError } = await supabase.storage
          .from("invoices")
          .upload(filePath, blob, { contentType: "application/pdf", upsert: true });
        if (!uploadError) {
          const { data: urlData } = supabase.storage.from("invoices").getPublicUrl(filePath);
          pdfUrl = urlData?.publicUrl || null;
        }
      }
    } catch (err) {
      console.warn("PDF upload failed, sending text-only:", err.message);
      setDlError(`WhatsApp opened without PDF — ${err.message}`);
    }

    const waUrl = phone
      ? `https://wa.me/${phone}?text=${buildMsg(pdfUrl)}`
      : `https://wa.me/?text=${buildMsg(pdfUrl)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");

    setActionDone("whatsapp");
    setTimeout(() => setActionDone(null), 2500);
    setWaBusy(false);
  };

  // ── Loading ──
  if (loading) return (
    <div className="flex items-center justify-center h-full gap-3 text-slate-500">
      <Loader2 size={18} className="animate-spin" />
      <span className="text-sm">Loading invoice…</span>
    </div>
  );

  // ── Error ──
  if (error) return (
    <div className="flex flex-col items-center justify-center h-full gap-4">
      <AlertCircle size={32} className="text-red-400" />
      <p className="text-slate-500">{error}</p>
      <button onClick={() => router.push("/invoices")} className="text-blue-500 text-sm hover:underline">
        ← Back to Invoices
      </button>
    </div>
  );

  return (
    <div className="flex flex-col h-full">

      {/* ── Toolbar ── */}
      <div className="flex-shrink-0 bg-white dark:bg-[#161b22] border-b border-slate-200 dark:border-white/[.07] px-5 py-3 flex items-center justify-between print:hidden">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push("/invoices")}
            className="flex items-center justify-center w-7 h-7 rounded-lg bg-slate-100 dark:bg-[#1c2333] border border-slate-200 dark:border-white/[.07] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all"
          >
            <ArrowLeft size={13} />
          </button>
          <div>
            <h2 className="text-[14px] font-extrabold text-slate-900 dark:text-white">{inv.invoice_number}</h2>
            <p className="text-[11px] text-slate-400 dark:text-slate-500">{inv.client_name} · {fmtDate(inv.invoice_date)}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {dlError && (
            <span className="text-[11px] text-red-500 max-w-[200px] truncate">{dlError}</span>
          )}

          {/* WhatsApp */}
          <button
            onClick={handleWhatsApp}
            disabled={!!waBusy}
            className="flex items-center gap-1.5 px-3.5 py-[7px] rounded-xl bg-[#22c55e] hover:bg-[#16a34a] text-white text-[12px] font-bold transition-all disabled:opacity-50"
          >
            {waBusy ? <Loader2 size={12} className="animate-spin" /> : actionDone === "whatsapp" ? <Check size={12} /> : (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
            )}
            {waBusy ? "Sending…" : actionDone === "whatsapp" ? "Sent!" : "WhatsApp"}
          </button>

          {/* Email */}
          <button
            onClick={handleEmail}
            disabled={!!emailBusy}
            className="flex items-center gap-1.5 px-3.5 py-[7px] rounded-xl bg-slate-100 dark:bg-[#1c2333] border border-slate-200 dark:border-white/[.07] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white text-[12px] font-bold transition-all disabled:opacity-50"
          >
            {emailBusy ? <Loader2 size={12} className="animate-spin" /> : actionDone === "email" ? <Check size={12} /> : <Mail size={12} />}
            {emailBusy ? "Sending…" : actionDone === "email" ? "Sent!" : "Email"}
          </button>

          {/* Download */}
          <button
            onClick={handleDownload}
            disabled={dlBusy}
            className="flex items-center gap-1.5 px-3.5 py-[7px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[12px] font-bold transition-all disabled:opacity-50"
          >
            {dlBusy ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />}
            {dlBusy ? "Generating…" : "Download PDF"}
          </button>

          {/* Print */}
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3.5 py-[7px] rounded-xl bg-slate-100 dark:bg-[#1c2333] border border-slate-200 dark:border-white/[.07] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white text-[12px] font-bold transition-all"
          >
            <Printer size={12} /> Print
          </button>
        </div>
      </div>

      {/* ── Print isolation — same approach as A4Preview ── */}
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 0; }
          html, body {
            width: 210mm !important;
            height: auto !important;
            overflow: visible !important;
          }
          body * { visibility: hidden !important; }
          #a4-invoice-print,
          #a4-invoice-print * { visibility: visible !important; }
          #a4-invoice-print {
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            width: 210mm !important;
            height: auto !important;
            min-height: unset !important;
            margin: 0 !important;
            padding: 0 !important;
            box-shadow: none !important;
            border-radius: 0 !important;
            overflow: visible !important;
            z-index: 9999 !important;
            page-break-inside: auto !important;
          }
          #a4-invoice-print * {
            overflow: visible !important;
            page-break-inside: avoid !important;
          }
          table, thead, tbody, tr, td, th {
            page-break-inside: avoid !important;
          }
        }
      `}</style>

      {/* ── Invoice canvas ── */}
      <div className="flex-1 overflow-y-auto bg-slate-100 dark:bg-[#0d1117]">
        <div className="p-6 flex justify-center">
          <InvoiceView inv={inv} />
        </div>
      </div>

    </div>
  );
}
