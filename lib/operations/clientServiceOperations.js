/**
 * Client & Service Database Operations
 * Handles CRUD for saved clients and services
 */

import { supabase } from "@/lib/supabaseClient";

// ============================================
// CLIENTS OPERATIONS
// ============================================

/**
 * Save a new client
 * @param {object} clientData - Client information
 * @param {string} businessId - Business ID
 * @returns {Promise<{success: boolean, data?: object, error?: string}>}
 */
export async function saveClient(clientData, businessId) {
  try {
    const { data, error } = await supabase
      .from("clients")
      .insert({
        business_id: businessId,
        name: clientData.name,
        business_name: clientData.businessName || null,
        customer_id: clientData.customerId || null,
        email: clientData.email || null,
        phone: clientData.phone || null,
        address: clientData.address || null,
      })
      .select()
      .single();

    if (error) throw error;

    return {
      success: true,
      data: data,
    };
  } catch (error) {
    console.error("Save client error:", error);
    return {
      success: false,
      error: error.message || "Failed to save client",
    };
  }
}

/**
 * Get all clients for a business
 * @param {string} businessId - Business ID
 * @returns {Promise<{success: boolean, data?: array, error?: string}>}
 */
export async function getClients(businessId) {
  try {
    const { data, error } = await supabase
      .from("clients")
      .select("*")
      .eq("business_id", businessId)
      .order("name", { ascending: true });

    if (error) throw error;

    return {
      success: true,
      data: data || [],
    };
  } catch (error) {
    console.error("Get clients error:", error);
    return {
      success: false,
      error: error.message || "Failed to load clients",
    };
  }
}

/**
 * Update a client
 * @param {string} clientId - Client ID
 * @param {object} updates - Fields to update
 * @returns {Promise<{success: boolean, error?: string}>}
 */
export async function updateClient(clientId, updates) {
  try {
    const { error } = await supabase
      .from("clients")
      .update(updates)
      .eq("id", clientId);

    if (error) throw error;

    return { success: true };
  } catch (error) {
    console.error("Update client error:", error);
    return {
      success: false,
      error: error.message || "Failed to update client",
    };
  }
}

/**
 * Delete a client
 * @param {string} clientId - Client ID
 * @returns {Promise<{success: boolean, error?: string}>}
 */
export async function deleteClient(clientId) {
  try {
    const { error } = await supabase
      .from("clients")
      .delete()
      .eq("id", clientId);

    if (error) throw error;

    return { success: true };
  } catch (error) {
    console.error("Delete client error:", error);
    return {
      success: false,
      error: error.message || "Failed to delete client",
    };
  }
}

/**
 * Search clients by name
 * @param {string} businessId - Business ID
 * @param {string} searchTerm - Search term
 * @returns {Promise<{success: boolean, data?: array, error?: string}>}
 */
export async function searchClients(businessId, searchTerm) {
  try {
    const { data, error } = await supabase
      .from("clients")
      .select("*")
      .eq("business_id", businessId)
      .ilike("name", `%${searchTerm}%`)
      .order("name", { ascending: true })
      .limit(10);

    if (error) throw error;

    return {
      success: true,
      data: data || [],
    };
  } catch (error) {
    console.error("Search clients error:", error);
    return {
      success: false,
      error: error.message || "Failed to search clients",
    };
  }
}

// ============================================
// SERVICES OPERATIONS
// ============================================

/**
 * Save a new service
 * @param {object} serviceData - Service information
 * @param {string} businessId - Business ID
 * @returns {Promise<{success: boolean, data?: object, error?: string}>}
 */
export async function saveService(serviceData, businessId) {
  try {
    const { data, error } = await supabase
      .from("services")
      .insert({
        business_id: businessId,
        name: serviceData.name,
        rate: serviceData.rate,
        description: serviceData.description || null,
      })
      .select()
      .single();

    if (error) throw error;

    return {
      success: true,
      data: data,
    };
  } catch (error) {
    console.error("Save service error:", error);
    return {
      success: false,
      error: error.message || "Failed to save service",
    };
  }
}

