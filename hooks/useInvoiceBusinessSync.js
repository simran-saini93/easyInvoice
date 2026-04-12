"use client";

import { useEffect, useRef }   from "react";
import { useAuthStore }        from "@/store/useAuthStore";
import { useClientStore }      from "@/store/useClientStore";
import { useServiceStore }     from "@/store/useServiceStore";
import { useInvoiceStore }     from "@/store/useInvoiceStore";
import { supabase }            from "@/lib/supabaseClient";

export function useInvoiceBusinessSync() {
  const businessId       = useAuthStore((s) => s.business?.id);
  const business         = useAuthStore((s) => s.business);
  const businessIdStr    = useAuthStore((s) => s.businesses.map((b) => b.id).join(","));
  const userId           = useAuthStore((s) => s.user?.id);

  const loadClients      = useClientStore((s) => s.loadClients);
  const loadServices     = useServiceStore((s) => s.loadServices);
  const loadBusinesses   = useAuthStore((s) => s.loadBusinesses);
  const syncFromBusiness = useInvoiceStore((s) => s.syncFromBusiness);

  // Track active channels so we can clean them up
  const channelsRef = useRef([]);

  const removeAllChannels = () => {
    channelsRef.current.forEach((ch) => {
      try { supabase.removeChannel(ch); } catch {}
    });
    channelsRef.current = [];
  };

  // ── Sync active business into invoice defaults ────────────────────────────
  useEffect(() => {
    if (business) syncFromBusiness(business);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessId]);

  // ── Load clients for ALL businesses + Realtime subscription ──────────────
  useEffect(() => {
    if (!businessIdStr) return;
    const ids = businessIdStr.split(",");
    loadClients(ids);

    // Subscribe to changes on any client belonging to user's businesses
    const clientChannel = supabase
      .channel(`clients:${businessIdStr}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "clients" },
        () => loadClients(ids)
      )
      .subscribe();

    channelsRef.current.push(clientChannel);

    return () => {
      supabase.removeChannel(clientChannel);
      channelsRef.current = channelsRef.current.filter((c) => c !== clientChannel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessIdStr]);

  // ── Load services for active business + Realtime subscription ────────────
  useEffect(() => {
    if (!businessId) return;
    loadServices(businessId);

    const serviceChannel = supabase
      .channel(`services:${businessId}`)
      .on(
        "postgres_changes",
        {
          event:  "*",
          schema: "public",
          table:  "services",
          filter: `business_id=eq.${businessId}`,
        },
        () => loadServices(businessId)
      )
      .subscribe();

    channelsRef.current.push(serviceChannel);

    return () => {
      supabase.removeChannel(serviceChannel);
      channelsRef.current = channelsRef.current.filter((c) => c !== serviceChannel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessId]);

  // ── Subscribe to businesses changes ──────────────────────────────────────
  useEffect(() => {
    if (!userId) return;

    const businessChannel = supabase
      .channel(`businesses:${userId}`)
      .on(
        "postgres_changes",
        {
          event:  "*",
          schema: "public",
          table:  "businesses",
          filter: `user_id=eq.${userId}`,
        },
        () => loadBusinesses()
      )
      .subscribe();

    channelsRef.current.push(businessChannel);

    return () => {
      supabase.removeChannel(businessChannel);
      channelsRef.current = channelsRef.current.filter((c) => c !== businessChannel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  // ── Cleanup all channels on unmount ──────────────────────────────────────
  useEffect(() => {
    return () => removeAllChannels();
  }, []);
}
