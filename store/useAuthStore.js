"use client";

import { create } from "zustand";
import { supabase } from "@/lib/supabaseClient";

export const useAuthStore = create((set, get) => ({
  user: null,
  session: null,
  business: null,
  businesses: [],
  loading: true,
  businessLoaded: false,
  error: null,

  signUp: async (email, password) => {
    try {
      set({ loading: true, error: null });
      const { data: authData, error: authError } = await supabase.auth.signUp({ email, password });
      if (authError) throw authError;
      if (!authData.user) throw new Error("User creation failed");
      set({ loading: false });
      return { success: true };
    } catch (error) {
      set({ error: error.message || "Sign up failed", loading: false });
      return { success: false, error: error.message };
    }
  },

  signIn: async (email, password) => {
    try {
      set({ loading: true, error: null });
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (!data.user) throw new Error("Sign in failed");
      set({ user: data.user, session: data.session });
      await get().loadBusinesses();
      set({ loading: false });
      return { success: true };
    } catch (error) {
      set({ error: error.message || "Sign in failed", loading: false });
      return { success: false, error: error.message };
    }
  },

  // Do NOT set loading:true here — window.location.replace fires immediately
  // after and ProtectedRoute would see loading:true forever on next page load
  signOut: async () => {
    try {
      await supabase.auth.signOut();
      set({
        user: null, session: null, business: null,
        businesses: [], businessLoaded: false,
        loading: false, error: null,
      });
      // Do NOT remove easyinvoice-active-business — user's business choice
      // should persist across logout/login so they land on the same business
      authInitialized = false;
    } catch (error) {
      console.error("Sign out error:", error);
      authInitialized = false;
    }
  },

  resetPassword: async (email) => {
    try {
      set({ loading: true, error: null });
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: typeof window !== "undefined" ? window.location.origin + "/reset-password" : "",
      });
      if (error) throw error;
      set({ loading: false });
      return { success: true };
    } catch (error) {
      set({ error: error.message || "Password reset failed", loading: false });
      return { success: false, error: error.message };
    }
  },

  updatePassword: async (newPassword) => {
    try {
      set({ loading: true, error: null });
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      set({ loading: false });
      return { success: true };
    } catch (error) {
      set({ error: error.message || "Password update failed", loading: false });
      return { success: false, error: error.message };
    }
  },

  loadUser: async () => {
    try {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error) throw error;
      set({ user });
    } catch (error) {
      console.error("Load user error:", error);
      set({ user: null });
    }
  },

  loadBusinesses: async () => {
    try {
      const { user } = get();
      if (!user) return;
      const { data, error } = await supabase
        .from("businesses")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true });
      if (error) throw error;
      const businesses = data || [];
      set({ businesses });
      const { business } = get();
      let persistedId = null;
      try { persistedId = localStorage.getItem("easyinvoice-active-business"); } catch {}

      if (businesses.length === 0) {
        set({ business: null });
      } else if (persistedId) {
        const persisted = businesses.find((b) => b.id === persistedId);
        set({ business: persisted || businesses[0] });
      } else if (business) {
        const refreshed = businesses.find((b) => b.id === business.id);
        set({ business: refreshed || businesses[0] });
      } else {
        set({ business: businesses[0] });
      }
    } catch (error) {
      console.error("Load businesses error:", error);
      set({ businesses: [], business: null });
    } finally {
      set({ businessLoaded: true });
    }
  },

  selectBusiness: (businessId) => {
    const { businesses } = get();
    const found = businesses.find((b) => b.id === businessId);
    if (found) {
      set({ business: found });
      try { localStorage.setItem("easyinvoice-active-business", businessId); } catch {}
    }
  },

  createBusiness: async (businessData) => {
    try {
      set({ error: null });
      const { user } = get();
      if (!user) throw new Error("Not authenticated");
      const { data, error } = await supabase
        .from("businesses")
        .insert({
          user_id:               user.id,
          name:                  businessData.name,
          email:                 businessData.email                 || null,
          phone:                 businessData.phone                 || null,
          address:               businessData.address               || null,
          currency:              businessData.currency              || "USD",
          default_tax_rate:      businessData.default_tax_rate      ?? 0,
          default_discount_rate: businessData.default_discount_rate ?? 0,
          custom_fields:         businessData.custom_fields         || [],
          invoice_prefix:        businessData.invoice_prefix        || "INV",
          invoice_counter:       businessData.invoice_counter       ?? 0,
          logo_image_url:        businessData.logo_url              || null,
          logo_type:             businessData.logo_type             || "text",
          logo_text:             businessData.logo_text             || null,
          plan:                  "ultimate",
          plan_status:           "active",
        })
        .select()
        .single();
      if (error) throw error;
      await get().loadBusinesses();
      set({ business: data });
      try { localStorage.setItem("easyinvoice-active-business", data.id); } catch {}
      return { success: true, business: data };
    } catch (error) {
      set({ error: error.message || "Business creation failed" });
      return { success: false, error: error.message };
    }
  },

  updateBusiness: async (updateData) => {
    try {
      set({ error: null });
      const { user, business } = get();
      if (!user) throw new Error("Not authenticated");
      const targetId = updateData.id || business?.id;
      if (!targetId) throw new Error("No business id to update");
      const { id: _id, user_id: _uid, created_at: _ca, ...rest } = updateData;
      const fields = Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined));
      const { error } = await supabase
        .from("businesses")
        .update(fields)
        .eq("id", targetId)
        .eq("user_id", user.id);
      if (error) throw error;
      await get().loadBusinesses();
      return { success: true };
    } catch (error) {
      set({ error: error.message || "Business update failed" });
      return { success: false, error: error.message };
    }
  },

  deleteBusiness: async (businessId) => {
    try {
      set({ error: null });
      const { error } = await supabase.from("businesses").delete().eq("id", businessId);
      if (error) throw error;
      await get().loadBusinesses();
      return { success: true };
    } catch (error) {
      set({ error: error.message || "Business deletion failed" });
      return { success: false, error: error.message };
    }
  },

  setError: (error) => set({ error }),
  clearError: () => set({ error: null }),
}));

// ── Initialize auth ──────────────────────────────────────────────────────────
let authInitialized = false;

export const initializeAuth = async () => {
  if (authInitialized) return;
  authInitialized = true;

  const { data: { session } } = await supabase.auth.getSession();

  if (session?.user) {
    await supabase.auth.setSession({
      access_token:  session.access_token,
      refresh_token: session.refresh_token,
    });
    useAuthStore.setState({ user: session.user, session, loading: false });
    await useAuthStore.getState().loadBusinesses();
  } else {
    useAuthStore.setState({ loading: false, businessLoaded: true });
  }

  let initialEventConsumed = false;

  supabase.auth.onAuthStateChange(async (event, session) => {
    useAuthStore.setState({ user: session?.user ?? null, session });

    if (event === "SIGNED_IN" && session?.user) {
      if (!initialEventConsumed) {
        initialEventConsumed = true;
        return;
      }
      await useAuthStore.getState().loadBusinesses();
    }

    if (event === "SIGNED_OUT") {
      useAuthStore.setState({
        user: null, session: null, business: null,
        businesses: [], businessLoaded: false, loading: false,
      });
    }
  });
};
