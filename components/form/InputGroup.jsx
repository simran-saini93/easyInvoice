"use client";

import React from "react";
import { useInvoiceStore } from "@/store/useInvoiceStore";

export default function InputGroup({ label, value, onChange, type = "text", placeholder, errorKey }) {
  const errors = useInvoiceStore((s) => s.errors);
  const err = errorKey ? errors[errorKey] : null;

  return (
    <div className="mb-3">
      <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1 transition-colors">
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={[
          "w-full p-2.5 bg-slate-50 dark:bg-slate-900 border rounded-lg focus:outline-none focus:ring-1 transition-all text-slate-700 dark:text-slate-100 text-sm placeholder:text-slate-400 dark:placeholder:text-slate-600",
          err
            ? "border-red-400 focus:border-red-500 focus:ring-red-500"
            : "border-slate-200 dark:border-slate-700 focus:border-blue-500 focus:ring-blue-500",
        ].join(" ")}
      />
      {err ? <p className="mt-1 text-xs text-red-500">{err}</p> : null}
    </div>
  );
}
