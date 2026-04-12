"use client";

import { supabase }   from "@/lib/supabaseClient";
import { safeNumber } from "@/lib/utils";

// ─── Payload builder ──────────────────────────────────────────────────────────

export function buildPayload(invoiceData, printLayout = "a4") {
  return {
    logo: invoiceData.logo,
    from: { ...invoiceData.from, customFields: invoiceData.from.customFields || [] },
    to:   { ...invoiceData.to,   customFields: invoiceData.to.customFields   || [] },
    items: invoiceData.items.map((item) => ({
      id:          item.id,
      description: item.description,
      quantity:    safeNumber(item.quantity),
      rate:        safeNumber(item.rate),
    })),
    notes:       invoiceData.notes  || "",
    terms:       invoiceData.terms  || "",
    showDueDate: !!invoiceData.showDueDate,
    printLayout,
  };
}

// ─── Financials ───────────────────────────────────────────────────────────────

export function calcFinancials(invoiceData) {
  const subtotal       = invoiceData.items.reduce((sum, item) => sum + safeNumber(item.quantity) * safeNumber(item.rate), 0);
  const taxRate        = safeNumber(invoiceData.taxRate);
  const discountRate   = safeNumber(invoiceData.discountRate);
  const taxAmount      = subtotal * (taxRate      / 100);
  const discountAmount = subtotal * (discountRate / 100);
  const total          = subtotal + taxAmount - discountAmount;
  return {
    subtotal:        parseFloat(subtotal.toFixed(2)),
    tax_rate:        taxRate,
    tax_amount:      parseFloat(taxAmount.toFixed(2)),
    discount_rate:   discountRate,
    discount_amount: parseFloat(discountAmount.toFixed(2)),
    total:           parseFloat(total.toFixed(2)),
  };
}

// ─── Create invoice ───────────────────────────────────────────────────────────

export async function createInvoice({ invoiceData, businessId, clientId, userId, currency, printLayout = "a4" }) {
  const financials = calcFinancials(invoiceData);
  const payload    = buildPayload(invoiceData, printLayout);
  const { data, error } = await supabase
    .from("invoices")
    .insert({
      user_id:              userId,
      business_id:          businessId,
      client_id:            clientId || null,
      invoice_number:       invoiceData.invoiceNumber,
      invoice_date:         invoiceData.date,
      due_date:             invoiceData.showDueDate ? invoiceData.dueDate : null,
      client_name:          invoiceData.to.name         || "",
      client_business_name: invoiceData.to.businessName || null,
      client_customer_id:   invoiceData.to.customerId   || null,
      client_email:         invoiceData.to.email        || null,
      client_phone:         invoiceData.to.phone        || null,
      client_address:       invoiceData.to.address      || null,
      ...financials,
      currency:  currency || "USD",
      notes:     invoiceData.notes || null,
      terms:     invoiceData.terms || null,
      status:    "draft",
      committed: false,
      payload,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ─── Commit invoice ───────────────────────────────────────────────────────────

export async function commitInvoice({ invoiceId, businessId }) {
  const { data: existing, error: fetchError } = await supabase
    .from("invoices").select("committed").eq("id", invoiceId).single();
  if (fetchError) throw fetchError;
  if (existing.committed) return { alreadyCommitted: true };
  const { error: updateError } = await supabase
    .from("invoices")
    .update({ committed: true, committed_at: new Date().toISOString(), status: "sent" })
    .eq("id", invoiceId);
  if (updateError) throw updateError;
  const { error: rpcError } = await supabase.rpc("increment_invoice_counter", { p_business_id: businessId });
  if (rpcError) throw rpcError;
  return { alreadyCommitted: false };
}

// ─── Update status ────────────────────────────────────────────────────────────

export async function updateInvoiceStatus(invoiceId, status) {
  const { error } = await supabase.from("invoices").update({ status }).eq("id", invoiceId);
  if (error) throw error;
}

// ─── Fetch for invoice list ───────────────────────────────────────────────────

export async function fetchInvoices(userId, businessId, { limit = 50, offset = 0 } = {}) {
  let query = supabase
    .from("invoices")
    .select("id, invoice_number, status, invoice_date, due_date, total, currency, client_name, client_email, client_business_name, client_id, business_id, committed, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);
  if (businessId) query = query.eq("business_id", businessId);
  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

// ─── Get invoices for dashboard ───────────────────────────────────────────────

export async function getInvoices(businessId, { status = null, limit = 100 } = {}) {
  try {
    let query = supabase
      .from("invoices")
      .select("id, invoice_number, status, invoice_date, due_date, total, subtotal, tax_amount, discount_amount, currency, client_name, client_email, business_id, committed, created_at")
      .eq("business_id", businessId)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (status) query = query.eq("status", status);
    const { data, error } = await query;
    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (err) {
    return { success: false, data: [], error: err.message };
  }
}

// ─── Get stats for dashboard ──────────────────────────────────────────────────

export async function getInvoiceStats(businessId) {
  try {
    const { data, error } = await supabase
      .from("invoices")
      .select("status, total, committed, created_at, invoice_date")
      .eq("business_id", businessId);
    if (error) throw error;

    const invoices = data || [];
    const paid     = invoices.filter((i) => i.status === "paid");
    const overdue  = invoices.filter((i) => i.status === "overdue");
    const draft    = invoices.filter((i) => !i.committed && i.status === "draft");
    const sent     = invoices.filter((i) => i.committed  && i.status === "sent");

    // Last 6 months chart data
    const now = new Date();
    const monthly = Array.from({ length: 6 }, (_, idx) => {
      const d     = new Date(now.getFullYear(), now.getMonth() - (5 - idx), 1);
      const year  = d.getFullYear();
      const month = d.getMonth();
      const monthInvoices = invoices.filter((inv) => {
        const id = new Date(inv.invoice_date || inv.created_at);
        return id.getFullYear() === year && id.getMonth() === month;
      });
      return {
        month:  d.toLocaleDateString("en-US", { month: "short" }),
        total:  monthInvoices.reduce((s, i) => s + Number(i.total || 0), 0),
        paid:   monthInvoices.filter((i) => i.status === "paid").reduce((s, i) => s + Number(i.total || 0), 0),
        count:  monthInvoices.length,
      };
    });

    return {
      success: true,
      data: {
        total:          invoices.length,
        paid:           paid.length,
        overdue:        overdue.length,
        draft:          draft.length,
        sent:           sent.length,
        total_revenue:  paid.reduce((s, i) => s + Number(i.total || 0), 0),
        pending_amount: sent.reduce((s, i) => s + Number(i.total || 0), 0),
        overdue_amount: overdue.reduce((s, i) => s + Number(i.total || 0), 0),
        total_invoiced: invoices.reduce((s, i) => s + Number(i.total || 0), 0),
        monthly,
      },
    };
  } catch (err) {
    return { success: false, data: null, error: err.message };
  }
}

// ─── Delete invoice ───────────────────────────────────────────────────────────

export async function deleteInvoice(invoiceId) {
  try {
    const { error } = await supabase.from("invoices").delete().eq("id", invoiceId);
    if (error) throw error;
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
}
