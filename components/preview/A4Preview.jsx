"use client";

import React from "react";
import { useInvoiceStore } from "@/store/useInvoiceStore";
import { translations } from "@/lib/i18n";
import { formatDateByLang } from "@/lib/utils";

// ─── Custom fields chips ──────────────────────────────────────────────────────

function CustomFieldChips({ fields }) {
  if (!Array.isArray(fields) || !fields.length) return null;
  const valid = fields.filter((f) => f.label?.trim() && f.value?.trim());
  if (!valid.length) return null;

  return (
    <div className="flex flex-wrap gap-1.5 mt-2">
      {valid.map((f, i) => (
        <span
          key={i}
          className="inline-flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-md px-2 py-0.5 text-[11px]"
        >
          <span className="text-slate-400 font-semibold">{f.label}:</span>
          {f.type === "url" ? (
            <a
              href={f.value.startsWith("http") ? f.value : `https://${f.value}`}
              className="text-blue-500 font-semibold hover:underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              {f.value}
            </a>
          ) : (
            <span className="text-slate-700 font-semibold">{f.value}</span>
          )}
        </span>
      ))}
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function A4Preview() {
  const lang        = useInvoiceStore((s) => s.lang);
  const currency    = useInvoiceStore((s) => s.currency);
  const invoiceData = useInvoiceStore((s) => s.invoiceData);
  const subtotal    = useInvoiceStore((s) => s.subtotal)();
  const tax         = useInvoiceStore((s) => s.tax)();
  const discount    = useInvoiceStore((s) => s.discount)();
  const total       = useInvoiceStore((s) => s.total)();
  const t           = (k) => translations[lang]?.[k] || k;

  return (
    <>
      {/* ── Print isolation ── */}
      <style>{`

        ol { list-style: decimal; padding-left: 20px; margin: 4px 0; }
        ul { list-style: disc; padding-left: 20px; margin: 4px 0; }
        li { margin: 2px 0; }
        strong, b { font-weight: 700; }
        em, i { font-style: italic; }
        p { margin: 2px 0; }
        u { text-decoration: underline; }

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
            top: 0 !important; left: 0 !important;
            width: 210mm !important;
            height: auto !important;
            min-height: unset !important;
            margin: 0 !important; padding: 0 !important;
            box-shadow: none !important;
            border-radius: 0 !important;
            overflow: visible !important;
            z-index: 9999 !important;
            page-break-inside: auto !important;
          }
          #a4-invoice-print * { overflow: visible !important; page-break-inside: avoid !important; }
          table, thead, tbody, tr, td, th { page-break-inside: avoid !important; }
          #a4-footer {
            position: fixed !important;
            bottom: 0 !important;
            left: 0 !important;
            width: 210mm !important;
            visibility: visible !important;
            z-index: 99999 !important;
            margin-top: 0 !important;
          }
        }
      `}</style>

      <div
        id="a4-invoice-print"
        className="bg-white shadow-2xl print:shadow-none print:rounded-none"
        style={{ width: "210mm", minHeight: "297mm", borderRadius: "4px", display: "flex", flexDirection: "column" }}
      >

        {/* ── Header ── */}
        <div style={{ padding: "40px 48px 32px", borderBottom: "1px solid #f1f5f9", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>

          {/* Left: Logo + From */}
          <div>
            <div style={{ marginBottom: "16px" }}>
              {invoiceData.logo.type === "image" && invoiceData.logo.image && (
                <img src={invoiceData.logo.image} alt="Company Logo" style={{ height: "48px", objectFit: "contain" }} />
              )}
              {invoiceData.logo.type === "text" && invoiceData.logo.text && (
                <div style={{ fontSize: "24px", fontWeight: 800, color: "#0f172a", letterSpacing: "-0.5px" }}>
                  {invoiceData.logo.text}
                </div>
              )}
            </div>
            <div style={{ fontSize: "12.5px", color: "#64748b", lineHeight: 1.7 }}>
              <div style={{ fontWeight: 600, color: "#334155", marginBottom: "2px" }}>{invoiceData.from.name}</div>
              <div>
                {[invoiceData.from.email, invoiceData.from.phone, invoiceData.from.address]
                  .filter(Boolean)
                  .map((v, i, arr) => (
                    <span key={i}>{v}{i < arr.length - 1 && <span style={{ margin: "0 8px", color: "#94a3b8", fontSize: "16px", lineHeight: 1 }}>·</span>}</span>
                  ))}
              </div>
            </div>
            <CustomFieldChips fields={invoiceData.from.customFields} />
          </div>

          {/* Right: Invoice meta */}
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: "42px", fontWeight: 200, color: "#e2e8f0", letterSpacing: "6px", textTransform: "uppercase", marginBottom: "14px" }}>
              {t("invoice")}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "20px", alignItems: "baseline" }}>
                <span style={{ fontSize: "10px", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".1em", color: "#94a3b8" }}>{t("invoiceNumber")}</span>
                <span style={{ fontSize: "13px", fontWeight: 700, color: "#2563eb", fontFamily: "monospace" }}>{invoiceData.invoiceNumber}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "20px", alignItems: "baseline" }}>
                <span style={{ fontSize: "10px", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".1em", color: "#94a3b8" }}>{t("date")}</span>
                <span style={{ fontSize: "13px", fontWeight: 500, color: "#334155" }}>{formatDateByLang(invoiceData.date, lang)}</span>
              </div>
              {invoiceData.showDueDate && invoiceData.dueDate && (
                <div style={{ display: "flex", justifyContent: "flex-end", gap: "20px", alignItems: "baseline" }}>
                  <span style={{ fontSize: "10px", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".1em", color: "#94a3b8" }}>{t("dueDate")}</span>
                  <span style={{ fontSize: "13px", fontWeight: 500, color: "#334155" }}>{formatDateByLang(invoiceData.dueDate, lang)}</span>
                </div>
              )}
            </div>
          </div>

        </div>

        {/* ── Bill To ── */}
        <div style={{ padding: "24px 48px", borderBottom: "1px solid #f1f5f9", background: "#fafbfd" }}>
          <div style={{ fontSize: "9.5px", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".14em", color: "#94a3b8", marginBottom: "8px" }}>
            {t("billTo")}
          </div>
          <div style={{ fontSize: "18px", fontWeight: 700, color: "#0f172a", marginBottom: "3px" }}>
            {invoiceData.to.name || "Client Name"}
          </div>
          <div style={{ fontSize: "12.5px", color: "#64748b", lineHeight: 1.7 }}>
            {invoiceData.to.businessName && (
              <div style={{ fontWeight: 500, color: "#334155" }}>{invoiceData.to.businessName}</div>
            )}
            {invoiceData.to.customerId && (
              <div>
                <span style={{ display: "inline-block", background: "#f1f5f9", color: "#64748b", fontSize: "11px", fontWeight: 700, padding: "2px 8px", borderRadius: "6px" }}>
                  ID: {invoiceData.to.customerId}
                </span>
              </div>
            )}
            <div>
              {[invoiceData.to.email, invoiceData.to.phone, invoiceData.to.address]
                .filter(Boolean)
                .map((v, i, arr) => (
                  <span key={i}>{v}{i < arr.length - 1 && <span style={{ margin: "0 8px", color: "#94a3b8", fontSize: "16px", lineHeight: 1 }}>·</span>}</span>
                ))}
            </div>
          </div>
          <CustomFieldChips fields={invoiceData.to.customFields} />
        </div>

        {/* ── Items Table ── */}
        <div style={{ padding: "0 48px" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "2px solid #e2e8f0" }}>
                <th style={{ padding: "12px 8px", fontSize: "10px", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".1em", color: "#64748b", textAlign: "left", width: "46%" }}>{t("description")}</th>
                <th style={{ padding: "12px 8px", fontSize: "10px", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".1em", color: "#64748b", textAlign: "center", width: "10%" }}>{t("qty")}</th>
                <th style={{ padding: "12px 8px", fontSize: "10px", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".1em", color: "#64748b", textAlign: "right", width: "20%" }}>{t("rate")}</th>
                <th style={{ padding: "12px 8px", fontSize: "10px", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".1em", color: "#64748b", textAlign: "right", width: "24%" }}>{t("amount")}</th>
              </tr>
            </thead>
            <tbody>
              {invoiceData.items.map((item) => (
                <tr key={item.id} style={{ borderBottom: "1px solid #f8fafc" }}>
                  <td style={{ padding: "13px 8px", fontSize: "13px", fontWeight: 600, color: "#1e293b" }}>{item.description}</td>
                  <td style={{ padding: "13px 8px", fontSize: "12.5px", color: "#475569", textAlign: "center" }}>{item.quantity}</td>
                  <td style={{ padding: "13px 8px", fontSize: "12.5px", color: "#475569", textAlign: "right" }}>{currency}{Number(item.rate).toFixed(2)}</td>
                  <td style={{ padding: "13px 8px", fontSize: "12.5px", fontWeight: 500, color: "#1e293b", textAlign: "right" }}>
                    {currency}{(Number(item.quantity) * Number(item.rate)).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* ── Bottom: Notes left + Totals right ── */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", borderTop: "1px solid #f1f5f9", borderBottom: "1px solid #f1f5f9" }}>

          {/* Notes & Terms column */}
          <div style={{ padding: "28px 40px", borderRight: "1px solid #f1f5f9", display: "flex", flexDirection: "column", gap: "16px" }}>
            {invoiceData.notes && (
              <div>
                <div style={{ fontSize: "9.5px", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".14em", color: "#94a3b8", marginBottom: "7px" }}>
                  {t("notes")}
                </div>
                <div style={{ fontSize: "12.5px", color: "#64748b", lineHeight: 1.7, margin: 0 }} dangerouslySetInnerHTML={{ __html: invoiceData.notes }} />
              </div>
            )}
            {invoiceData.notes && invoiceData.terms && (
              <div style={{ height: "1px", background: "#f1f5f9" }} />
            )}
            {invoiceData.terms && (
              <div>
                <div style={{ fontSize: "9.5px", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".14em", color: "#94a3b8", marginBottom: "7px" }}>
                  {t("terms")}
                </div>
                <div style={{ fontSize: "12.5px", color: "#64748b", lineHeight: 1.7, margin: 0 }} dangerouslySetInnerHTML={{ __html: invoiceData.terms }} />
              </div>
            )}
          </div>

          {/* Totals column */}
          <div style={{ padding: "28px 40px", background: "#fafbfd", display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", fontSize: "13px", color: "#64748b", borderBottom: "1px dashed #e8edf5" }}>
              <span>{t("subtotal")}</span>
              <span style={{ fontSize: "12.5px", color: "#334155" }}>{currency}{subtotal.toFixed(2)}</span>
            </div>
            {invoiceData.taxRate > 0 && (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", fontSize: "13px", color: "#64748b", borderBottom: "1px dashed #e8edf5" }}>
                <span>{t("tax")} ({invoiceData.taxRate}%)</span>
                <span style={{ fontSize: "12.5px", color: "#334155" }}>{currency}{tax.toFixed(2)}</span>
              </div>
            )}
            {invoiceData.discountRate > 0 && (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", fontSize: "13px", color: "#64748b", borderBottom: "1px dashed #e8edf5" }}>
                <span>{t("discount")} ({invoiceData.discountRate}%)</span>
                <span style={{ fontSize: "12.5px", color: "#ef4444" }}>-{currency}{discount.toFixed(2)}</span>
              </div>
            )}
            <div style={{ marginTop: "14px", padding: "13px 16px", background: "#155dfc", borderRadius: "8px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "10px", fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: "rgba(255,255,255,.55)" }}>Total Due</span>
              <span style={{ fontSize: "20px", fontWeight: 500, color: "#fff", letterSpacing: "-0.5px" }}>{currency}{total.toFixed(2)}</span>
            </div>
          </div>

        </div>

        {/* ── Spacer so content never hides behind fixed footer in print ── */}
        <div className="print:block hidden" style={{ height: "44px" }} />

        {/* ── Footer ── */}
        {/* Screen: marginTop:auto pushes to bottom of flex column */}
        {/* Print:  position:fixed bottom:0 pins to bottom of page */}
        <div
          id="a4-footer"
          style={{ marginTop: "auto", padding: "13px 48px", background: "#f8fafc", borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center" }}
        >
          <p style={{ fontSize: "11.5px", color: "#94a3b8", margin: 0 }}>
            {invoiceData.footer || "Thank you for your business!"}
          </p>
          <span style={{ fontSize: "9.5px", color: "#cbd5e1", letterSpacing: ".08em" }}>
            {invoiceData.invoiceNumber}
          </span>
        </div>

      </div>
    </>
  );
}
