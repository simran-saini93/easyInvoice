"use client";

import { Bell, Search, Plus, Moon, Sun, ChevronDown, Menu } from "lucide-react";
import { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/useAuthStore";
import { useDashboardStore } from "@/store/useDashboardStore";

const PAGE_TITLES = {
  "/dashboard":  "Dashboard",
  "/invoices":   "Invoices",
  "/clients":    "Clients",
  "/businesses": "Businesses",
  "/reports":    "Reports",
  "/settings":   "Settings",
  "/account":    "Account Settings",
};

function getDate() {
  return new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month:   "short",
    day:     "numeric",
    year:    "numeric",
  });
}

export default function TopNav() {
  const user    = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);
  const handleHamburger     = useDashboardStore((s) => s.handleHamburger);
  const pathname            = usePathname();
  const router              = useRouter();

  const [dark, setDark]             = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [today, setToday]           = useState("");

  useEffect(() => {
    const saved  = localStorage.getItem("theme");
    const isDark = saved === "dark" || (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches);
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
    setToday(getDate());
  }, []);

  const toggleDark = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
  };

  // Derive page title from pathname (handles nested routes)
  const pageTitle = Object.entries(PAGE_TITLES).find(([key]) =>
    pathname === key || pathname.startsWith(key + "/")
  )?.[1] ?? "Dashboard";

  const initials    = user?.email?.charAt(0).toUpperCase() ?? "U";
  const displayName = user?.user_metadata?.full_name || user?.email?.split("@")[0] || "User";

  return (
    <header className="bg-white dark:bg-[#161b22] border-b border-slate-200 dark:border-white/[0.07] sticky top-0 z-20 flex items-center gap-3 px-5 py-3">

      {/* Hamburger */}
      <button
        onClick={handleHamburger}
        className="p-2 rounded-[10px] text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[.06] transition-colors flex-shrink-0"
        aria-label="Toggle sidebar"
      >
        <Menu size={20} />
      </button>

      {/* Page title */}
      <div className="min-w-[100px]">
        <h1 className="text-slate-900 dark:text-white font-bold text-[15px] leading-tight">
          {pageTitle}
        </h1>
        <p className="text-slate-400 dark:text-slate-500 text-[11px] leading-tight">{today}</p>
      </div>

      {/* Search */}
      <div className="flex-1 max-w-[360px] ml-2">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Search invoices, clients..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-[#0d1117] border border-slate-200 dark:border-white/[.10] rounded-xl text-sm text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
          />
        </div>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-1 ml-auto">

        {/* New Invoice — navigates to /invoices */}
        <button
          onClick={() => router.push("/invoices")}
          className="hidden sm:flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-colors shadow-sm shadow-blue-200 dark:shadow-blue-900/30"
        >
          <Plus size={13} strokeWidth={2.5} />
          New Invoice
        </button>

        {/* Notifications */}
        <button className="relative p-2.5 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[.06] transition-colors">
          <Bell size={18} />
          <span className="absolute top-[7px] right-[7px] w-[7px] h-[7px] bg-red-500 rounded-full border-[1.5px] border-white dark:border-[#161b22]" />
        </button>

        {/* Dark mode */}
        <button
          onClick={toggleDark}
          className="p-2.5 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[.06] transition-colors"
          aria-label="Toggle dark mode"
        >
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {/* Avatar dropdown */}
        <div className="relative">
          <button
            onClick={() => setAvatarOpen((o) => !o)}
            className="flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[.06] transition-colors"
          >
            <div className="w-8 h-8 rounded-[10px] bg-blue-600 flex items-center justify-center text-white font-extrabold text-[13px] flex-shrink-0">
              {initials}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-slate-900 dark:text-white text-xs font-bold leading-tight capitalize">
                {displayName}
              </p>
              <p className="text-slate-400 dark:text-slate-500 text-[11px] leading-tight">Admin</p>
            </div>
            <ChevronDown size={13} className="hidden sm:block" strokeWidth={2.5} />
          </button>

          {avatarOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setAvatarOpen(false)} />
              <div className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-[#1c2333] border border-slate-200 dark:border-white/[.07] rounded-xl shadow-xl z-40 overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100 dark:border-white/[.06]">
                  <p className="text-slate-900 dark:text-white text-xs font-bold capitalize">{displayName}</p>
                  <p className="text-slate-400 text-[11px] truncate">{user?.email}</p>
                </div>
                <div className="py-1">
                  <button
                    onClick={() => { setAvatarOpen(false); router.push("/account"); }}
                    className="w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[.04] transition-colors"
                  >
                    Account Settings
                  </button>
                  <button
                    onClick={() => { setAvatarOpen(false); router.push("/businesses"); }}
                    className="w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[.04] transition-colors"
                  >
                    Switch Business
                  </button>
                  <div className="border-t border-slate-100 dark:border-white/[.06] my-1" />
                  <button
                    onClick={async () => {
                      setAvatarOpen(false);
                      await signOut();
                      window.location.replace("/login");
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-500/[.08] transition-colors font-medium"
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
