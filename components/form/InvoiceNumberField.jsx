"use client";

import React, { useEffect } from "react";
import { Hash, Lock, Unlock } from "lucide-react";
import { useInvoiceStore } from "@/store/useInvoiceStore";

export default function InvoiceNumberField() {
  const invoiceData = useInvoiceStore((s) => s.invoiceData);
  const updateInvoiceField = useInvoiceStore((s) => s.updateInvoiceField);
  const toggleCustomInvoiceNumber = useInvoiceStore((s) => s.toggleCustomInvoiceNumber);
  const generateNextInvoiceNumber = useInvoiceStore((s) => s.generateNextInvoiceNumber);

  const isCustom = invoiceData.customInvoiceNumber;

  // Auto-generate invoice number on component mount if not custom
  useEffect(() => {
    if (!isCustom && !invoiceData.invoiceNumber) {
      generateNextInvoiceNumber();
    }
  }, []);

  const handleToggleCustom = () => {
    const newCustomState = !isCustom;
    toggleCustomInvoiceNumber(newCustomState);
    
    // If switching from custom to auto, generate next number
    if (!newCustomState) {
      generateNextInvoiceNumber();
    }
  };

  return (
    <div className="space-y-2">
      {/* Label with Custom Toggle */}
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
          Invoice Number
        </label>
        
        <button
          type="button"
          onClick={handleToggleCustom}
          className={[
            "flex items-center gap-2 px-3 py-1 rounded-lg text-xs font-semibold transition-all",
            isCustom
              ? "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800"
              : "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800"
          ].join(" ")}
        >
          {isCustom ? (
            <>
              <Unlock size={14} /> Custom
            </>
          ) : (
            <>
              <Lock size={14} /> Auto
            </>
          )}
        </button>
      </div>

      {/* Input Field */}
      <div className="relative">
        <Hash className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
        <input
          type="text"
          value={invoiceData.invoiceNumber}
          onChange={(e) => updateInvoiceField("invoiceNumber", e.target.value)}
          disabled={!isCustom}
          className={[
            "w-full pl-11 pr-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 text-slate-900 dark:text-white transition-colors",
            isCustom
              ? "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 focus:ring-amber-500"
              : "bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-700 cursor-not-allowed opacity-75"
          ].join(" ")}
          placeholder="INV-001"
        />
      </div>

      {/* Helper Text */}
      <p className="text-xs text-slate-500 dark:text-slate-400">
        {isCustom ? (
          <>
            <span className="text-amber-600 dark:text-amber-400 font-semibold">Custom mode:</span> You can enter any invoice number
          </>
        ) : (
          <>
            <span className="text-blue-600 dark:text-blue-400 font-semibold">Auto mode:</span> Numbers increment automatically. Configure in Settings.
          </>
        )}
      </p>
    </div>
  );
}