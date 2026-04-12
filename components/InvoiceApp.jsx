"use client";

import React from "react";
import { useInvoiceStore } from "@/store/useInvoiceStore";
import FormView     from "./FormView";
import PreviewView  from "./PreviewView";
import SettingsView from "./SettingsView";
import { useInvoiceBusinessSync } from "@/hooks/useInvoiceBusinessSync";

export default function InvoiceApp() {
  useInvoiceBusinessSync();

  const isDarkMode = useInvoiceStore((s) => s.isDarkMode);
  const step       = useInvoiceStore((s) => s.step);

  const isPreview = step === "preview";

  return (
    <div className={isDarkMode ? "dark" : ""}>
      <div
        className={[
          "bg-slate-50 dark:bg-[#0d1117] font-sans text-slate-800 dark:text-slate-100 transition-colors duration-300",
          isPreview ? "h-full flex flex-col" : "min-h-screen",
        ].join(" ")}
      >
        {isPreview ? (
          <PreviewView />
        ) : step === "settings" ? (
          <main className="p-4 md:p-8">
            <SettingsView />
          </main>
        ) : (
          <main className="p-4 md:p-8">
            <FormView />
          </main>
        )}

        <style>{`
          @media print {
            @page { margin: 0; size: auto; }
            body { -webkit-print-color-adjust: exact; background: white; }
          }
        `}</style>
      </div>
    </div>
  );
}
