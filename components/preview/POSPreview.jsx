"use client";

import React from "react";
import { useInvoiceStore } from "@/store/useInvoiceStore";
import { translations } from "@/lib/i18n";
import { formatDateByLang } from "@/lib/utils";

export default function POSPreview() {
  const lang        = useInvoiceStore((s) => s.lang);
  const currency    = useInvoiceStore((s) => s.currency);
  const invoiceData = useInvoiceStore((s) => s.invoiceData);
  const subtotal    = useInvoiceStore((s) => s.subtotal)();
  const tax         = useInvoiceStore((s) => s.tax)();
  const discount    = useInvoiceStore((s) => s.discount)();
  const total       = useInvoiceStore((s) => s.total)();
  const t           = (k) => translations[lang]?.[k] || k;

  const fromCustomFields = (invoiceData.from.customFields || []).filter((f) => f.label?.trim() && f.value?.trim());
  const toCustomFields   = (invoiceData.to.customFields   || []).filter((f) => f.label?.trim() && f.value?.trim());

  return (
    <div
      className="mx-auto bg-white p-4 shadow-lg print:shadow-none print:w-full print:p-0 print:m-0"
      style={{ maxWidth: "80mm", fontFamily: '"Courier New", Courier, monospace' }}
    >
      {/* Header */}
      <div className="text-center mb-4">
        {invoiceData.logo.type === "image" && invoiceData.logo.image && (
          <img src={invoiceData.logo.image} alt="Logo" className="h-12 mx-auto mb-2 grayscale" />
        )}
        {invoiceData.logo.type === "text" && (
          <h2 className="text-xl font-bold uppercase mb-1">{invoiceData.logo.text}</h2>
        )}
        {invoiceData.from.address && <p className="text-xs">{invoiceData.from.address}</p>}
        {invoiceData.from.phone   && <p className="text-xs">{invoiceData.from.phone}</p>}
        {invoiceData.from.email   && <p className="text-xs">{invoiceData.from.email}</p>}
        {/* Business custom fields */}
        {fromCustomFields.map((f, i) => (
          <p key={i} className="text-xs">{f.label}: {f.value}</p>
        ))}
      </div>

      <div className="border-b-2 border-dashed border-black my-2" />

      {/* Invoice meta */}
      <div className="text-xs space-y-1 mb-2">
        <div className="flex justify-between">
          <span>{t("inv")}:</span>
          <span className="font-bold">{invoiceData.invoiceNumber}</span>
        </div>
        <div className="flex justify-between">
          <span>{t("date")}:</span>
          <span>{formatDateByLang(invoiceData.date, lang)}</span>
        </div>
        {invoiceData.showDueDate && invoiceData.dueDate && (
          <div className="flex justify-between">
            <span>{t("dueDate")}:</span>
            <span>{formatDateByLang(invoiceData.dueDate, lang)}</span>
          </div>
        )}
      </div>

      <div className="border-b-2 border-dashed border-black my-2" />

      {/* Customer */}
      {invoiceData.to.name && (
        <div className="text-xs mb-2 space-y-0.5">
          <p className="font-bold uppercase">{t("customer")}: {invoiceData.to.name}</p>
          {invoiceData.to.businessName && <p>{invoiceData.to.businessName}</p>}
          {invoiceData.to.customerId   && <p>ID: {invoiceData.to.customerId}</p>}
          {invoiceData.to.email        && <p>{invoiceData.to.email}</p>}
          {invoiceData.to.phone        && <p>{invoiceData.to.phone}</p>}
          {/* Client custom fields */}
          {toCustomFields.map((f, i) => (
            <p key={i}>{f.label}: {f.value}</p>
          ))}
        </div>
      )}

      <div className="border-b-2 border-dashed border-black my-2" />

      {/* Items */}
      <div className="text-xs space-y-2">
        {invoiceData.items.map((item) => (
          <div key={item.id}>
            <div className="font-bold mb-0.5">{item.description}</div>
            <div className="flex justify-between">
              <span>{item.quantity} x {item.rate}</span>
              <span>{currency}{(item.quantity * item.rate).toFixed(2)}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="border-b-2 border-dashed border-black my-2" />

      {/* Totals */}
      <div className="text-xs space-y-1">
        <div className="flex justify-between">
          <span>{t("subtotal")}:</span>
          <span>{currency}{subtotal.toFixed(2)}</span>
        </div>
        {invoiceData.taxRate > 0 && (
          <div className="flex justify-between">
            <span>{t("tax")} ({invoiceData.taxRate}%):</span>
            <span>{currency}{tax.toFixed(2)}</span>
          </div>
        )}
        {invoiceData.discountRate > 0 && (
          <div className="flex justify-between">
            <span>{t("discount")}:</span>
            <span>-{currency}{discount.toFixed(2)}</span>
          </div>
        )}
        <div className="flex justify-between font-bold text-sm mt-2">
          <span>{t("total")}:</span>
          <span>{currency}{total.toFixed(2)}</span>
        </div>
      </div>

      <div className="border-b-2 border-dashed border-black my-2" />

      {/* Footer */}
      <div className="text-center text-xs mt-4 space-y-1">
        {(invoiceData.notes || invoiceData.terms) && (
          <p className="text-left whitespace-pre-wrap">
            {invoiceData.notes || invoiceData.terms}
          </p>
        )}
        <p className="italic">{t("thankYou")}</p>
      </div>
    </div>
  );
}
