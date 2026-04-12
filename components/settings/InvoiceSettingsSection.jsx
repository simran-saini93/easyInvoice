"use client";

import React, { useState } from "react";
import { Hash, RefreshCw } from "lucide-react";
import { useInvoiceStore } from "@/store/useInvoiceStore";
import { generateInvoiceNumber } from "@/lib/invoiceNumberGenerator";

export default function InvoiceSettingsSection() {
  const invoicePrefix = useInvoiceStore((s) => s.invoicePrefix);
  const invoiceCounter = useInvoiceStore((s) => s.invoiceCounter);
  const setInvoicePrefix = useInvoiceStore((s) => s.setInvoicePrefix);
  const setInvoiceCounter = useInvoiceStore((s) => s.setInvoiceCounter);

  const [tempPrefix, setTempPrefix] = useState(invoicePrefix);
  const [tempCounter, setTempCounter] = useState(invoiceCounter);

  const handleSave = () => {
    setInvoicePrefix(tempPrefix.toUpperCase());
    setInvoiceCounter(parseInt(tempCounter) || 0);
  };

  const previewNumber = generateInvoiceNumber(tempPrefix.toUpperCase(), parseInt(tempCounter) || 0);

  return (
    <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 transition-colors">
      <div className="flex items-center gap-2 mb-4 pb-2 border-b border-slate-200 dark:border-slate-700">
        <Hash size={18} className="text-blue-600 dark:text-blue-400" />
        <h3 className="font-bold text-sm uppercase tracking-wide text-blue-600 dark:text-blue-400">
          Invoice Numbering
        </h3>
      </div>

      <div className="space-y-4">
        {/* Invoice Prefix */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
            Invoice Prefix
          </label>
          <input
            type="text"
            value={tempPrefix}
            onChange={(e) => setTempPrefix(e.target.value.toUpperCase())}
            placeholder="INV"
            maxLength={10}
            className="w-full p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white uppercase"
          />
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Custom prefix for your invoices (e.g., INV, LEO, ACME)
          </p>
        </div>

        {/* Starting Number */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
            Next Invoice Number
          </label>
          <input
            type="number"
            value={tempCounter}
            onChange={(e) => setTempCounter(e.target.value)}
            min="0"
            className="w-full p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
          />
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            The counter will auto-increment from this number
          </p>
        </div>

        {/* Preview */}
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
          <div className="text-sm text-slate-600 dark:text-slate-400 mb-1">Next invoice will be:</div>
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 font-mono">
            {previewNumber}
          </div>
        </div>

        {/* Save Button */}
        <button
          onClick={handleSave}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
        >
          <RefreshCw size={18} />
          Update Settings
        </button>

        {/* Info Box */}
        <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-4">
          <h4 className="font-semibold text-sm text-slate-700 dark:text-slate-300 mb-2">
            How it works:
          </h4>
          <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-1">
            <li>• Invoice numbers auto-increment: {previewNumber} → {generateInvoiceNumber(tempPrefix.toUpperCase(), parseInt(tempCounter) + 1)}</li>
            <li>• Format is always: PREFIX-### (3 digits with leading zeros)</li>
            <li>• You can override individual invoice numbers using the &quot;Custom&quot; checkbox</li>
            <li>• Changing the prefix won&apos;t reset your counter</li>
          </ul>
        </div>
      </div>
    </div>
  );
}