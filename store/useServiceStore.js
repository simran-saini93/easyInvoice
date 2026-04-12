"use client";

import { create } from "zustand";
import { supabase } from "@/lib/supabaseClient";

export const useServiceStore = create((set, get) => ({
  services: [],
  loading:  false,
  error:    null,

  clearError: () => set({ error: null }),

  loadServices: async (businessId) => {
    if (!businessId) { set({ services: [], loading: false }); return; }
    set({ error: null });
    try {
      const { data, error } = await supabase
        .from("services")
        .select("*")
        .eq("business_id", businessId)
        .order("name", { ascending: true });
      if (error) throw error;
      set({ services: data || [], loading: false });
    } catch (err) {
      console.error("loadServices error:", err);
      set({ error: err.message || "Failed to load services", loading: false });
    }
  },

  // No loading:true on CRUD — caller manages its own saving/deleting state
  createService: async (businessId, form) => {
    set({ error: null });
    try {
      const { data, error } = await supabase
        .from("services")
        .insert({
          business_id: businessId,
          name:        form.name.trim(),
          rate:        parseFloat(form.rate) || 0,
          description: form.description?.trim() || null,
        })
        .select()
        .single();
      if (error) throw error;
      set((s) => ({ services: [...s.services, data].sort((a, b) => a.name.localeCompare(b.name)) }));
      return { success: true, service: data };
    } catch (err) {
      console.error("createService error:", err);
      set({ error: err.message || "Failed to create service" });
      return { success: false, error: err.message };
    }
  },

  updateService: async (serviceId, form) => {
    set({ error: null });
    try {
      const { data, error } = await supabase
        .from("services")
        .update({
          name:        form.name.trim(),
          rate:        parseFloat(form.rate) || 0,
          description: form.description?.trim() || null,
        })
        .eq("id", serviceId)
        .select()
        .single();
      if (error) throw error;
      set((s) => ({
        services: s.services
          .map((sv) => (sv.id === serviceId ? data : sv))
          .sort((a, b) => a.name.localeCompare(b.name)),
      }));
      return { success: true, service: data };
    } catch (err) {
      console.error("updateService error:", err);
      set({ error: err.message || "Failed to update service" });
      return { success: false, error: err.message };
    }
  },

  deleteService: async (serviceId) => {
    set({ error: null });
    try {
      const { error } = await supabase
        .from("services")
        .delete()
        .eq("id", serviceId);
      if (error) throw error;
      set((s) => ({ services: s.services.filter((sv) => sv.id !== serviceId) }));
      return { success: true };
    } catch (err) {
      console.error("deleteService error:", err);
      set({ error: err.message || "Failed to delete service" });
      return { success: false, error: err.message };
    }
  },
}));
