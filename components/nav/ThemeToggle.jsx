"use client";

import React, { useEffect } from "react";
import { Moon, Sun } from "lucide-react";
import { useInvoiceStore } from "@/store/useInvoiceStore";

export default function ThemeToggle() {
  const isDarkMode = useInvoiceStore((s) => s.isDarkMode);
  const toggleTheme = useInvoiceStore((s) => s.toggleTheme);

  // Sync dark class to <html> on every change and on mount
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [isDarkMode]);

  return (
    <button
      onClick={toggleTheme}
      className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
      aria-label="Toggle theme"
    >
      {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}