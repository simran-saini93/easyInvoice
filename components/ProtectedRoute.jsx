"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuthStore } from "@/store/useAuthStore";

export default function ProtectedRoute({ children }) {
  const router         = useRouter();
  const pathname       = usePathname();

  const user           = useAuthStore((s) => s.user);
  const business       = useAuthStore((s) => s.business);
  const loading        = useAuthStore((s) => s.loading);
  const businessLoaded = useAuthStore((s) => s.businessLoaded);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (!businessLoaded) return;
    if (!business && pathname !== "/onboarding") {
      router.replace("/onboarding");
      return;
    }
  }, [user, business, loading, businessLoaded, pathname, router]);

  // Still initializing
  if (loading) {
    return <LoadingScreen />;
  }

  // User just signed out — redirect is in-flight, render nothing
  if (!user) return null;

  // Business not loaded yet
  if (!businessLoaded) {
    return <LoadingScreen />;
  }

  // No business yet — onboarding redirect is in-flight
  if (!business && pathname !== "/onboarding") return null;

  return children;
}

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-6 h-6 border-2 border-blue-600/30 border-t-blue-600 rounded-full animate-spin" />
        <span className="text-slate-400 text-xs tracking-widest uppercase">Loading</span>
      </div>
    </div>
  );
}
