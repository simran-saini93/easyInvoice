"use client";

import React from "react";
import { Globe, ChevronDown } from "lucide-react";
import { languages } from "@/lib/i18n";
import { useInvoiceStore } from "@/store/useInvoiceStore";

export default function LanguageMenu() {
  const lang = useInvoiceStore((s) => s.lang);
  const show = useInvoiceStore((s) => s.showLangMenu);
  const setLang = useInvoiceStore((s) => s.setLang);
  const setShow = useInvoiceStore((s) => s.setShowLangMenu);

  return (
    <div className="relative">
      <button
        onClick={() => setShow(!show)}
        className="flex items-center gap-1 p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
      >
        <Globe size={18} />
        <span className="text-xs font-bold hidden sm:block">{lang.toUpperCase()}</span>
        <ChevronDown size={14} />
      </button>

      {show && (
        <div className="absolute top-full right-0 mt-2 w-36 bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-slate-100 dark:border-slate-700 overflow-hidden z-50">
          {languages.map((l) => (
            <button
              key={l.code}
              onClick={() => {
                setLang(l.code);
                setShow(false);
              }}
              className={[
                "w-full text-left px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors flex items-center gap-2",
                lang === l.code
                  ? "text-blue-600 font-bold bg-blue-50 dark:bg-blue-900/20"
                  : "text-slate-700 dark:text-slate-300",
              ].join(" ")}
            >
              <span>{l.flag}</span>
              {l.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
