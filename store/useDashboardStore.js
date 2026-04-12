"use client";

import { create } from "zustand";

export const useDashboardStore = create((set, get) => ({
  sidebarCollapsed: false,
  sidebarMobileOpen: false,

  toggleSidebar: () =>
    set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),

  openMobileSidebar:  () => set({ sidebarMobileOpen: true }),
  closeMobileSidebar: () => set({ sidebarMobileOpen: false }),

  handleHamburger: () => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      get().openMobileSidebar();
    } else {
      get().toggleSidebar();
    }
  },
}));