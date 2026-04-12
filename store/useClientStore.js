"use client";

import { create } from "zustand";
import { supabase } from "@/lib/supabaseClient";

export const useClientStore = create((set, get) => ({
  clients: [],
  loading: false,
  error: null,

  loadClients: async (businessIds) => {
    if (!businessIds?.length) { set({ clients: [] }); return; }
    set({ error: null });
    try {
      const { data, error } = await supabase
        .from("clients")
        .select("*")
        .in("business_id", businessIds)
        .order("created_at", { ascending: false });
      if (error) throw error;
      set({ clients: data || [] });
    } catch (err) {
      console.error("loadClients error:", err);
      set({ error: err.message || "Failed to load clients" });
    }
  },

  createClient: async (clientData) => {
    set({ error: null });
    console.log("[createClient] START", clientData);
    try {
      const { data, error } = await supabase
        .from("clients")
        .insert({
          business_id:   clientData.business_id,
          name:          clientData.name.trim(),
          business_name: clientData.business_name?.trim() || null,
          customer_id:   clientData.customer_id?.trim()   || null,
          email:         clientData.email?.trim()          || null,
          phone:         clientData.phone?.trim()          || null,
          address:       clientData.address?.trim()        || null,
          custom_fields: clientData.custom_fields          || [],
        })
        .select()
        .single();

      console.log("[createClient] RESULT", { data, error });

      if (error) throw error;
      set((s) => ({ clients: [data, ...s.clients] }));
      console.log("[createClient] SUCCESS");
      return { success: true, client: data };
    } catch (err) {
      console.error("[createClient] ERROR", err);
      const message = err.message || "Failed to create client";
      set({ error: message });
      return { success: false, error: message };
    }
  },

  updateClient: async (clientId, clientData) => {
    set({ error: null });
    try {
      const { data, error } = await supabase
        .from("clients")
        .update({
          name:          clientData.name.trim(),
          business_name: clientData.business_name?.trim() || null,
          customer_id:   clientData.customer_id?.trim()   || null,
          email:         clientData.email?.trim()          || null,
          phone:         clientData.phone?.trim()          || null,
          address:       clientData.address?.trim()        || null,
          custom_fields: clientData.custom_fields          || [],
        })
        .eq("id", clientId)
        .select()
        .single();
      if (error) throw error;
      set((s) => ({ clients: s.clients.map((c) => (c.id === clientId ? data : c)) }));
      return { success: true, client: data };
    } catch (err) {
      const message = err.message || "Failed to update client";
      set({ error: message });
      return { success: false, error: message };
    }
  },

  deleteClient: async (clientId) => {
    set({ error: null });
    try {
      const { error } = await supabase
        .from("clients")
        .delete()
        .eq("id", clientId);
      if (error) throw error;
      set((s) => ({ clients: s.clients.filter((c) => c.id !== clientId) }));
      return { success: true };
    } catch (err) {
      const message = err.message || "Failed to delete client";
      set({ error: message });
      return { success: false, error: message };
    }
  },

  clearError: () => set({ error: null }),
  clearClients: () => set({ clients: [], loading: false, error: null }),
}));
