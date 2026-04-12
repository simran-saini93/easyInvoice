"use client";

import React, { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, FileText, Receipt,
  Printer, Download, Mail, Check, Loader2, AlertCircle,
} from "lucide-react";
import { useInvoiceStore }  from "@/store/useInvoiceStore";
import { useAuthStore }     from "@/store/useAuthStore";
import { useClientStore }   from "@/store/useClientStore";
import { translations }     from "@/lib/i18n";
import { generateA4PDF, generatePOSPDF, downloadPDF } from "@/lib/generators/pdfGenerator";
import { supabase }         from "@/lib/supabaseClient";
import A4Preview            from "./preview/A4Preview";
import POSPreview           from "./preview/POSPreview";

// ─── WhatsApp icon ────────────────────────────────────────────────────────────

const WhatsAppIcon = ({ size = 13 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" style={{ flexShrink: 0 }}>
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
);

// ─── Constants ────────────────────────────────────────────────────────────────

const ACTION = {
  DOWNLOAD: "download",
  PRINT:    "print",
  EMAIL:    "email",
  WHATSAPP: "whatsapp",
};

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result.split(",")[1]);
    reader.onerror   = reject;
    reader.readAsDataURL(blob);
  });
}

function buildEmailHTML(invoiceData, currency, total) {
  const items = invoiceData.items
    .map((i) => `<tr>
      <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;">${i.description}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;text-align:center;">${i.quantity}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;text-align:right;">${currency}${Number(i.rate).toFixed(2)}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;text-align:right;font-weight:600;">${currency}${(Number(i.quantity) * Number(i.rate)).toFixed(2)}</td>
    </tr>`).join("");

  return `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:600px;margin:0 auto;color:#1e293b;">
      <div style="background:#2563eb;padding:32px;border-radius:12px 12px 0 0;">
        <h1 style="margin:0;color:#fff;font-size:24px;font-weight:800;">Invoice ${invoiceData.invoiceNumber}</h1>
        <p style="margin:8px 0 0;color:rgba(255,255,255,0.75);font-size:14px;">From ${invoiceData.from?.name || ""}</p>
      </div>
      <div style="background:#fff;padding:32px;border:1px solid #e2e8f0;border-top:none;">
        <p style="margin:0 0 24px;font-size:14px;color:#64748b;">
          Hi ${invoiceData.to?.name || "there"},<br/><br/>
          Please find your invoice attached.
        </p>
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr style="background:#f8fafc;">
              <th style="padding:10px 12px;text-align:left;font-size:11px;text-transform:uppercase;color:#94a3b8;font-weight:700;">Description</th>
              <th style="padding:10px 12px;text-align:center;font-size:11px;text-transform:uppercase;color:#94a3b8;font-weight:700;">Qty</th>
              <th style="padding:10px 12px;text-align:right;font-size:11px;text-transform:uppercase;color:#94a3b8;font-weight:700;">Rate</th>
              <th style="padding:10px 12px;text-align:right;font-size:11px;text-transform:uppercase;color:#94a3b8;font-weight:700;">Amount</th>
            </tr>
          </thead>
          <tbody>${items}</tbody>
        </table>
        <div style="margin-top:20px;padding:16px;background:#f0f6ff;border:1px solid #dbeafe;border-radius:10px;display:flex;justify-content:space-between;align-items:center;">
          <span style="font-size:14px;font-weight:700;color:#2563eb;">Total Due</span>
          <span style="font-size:22px;font-weight:900;color:#1d4ed8;">${currency}${total.toFixed(2)}</span>
        </div>
        ${invoiceData.notes ? `<p style="margin:24px 0 0;font-size:13px;color:#64748b;"><strong>Notes:</strong> ${invoiceData.notes}</p>` : ""}
      </div>
      <div style="background:#f8fafc;padding:16px 32px;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 12px 12px;text-align:center;">
        <p style="margin:0;font-size:11px;color:#94a3b8;">Sent via EasyInvoice</p>
      </div>
    </div>`;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function PreviewView() {
  const lang              = useInvoiceStore((s) => s.lang);
  const t                 = (k) => translations[lang]?.[k] || k;
  const setStep           = useInvoiceStore((s) => s.setStep);
  const printLayout       = useInvoiceStore((s) => s.printLayout);
  const setPrintLayout    = useInvoiceStore((s) => s.setPrintLayout);
  const invoiceData       = useInvoiceStore((s) => s.invoiceData);
  const currency          = useInvoiceStore((s) => s.currency);
  const invoiceError      = useInvoiceStore((s) => s.invoiceError);
  const clearInvoiceError = useInvoiceStore((s) => s.clearInvoiceError);
  const saveInvoice       = useInvoiceStore((s) => s.saveInvoice);
  const commitInvoice     = useInvoiceStore((s) => s.commitInvoice);
  const invoiceCommitted  = useInvoiceStore((s) => s.invoiceCommitted);

  const router             = useRouter();
  const { user, business } = useAuthStore();
  const { clients }        = useClientStore();

  const [busy,      setBusy]      = useState(null);
  const [done,      setDone]      = useState(null);
  const [actionErr, setActionErr] = useState(null);

  const invoiceTotal = invoiceData.items.reduce(
    (s, i) => s + Number(i.quantity) * Number(i.rate), 0
  );

  const resolveClientId = useCallback(() => {
    if (!invoiceData.to?.email) return null;
    return clients.find(
      (c) => c.email?.toLowerCase() === invoiceData.to.email.toLowerCase()
    )?.id || null;
  }, [clients, invoiceData.to?.email]);

  // ── Save + commit in background (fire and forget) ─────────────────────────
  const saveInBackground = useCallback(() => {
    saveInvoice({
      businessId: business?.id,
      clientId:   resolveClientId(),
      userId:     user?.id,
    }).then((invoiceId) => {
      if (invoiceId) commitInvoice({ businessId: business?.id });
    }).catch((err) => console.error("Background save:", err));
  }, [saveInvoice, commitInvoice, business, user, resolveClientId]);

  // ── Generic action runner — just runs the action, no blocking save ────────
  const runAction = useCallback(async (action, perform) => {
    if (busy) return;
    setBusy(action);
    setActionErr(null);

    // Trigger save in background — doesn't block the action
    saveInBackground();

    try {
      await perform();
      setDone(action);
      // Print: redirect after print dialog closes via afterprint event
      // All others: redirect after short success flash
      if (action === ACTION.PRINT) {
        const onAfterPrint = () => {
          window.removeEventListener("afterprint", onAfterPrint);
          setTimeout(() => router.push("/invoices"), 800);
        };
        window.addEventListener("afterprint", onAfterPrint);
      } else {
        setTimeout(() => router.push("/invoices"), 1500);
      }
    } catch (err) {
      console.error(`[${action}]`, err);
      setActionErr(err.message || "Something went wrong");
    } finally {
      setBusy(null);
    }
  }, [busy, saveInBackground, router]);

  // ── Generate PDF (A4 or POS) ──────────────────────────────────────────────
  const generatePDF = useCallback(async () => {
    return printLayout === "a4"
      ? await generateA4PDF(invoiceData, currency, lang)
      : await generatePOSPDF(invoiceData, currency, lang);
  }, [printLayout, invoiceData, currency, lang]);

  // ── Print ─────────────────────────────────────────────────────────────────
  const handlePrint = () =>
    runAction(ACTION.PRINT, async () => {
      window.print();
    });

  // ── Download ──────────────────────────────────────────────────────────────
  const handleDownload = () =>
    runAction(ACTION.DOWNLOAD, async () => {
      const blob = await generatePDF();
      downloadPDF(blob, invoiceData.invoiceNumber);
    });

  // ── Email ─────────────────────────────────────────────────────────────────
  const handleEmail = () =>
    runAction(ACTION.EMAIL, async () => {
      const clientEmail = invoiceData.to?.email;
      if (!clientEmail) throw new Error("Client email is missing. Add it in the invoice form.");

      const blob   = await generateA4PDF(invoiceData, currency, lang);
      const base64 = await blobToBase64(blob);
      const html   = buildEmailHTML(invoiceData, currency, invoiceTotal);

      const res = await fetch("/api/send-invoice", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to:            clientEmail,
          subject:       `Invoice ${invoiceData.invoiceNumber} from ${invoiceData.from?.name || ""}`,
          html,
          pdfBase64:     base64,
          invoiceNumber: invoiceData.invoiceNumber,
          replyTo:       invoiceData.from?.email || "",
        }),
      });

      const result = await res.json();
      if (!res.ok || result.error) throw new Error(result.error || "Failed to send email");
    });

  // ── WhatsApp ──────────────────────────────────────────────────────────────
  const handleWhatsApp = () =>
    runAction(ACTION.WHATSAPP, async () => {
      const phone = invoiceData.to?.phone?.replace(/\D/g, "") || "";

      const buildMsg = (pdfUrl) => encodeURIComponent(
        `Hi ${invoiceData.to?.name || ""},\n\n` +
        (pdfUrl ? `Please find your invoice here:\n${pdfUrl}\n\n` : "") +
        `*Invoice:* ${invoiceData.invoiceNumber}\n` +
        `*Amount Due:* ${currency}${invoiceTotal.toFixed(2)}\n` +
        (invoiceData.showDueDate && invoiceData.dueDate ? `*Due Date:* ${fmtDate(invoiceData.dueDate)}\n` : "") +
        `\nFrom: ${invoiceData.from?.name || ""}`
      );

      // Generate PDF → upload to Supabase → get public link
      let pdfUrl = null;
      let pdfError = null;

      // Step 1: Generate PDF
      let blob = null;
      try {
        blob = await generateA4PDF(invoiceData, currency, lang);
      } catch (err) {
        pdfError = `PDF generation failed: ${err.message}`;
      }

      // Step 2: Upload to Supabase
      if (blob && !pdfError) {
        try {
          const filePath = `${business?.id}/${invoiceData.invoiceNumber}.pdf`;
          const { error: uploadError } = await supabase.storage
            .from("invoices")
            .upload(filePath, blob, { contentType: "application/pdf", upsert: true });

          if (uploadError) {
            pdfError = `Supabase upload failed: ${uploadError.message}`;
          } else {
            const { data: urlData } = supabase.storage
              .from("invoices")
              .getPublicUrl(filePath);
            pdfUrl = urlData?.publicUrl || null;
            if (!pdfUrl) pdfError = "Could not get public URL from Supabase.";
          }
        } catch (err) {
          pdfError = `Upload error: ${err.message}`;
        }
      }

      // Show error in banner but still open WhatsApp
      if (pdfError) {
        setActionErr(`WhatsApp opened without PDF link — ${pdfError}`);
      }

      const waUrl = phone
        ? `https://wa.me/${phone}?text=${buildMsg(pdfUrl)}`
        : `https://wa.me/?text=${buildMsg(pdfUrl)}`;

      window.open(waUrl, "_blank", "noopener,noreferrer");
    });

  // ── Button ────────────────────────────────────────────────────────────────
  const Btn = ({ action, onClick, className, label, icon }) => {
    const isLoading = busy === action;
    const isDone    = done === action;
    return (
      <button
        onClick={onClick}
        disabled={!!busy}
        className={[
          "flex items-center gap-1.5 px-3.5 py-[7px] rounded-xl",
          "text-[12px] font-bold transition-all whitespace-nowrap",
          "disabled:opacity-50 disabled:cursor-not-allowed",
          className,
        ].join(" ")}
      >
        {isLoading ? <Loader2 size={13} className="animate-spin" />
          : isDone  ? <Check   size={13} />
          : icon}
        {isLoading ? "Working…" : isDone ? "Done!" : label}
      </button>
    );
  };

  const statusBadge = invoiceCommitted
    ? { label: "Sent",  cls: "text-blue-400   bg-blue-500/10   border-blue-500/20"   }
    : { label: "Draft", cls: "text-yellow-400 bg-yellow-500/10 border-yellow-500/20" };

  return (
    <div className="flex flex-col h-full animate-in fade-in duration-200">

      {/* ── Header ── */}
      <div className="bg-[#161b22] border-b border-white/[.07] flex-shrink-0 print:hidden">

        {/* Row 1 */}
        <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-white/[.05]">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setStep("form")}
              disabled={!!busy}
              className="flex items-center justify-center w-7 h-7 rounded-lg bg-[#1c2333] border border-white/[.07] text-slate-400 hover:text-slate-200 hover:bg-white/[.06] transition-all disabled:opacity-50"
            >
              <ArrowLeft size={13} />
            </button>
            <h2 className="text-[14px] font-extrabold text-white">Invoice Preview</h2>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20">
              {invoiceData.invoiceNumber}
            </span>
            <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-lg border ${statusBadge.cls}`}>
              <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
              {statusBadge.label}
            </span>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[#1c2333] text-slate-200 border border-white/[.07]">
              {currency}{invoiceTotal.toFixed(2)}
            </span>
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#1c2333] text-slate-400 border border-white/[.07]">
              {fmtDate(invoiceData.date)}
            </span>
            {invoiceData.showDueDate && invoiceData.dueDate && (
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#1c2333] text-slate-400 border border-white/[.07]">
                Due {fmtDate(invoiceData.dueDate)}
              </span>
            )}
          </div>
        </div>

        {/* Row 2 */}
        <div className="flex items-center justify-between gap-3 px-5 py-2.5">
          <div className="flex bg-[#0d1117] rounded-xl p-1 gap-0.5">
            {[
              { key: "a4",  icon: <FileText size={12} />, label: t("standardA4") || "Standard A4" },
              { key: "pos", icon: <Receipt  size={12} />, label: t("posThermal") || "POS Thermal" },
            ].map(({ key, icon, label }) => (
              <button
                key={key}
                onClick={() => setPrintLayout(key)}
                disabled={!!busy}
                className={[
                  "flex items-center gap-1.5 px-3 py-[6px] rounded-lg text-[12px] font-bold transition-all",
                  printLayout === key
                    ? "bg-[#1c2333] text-white shadow-sm"
                    : "text-slate-500 hover:text-slate-300",
                ].join(" ")}
              >
                {icon} {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Btn
              action={ACTION.WHATSAPP}
              onClick={handleWhatsApp}
              icon={<WhatsAppIcon size={13} />}
              label="WhatsApp"
              className="bg-[#22c55e] hover:bg-[#16a34a] text-white"
            />
            <Btn
              action={ACTION.EMAIL}
              onClick={handleEmail}
              icon={<Mail size={13} />}
              label="Email"
              className="bg-[#1c2333] text-slate-200 border border-white/[.07] hover:bg-white/[.05]"
            />
            <Btn
              action={ACTION.DOWNLOAD}
              onClick={handleDownload}
              icon={<Download size={13} />}
              label="PDF"
              className="bg-blue-600 hover:bg-blue-700 text-white"
            />
            <Btn
              action={ACTION.PRINT}
              onClick={handlePrint}
              icon={<Printer size={13} />}
              label="Print"
              className="bg-[#1c2333] text-slate-200 border border-white/[.07] hover:bg-white/[.05]"
            />
          </div>
        </div>
      </div>

      {/* ── Error banner ── */}
      {(invoiceError || actionErr) && (
        <div className="mx-5 mt-4 flex items-center gap-3 px-4 py-3 rounded-xl bg-red-500/[.08] border border-red-500/20 text-red-400 text-sm flex-shrink-0 print:hidden">
          <AlertCircle size={15} className="flex-shrink-0" />
          <span className="flex-1">{actionErr || invoiceError}</span>
          <button
            onClick={() => { clearInvoiceError(); setActionErr(null); }}
            className="opacity-60 hover:opacity-100 text-base leading-none"
          >✕</button>
        </div>
      )}

      {/* ── Invoice area ── */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-6 flex justify-center">
          {printLayout === "a4" ? <A4Preview /> : <POSPreview />}
        </div>
      </div>

    </div>
  );
}
