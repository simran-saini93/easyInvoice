"use client";

import Sidebar from "@/components/Sidebar";
import TopNav  from "@/components/nav/TopNav";
import { useDashboardStore } from "@/store/useDashboardStore";

export default function DashboardLayout({ children }) {
  const collapsed = useDashboardStore((s) => s.sidebarCollapsed);

  return (
    <div className="flex h-screen overflow-hidden bg-slate-100 dark:bg-[#0d1117]">

      <Sidebar />

      <div
        className="flex flex-col flex-1 min-h-screen overflow-hidden transition-[margin-left] duration-[250ms] ease-[cubic-bezier(.4,0,.2,1)]"
        style={{ marginLeft: collapsed ? "68px" : "240px" }}
      >
        <TopNav />

        <main className="flex-1 overflow-y-auto">
          {children}
        </main>

        <footer className="bg-white dark:bg-[#161b22] border-t border-slate-200 dark:border-white/[0.07] px-6 py-3 flex items-center justify-between text-xs text-slate-400 dark:text-slate-600 flex-shrink-0">
          <span>© {new Date().getFullYear()} EasyInvoice. All rights reserved.</span>
          <span>v1.0.0</span>
        </footer>
      </div>
    </div>
  );
}
