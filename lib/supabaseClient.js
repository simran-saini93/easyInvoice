// Supabase client — singleton with extension-safe fetch
import { createClient } from "@supabase/supabase-js";

const supabaseUrl     = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("Missing Supabase environment variables");
}

// Store native fetch before any extension can override it
// Extensions intercept window.fetch AFTER page load — capturing it here
// at module evaluation time gets the original before interference
const nativeFetch = typeof globalThis !== "undefined" && globalThis.fetch
  ? globalThis.fetch.bind(globalThis)
  : fetch;

const createSupabaseClient = () => createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession:     true,
    autoRefreshToken:   true,
    detectSessionInUrl: true,
    storageKey:         "easyinvoice-auth",
    lock:               async (name, acquireTimeout, fn) => fn(),
  },
  global: {
    // Use captured native fetch — bypasses extension message channel interception
    fetch: (url, options = {}) => {
      const { signal, ...rest } = options;
      return nativeFetch(url, rest);
    },
  },
});

const globalKey = "__easyinvoice_supabase__";
if (!globalThis[globalKey]) {
  globalThis[globalKey] = createSupabaseClient();
}

export const supabase = globalThis[globalKey];
