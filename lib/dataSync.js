/**
 * Data Sync Utilities
 * Sync data between Supabase and Zustand store
 */

import { useAuthStore } from "@/store/useAuthStore";
import { useInvoiceStore } from "@/store/useInvoiceStore";
import { getClients, getServices } from "@/lib/clientServiceOperations";
import { getLastInvoiceNumber } from "@/lib/invoiceOperations";
import { parseInvoiceNumber } from "@/lib/invoiceNumberGenerator";

/**
 * Initialize app data after user login
 * Loads business profile, services, clients, and sets up invoice numbering
 */
export async function initializeAppData() {
  try {
    const business = useAuthStore.getState().business;
    const user = useAuthStore.getState().user;

    if (!business || !user) {
      console.error("No business or user found");
      return { success: false, error: "Not authenticated" };
    }

    // 1. Load invoice prefix and counter from business
    const invoicePrefix = business.invoice_prefix || "INV";
    const invoiceCounter = business.invoice_counter || 0;

    useInvoiceStore.getState().setInvoicePrefix(invoicePrefix);
    useInvoiceStore.getState().setInvoiceCounter(invoiceCounter);

    // 2. Load currency from business
    const currency = business.currency || "$";
    useInvoiceStore.getState().setCurrency(currency);

    // 3. Generate next invoice number
    useInvoiceStore.getState().generateNextInvoiceNumber();

    // 4. Load saved services from database
    const servicesResult = await getServices(business.id);
    if (servicesResult.success && servicesResult.data) {
      // Transform DB format to store format
      const services = servicesResult.data.map((s) => ({
        id: Date.now() + Math.random(), // Temporary local ID
        name: s.name,
        rate: s.rate,
        dbId: s.id, // Keep DB ID for updates
      }));

      // Replace localStorage services with DB services
      useInvoiceStore.setState({ savedServices: services });
    }

    // 5. Load saved clients from database
    const clientsResult = await getClients(business.id);
    if (clientsResult.success && clientsResult.data) {
      // Transform DB format to store format
      const clients = clientsResult.data.map((c) => ({
        id: Date.now() + Math.random(), // Temporary local ID
        name: c.name,
        businessName: c.business_name,
        customerId: c.customer_id,
        email: c.email,
        phone: c.phone,
        address: c.address,
        dbId: c.id, // Keep DB ID for updates
      }));

      // Replace localStorage clients with DB clients
      useInvoiceStore.setState({ savedClients: clients });
    }

    // 6. Update business profile in store (from/logo)
    if (business.name) {
      useInvoiceStore.getState().updatePartyField("from", "name", business.name);
    }
    if (business.email) {
      useInvoiceStore.getState().updatePartyField("from", "email", business.email);
    }
    if (business.phone) {
      useInvoiceStore.getState().updatePartyField("from", "phone", business.phone);
    }
    if (business.address) {
      useInvoiceStore.getState().updatePartyField("from", "address", business.address);
    }

    // Logo
    if (business.logo_type === "text" && business.logo_text) {
      useInvoiceStore.getState().updateLogo("type", "text");
      useInvoiceStore.getState().updateLogo("text", business.logo_text);
    } else if (business.logo_type === "image" && business.logo_image_url) {
      useInvoiceStore.getState().updateLogo("type", "image");
      useInvoiceStore.getState().updateLogo("image", business.logo_image_url);
    }

    return { success: true };
  } catch (error) {
    console.error("Initialize app data error:", error);
    return {
      success: false,
      error: error.message || "Failed to load app data",
    };
  }
}

/**
 * Migrate localStorage data to Supabase (first-time setup)
 * Only runs once when user first logs in
 */
export async function migrateLocalStorageToSupabase() {
  try {
    const business = useAuthStore.getState().business;
    if (!business) {
      return { success: false, error: "No business profile" };
    }

    // Check if migration already done
    const migrationKey = `migration_done_${business.id}`;
    if (localStorage.getItem(migrationKey)) {
      return { success: true, message: "Already migrated" };
    }

    const localServices = useInvoiceStore.getState().savedServices;
    const localClients = useInvoiceStore.getState().savedClients;

    // Import services to DB
    if (localServices.length > 0) {
      const { bulkImportServices } = await import("@/lib/clientServiceOperations");
      await bulkImportServices(localServices, business.id);
    }

    // Import clients to DB
    if (localClients.length > 0) {
      const { bulkImportClients } = await import("@/lib/clientServiceOperations");
      await bulkImportClients(localClients, business.id);
    }

    // Mark migration as complete
    localStorage.setItem(migrationKey, "true");

    return { success: true };
  } catch (error) {
    console.error("Migration error:", error);
    return {
      success: false,
      error: error.message || "Migration failed",
    };
  }
}

/**
 * Sync invoice counter to database
 * Call this after successfully saving an invoice
 */
export async function syncInvoiceCounter() {
  try {
    const business = useAuthStore.getState().business;
    const invoiceCounter = useInvoiceStore.getState().invoiceCounter;

    if (!business) return;

    const { supabase } = await import("@/lib/supabaseClient");

    await supabase
      .from("businesses")
      .update({ invoice_counter: invoiceCounter })
      .eq("id", business.id);

    // Update local business state
    useAuthStore.setState({
      business: { ...business, invoice_counter: invoiceCounter },
    });
  } catch (error) {
    console.error("Sync invoice counter error:", error);
  }
}

/**
 * Sync business profile settings to database
 */
export async function syncBusinessSettings(updates) {
  try {
    const business = useAuthStore.getState().business;
    if (!business) {
      return { success: false, error: "No business profile" };
    }

    const { supabase } = await import("@/lib/supabaseClient");

    const { error } = await supabase
      .from("businesses")
      .update(updates)
      .eq("id", business.id);

    if (error) throw error;

    // Update local business state
    useAuthStore.setState({
      business: { ...business, ...updates },
    });

    return { success: true };
  } catch (error) {
    console.error("Sync business settings error:", error);
    return {
      success: false,
      error: error.message || "Failed to sync settings",
    };
  }
}

/**
 * Clear all local data (for logout)
 */
export function clearLocalData() {
  // Reset invoice store to defaults
  useInvoiceStore.getState().resetInvoice();
  useInvoiceStore.setState({
    savedServices: [],
    savedClients: [],
    invoicePrefix: "INV",
    invoiceCounter: 0,
  });
}