/**
 * Get all services for a business
 * @param {string} businessId - Business ID
 * @returns {Promise<{success: boolean, data?: array, error?: string}>}
 */
export async function getServices(businessId) {
  try {
    const { data, error } = await supabase
      .from("services")
      .select("*")
      .eq("business_id", businessId)
      .order("name", { ascending: true });

    if (error) throw error;

    return {
      success: true,
      data: data || [],
    };
  } catch (error) {
    console.error("Get services error:", error);
    return {
      success: false,
      error: error.message || "Failed to load services",
    };
  }
}

/**
 * Update a service
 * @param {string} serviceId - Service ID
 * @param {object} updates - Fields to update
 * @returns {Promise<{success: boolean, error?: string}>}
 */
export async function updateService(serviceId, updates) {
  try {
    const { error } = await supabase
      .from("services")
      .update(updates)
      .eq("id", serviceId);

    if (error) throw error;

    return { success: true };
  } catch (error) {
    console.error("Update service error:", error);
    return {
      success: false,
      error: error.message || "Failed to update service",
    };
  }
}

/**
 * Delete a service
 * @param {string} serviceId - Service ID
 * @returns {Promise<{success: boolean, error?: string}>}
 */
export async function deleteService(serviceId) {
  try {
    const { error } = await supabase
      .from("services")
      .delete()
      .eq("id", serviceId);

    if (error) throw error;

    return { success: true };
  } catch (error) {
    console.error("Delete service error:", error);
    return {
      success: false,
      error: error.message || "Failed to delete service",
    };
  }
}

/**
 * Search services by name
 * @param {string} businessId - Business ID
 * @param {string} searchTerm - Search term
 * @returns {Promise<{success: boolean, data?: array, error?: string}>}
 */
export async function searchServices(businessId, searchTerm) {
  try {
    const { data, error } = await supabase
      .from("services")
      .select("*")
      .eq("business_id", businessId)
      .ilike("name", `%${searchTerm}%`)
      .order("name", { ascending: true })
      .limit(10);

    if (error) throw error;

    return {
      success: true,
      data: data || [],
    };
  } catch (error) {
    console.error("Search services error:", error);
    return {
      success: false,
      error: error.message || "Failed to search services",
    };
  }
}

// ============================================
// BULK OPERATIONS
// ============================================

/**
 * Import multiple clients at once
 * @param {array} clients - Array of client objects
 * @param {string} businessId - Business ID
 * @returns {Promise<{success: boolean, data?: object, error?: string}>}
 */
export async function bulkImportClients(clients, businessId) {
  try {
    const clientRecords = clients.map((client) => ({
      business_id: businessId,
      name: client.name,
      business_name: client.businessName || null,
      customer_id: client.customerId || null,
      email: client.email || null,
      phone: client.phone || null,
      address: client.address || null,
    }));

    const { data, error } = await supabase
      .from("clients")
      .insert(clientRecords)
      .select();

    if (error) throw error;

    return {
      success: true,
      data: {
        imported: data.length,
        clients: data,
      },
    };
  } catch (error) {
    console.error("Bulk import clients error:", error);
    return {
      success: false,
      error: error.message || "Failed to import clients",
    };
  }
}

/**
 * Import multiple services at once
 * @param {array} services - Array of service objects
 * @param {string} businessId - Business ID
 * @returns {Promise<{success: boolean, data?: object, error?: string}>}
 */
export async function bulkImportServices(services, businessId) {
  try {
    const serviceRecords = services.map((service) => ({
      business_id: businessId,
      name: service.name,
      rate: service.rate,
      description: service.description || null,
    }));

    const { data, error } = await supabase
      .from("services")
      .insert(serviceRecords)
      .select();

    if (error) throw error;

    return {
      success: true,
      data: {
        imported: data.length,
        services: data,
      },
    };
  } catch (error) {
    console.error("Bulk import services error:", error);
    return {
      success: false,
      error: error.message || "Failed to import services",
    };
  }
}