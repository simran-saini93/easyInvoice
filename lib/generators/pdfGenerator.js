"use client";

import { jsPDF }            from "jspdf";
import { formatDateByLang } from "@/lib/utils";
import { buildInvoiceHTML } from "@/lib/invoiceHtmlTemplate";

// ─── A4 PDF — server-side via Puppeteer API route ────────────────────────────
// Sends invoice HTML to /api/generate-pdf which renders with real Chromium.
// Output is pixel-perfect — identical to the on-screen preview.

export async function generateA4PDF(invoiceData, currency = "$", lang = "en") {
  const html = await buildInvoiceHTML(invoiceData, currency);

  const controller = new AbortController();
  const timeout    = setTimeout(() => controller.abort(), 30000);

  let res;
  try {
    res = await fetch("/api/generate-pdf", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ html, invoiceNumber: invoiceData.invoiceNumber }),
      signal:  controller.signal,
    });
  } catch (err) {
    if (err.name === "AbortError") {
      throw new Error("PDF timed out. Is Puppeteer installed? Run: npm install puppeteer");
    }
    throw new Error(`PDF request failed: ${err.message}`);
  } finally {
    clearTimeout(timeout);
  }

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`PDF generation failed (${res.status}): ${body || "Check server logs"}`);
  }

  const blob = await res.blob();
  if (!blob || blob.size === 0) throw new Error("PDF response was empty.");
  return blob;
}

// ─── POS Thermal PDF — client-side jsPDF ─────────────────────────────────────

export async function generatePOSPDF(invoiceData, currency = "$", lang = "en") {
  const doc = new jsPDF({
    orientation: "portrait",
    unit:        "mm",
    format:      [80, 297],
    compress:    true,
  });

  const pageWidth = 80;
  const margin    = 5;
  let   yPos      = margin;
  const SEP       = "- - - - - - - - - - - - - - - -";

  doc.setFont("courier", "bold");
  doc.setFontSize(12);
  doc.text(
    (invoiceData.logo?.text || invoiceData.from?.name || "INVOICE").toUpperCase(),
    pageWidth / 2, yPos, { align: "center" }
  );
  yPos += 5;

  doc.setFont("courier", "normal");
  doc.setFontSize(8);

  const fromLines = [
    invoiceData.from?.address,
    invoiceData.from?.phone,
    invoiceData.from?.email,
  ].filter(Boolean);

  for (const line of fromLines) {
    doc.text(line, pageWidth / 2, yPos, { align: "center", maxWidth: 70 });
    yPos += 4;
  }

  if (invoiceData.from?.customFields?.length) {
    for (const cf of invoiceData.from.customFields) {
      if (!cf.label || !cf.value) continue;
      doc.text(`${cf.label}: ${cf.value}`, pageWidth / 2, yPos, { align: "center", maxWidth: 70 });
      yPos += 4;
    }
  }

  yPos += 2;
  doc.text(SEP, pageWidth / 2, yPos, { align: "center" }); yPos += 5;

  doc.text(`Inv: ${invoiceData.invoiceNumber}`, margin, yPos); yPos += 4;
  doc.text(`Date: ${formatDateByLang(invoiceData.date, lang)}`, margin, yPos); yPos += 4;
  if (invoiceData.showDueDate && invoiceData.dueDate) {
    doc.text(`Due: ${formatDateByLang(invoiceData.dueDate, lang)}`, margin, yPos); yPos += 4;
  }

  yPos += 1;
  doc.text(SEP, pageWidth / 2, yPos, { align: "center" }); yPos += 5;

  doc.text(`Customer: ${invoiceData.to?.name || ""}`, margin, yPos); yPos += 4;
  if (invoiceData.to?.customFields?.length) {
    for (const cf of invoiceData.to.customFields) {
      if (!cf.label || !cf.value) continue;
      doc.text(`${cf.label}: ${cf.value}`, margin, yPos); yPos += 4;
    }
  }

  yPos += 1;
  doc.text(SEP, pageWidth / 2, yPos, { align: "center" }); yPos += 5;

  for (const item of invoiceData.items) {
    doc.setFont("courier", "bold");
    doc.text(item.description, margin, yPos); yPos += 4;
    doc.setFont("courier", "normal");
    doc.text(
      `${item.quantity} x ${currency}${Number(item.rate).toFixed(2)}`,
      margin, yPos
    );
    doc.text(
      `${currency}${(Number(item.quantity) * Number(item.rate)).toFixed(2)}`,
      pageWidth - margin, yPos, { align: "right" }
    );
    yPos += 5;
  }

  yPos += 1;
  doc.text(SEP, pageWidth / 2, yPos, { align: "center" }); yPos += 5;

  const subtotal = invoiceData.items.reduce((s, i) => s + Number(i.quantity) * Number(i.rate), 0);
  const taxAmt   = subtotal * (Number(invoiceData.taxRate      || 0) / 100);
  const discAmt  = subtotal * (Number(invoiceData.discountRate || 0) / 100);
  const total    = subtotal + taxAmt - discAmt;

  doc.text("Subtotal:", margin, yPos);
  doc.text(`${currency}${subtotal.toFixed(2)}`, pageWidth - margin, yPos, { align: "right" }); yPos += 4;
  doc.text(`Tax (${invoiceData.taxRate || 0}%):`, margin, yPos);
  doc.text(`${currency}${taxAmt.toFixed(2)}`, pageWidth - margin, yPos, { align: "right" }); yPos += 4;
  doc.text("Discount:", margin, yPos);
  doc.text(`-${currency}${discAmt.toFixed(2)}`, pageWidth - margin, yPos, { align: "right" }); yPos += 5;

  doc.setFont("courier", "bold");
  doc.setFontSize(10);
  doc.text("TOTAL:", margin, yPos);
  doc.text(`${currency}${total.toFixed(2)}`, pageWidth - margin, yPos, { align: "right" });
  yPos += 6;

  doc.setFontSize(8);
  doc.setFont("courier", "normal");
  doc.text(SEP, pageWidth / 2, yPos, { align: "center" }); yPos += 5;
  doc.setFont("courier", "italic");
  doc.text("Thank you for your business!", pageWidth / 2, yPos, { align: "center" });

  return doc.output("blob");
}

// ─── Download helper ──────────────────────────────────────────────────────────

export function downloadPDF(blob, filename) {
  const url  = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href     = url;
  link.download = `${filename}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
