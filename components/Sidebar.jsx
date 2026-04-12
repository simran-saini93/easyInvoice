"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  Users,
  Building2,
  BarChart2,
  Settings,
  Briefcase,
} from "lucide-react";
import { useDashboardStore } from "@/store/useDashboardStore";

const NAV_SECTIONS = [
  {
    label: "Main",
    items: [
      { id: "dashboard",  href: "/dashboard",  label: "Dashboard",  icon: LayoutDashboard },
      { id: "invoices",   href: "/invoices",   label: "Invoices",   icon: FileText },
      { id: "clients",    href: "/clients",    label: "Clients",    icon: Users },
      { id: "businesses", href: "/businesses", label: "Businesses", icon: Building2 },
      { id: "services", href: "/services", label: "Services", icon: Briefcase },
    ],
  },
  {
    label: "Analytics",
    items: [
      { id: "reports", href: "/reports", label: "Reports", icon: BarChart2 },
    ],
  },
  {
    label: "Account",
    items: [
      { id: "settings", href: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

export default function Sidebar() {
  const pathname    = usePathname();
  const router      = useRouter();
  const collapsed   = useDashboardStore((s) => s.sidebarCollapsed);
  const mobileOpen  = useDashboardStore((s) => s.sidebarMobileOpen);
  const closeMobile = useDashboardStore((s) => s.closeMobileSidebar);

  const handleNav = (href) => {
    router.push(href);
    closeMobile();
  };

  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 md:hidden"
          onClick={closeMobile}
        />
      )}

      <aside
        className={[
          "fixed top-0 left-0 h-full z-50 flex flex-col",
          "bg-white dark:bg-[#161b22]",
          "border-r border-slate-200 dark:border-white/[0.07]",
          "overflow-hidden",
          "transition-[width,transform] duration-[250ms] ease-[cubic-bezier(.4,0,.2,1)]",
          collapsed ? "w-[68px]" : "w-[240px]",
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
        ].join(" ")}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-[18px] border-b border-slate-200 dark:border-white/[0.07] flex-shrink-0">
          <div className="w-8 h-8 bg-blue-600 rounded-[10px] flex items-center justify-center flex-shrink-0">
            <svg width="18" height="18" fill="none" viewBox="0 0 24 24">
              <rect x="3"  y="3"  width="8" height="8" rx="1.5" fill="white" />
              <rect x="13" y="3"  width="8" height="8" rx="1.5" fill="white" opacity=".55" />
              <rect x="3"  y="13" width="8" height="8" rx="1.5" fill="white" opacity=".55" />
              <rect x="13" y="13" width="8" height="8" rx="1.5" fill="white" opacity=".25" />
            </svg>
          </div>
          <span
            className={[
              "font-extrabold text-[17px] text-slate-900 dark:text-white whitespace-nowrap overflow-hidden",
              "transition-[opacity,max-width] duration-[200ms]",
              collapsed ? "opacity-0 max-w-0" : "opacity-100 max-w-[160px]",
            ].join(" ")}
          >
            EasyInvoice
          </span>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto overflow-x-hidden py-3 px-2 flex flex-col gap-0.5">
          {NAV_SECTIONS.map((section) => (
            <div key={section.label}>
              {/* Section label */}
              <p
                className={[
                  "text-[10px] font-bold uppercase tracking-[.08em] text-slate-400 dark:text-slate-500 px-3",
                  "transition-[opacity,height,padding,margin] duration-[200ms] overflow-hidden",
                  collapsed
                    ? "opacity-0 h-0 py-0 my-0"
                    : "opacity-100 h-auto pt-3 pb-1 mt-1",
                ].join(" ")}
              >
                {section.label}
              </p>

              {section.items.map((item) => {
                const Icon     = item.icon;
                // Active if pathname starts with item href (handles nested routes)
                const isActive = pathname === item.href || pathname.startsWith(item.href + "/");

                return (
                  <button
                    key={item.id}
                    onClick={() => handleNav(item.href)}
                    className={[
                      "relative w-full flex items-center gap-3 px-3 py-[10px] rounded-xl text-sm transition-all duration-150 group text-left",
                      isActive
                        ? "bg-blue-50 dark:bg-blue-500/[.12] text-blue-600 dark:text-blue-400 font-semibold"
                        : "font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/[.04] hover:text-slate-900 dark:hover:text-slate-200",
                    ].join(" ")}
                  >
                    <Icon size={18} className="flex-shrink-0" />

                    <span
                      className={[
                        "whitespace-nowrap overflow-hidden transition-[opacity,max-width] duration-[200ms]",
                        collapsed ? "opacity-0 max-w-0" : "opacity-100 max-w-[160px]",
                      ].join(" ")}
                    >
                      {item.label}
                    </span>

                    {/* Tooltip when collapsed */}
                    {collapsed && (
                      <span className="pointer-events-none absolute left-full ml-3 top-1/2 -translate-y-1/2 bg-slate-900 text-white text-xs px-2.5 py-1.5 rounded-lg whitespace-nowrap shadow-xl opacity-0 group-hover:opacity-100 transition-opacity duration-150 z-50">
                        {item.label}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
