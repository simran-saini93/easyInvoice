// app/api/reports/route.js

import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const businessId = searchParams.get("business_id");
  const from       = searchParams.get("from"); // YYYY-MM-DD
  const to         = searchParams.get("to");   // YYYY-MM-DD

  if (!businessId) return Response.json({ error: "business_id required" }, { status: 400 });
  if (!from || !to) return Response.json({ error: "from and to dates required" }, { status: 400 });

  try {
    // Only sent invoices in date range
    const { data: invoices, error } = await supabase
      .from("invoices")
      .select("id, invoice_number, client_name, client_email, subtotal, tax_amount, discount_amount, total, currency, invoice_date, due_date")
      .eq("business_id", businessId)
      .eq("status", "sent")
      .gte("invoice_date", from)
      .lte("invoice_date", to)
      .order("invoice_date", { ascending: true });

    if (error) throw error;

    const currency = invoices.find((i) => i.currency)?.currency || "USD";

    // ── Totals ────────────────────────────────────────────────────────────────
    const totalInvoices  = invoices.length;
    const totalRevenue   = invoices.reduce((s, i) => s + Number(i.total      || 0), 0);
    const totalSubtotal  = invoices.reduce((s, i) => s + Number(i.subtotal   || 0), 0);
    const totalTax       = invoices.reduce((s, i) => s + Number(i.tax_amount || 0), 0);
    const totalDiscount  = invoices.reduce((s, i) => s + Number(i.discount_amount || 0), 0);

    // ── Group by month for chart ───────────────────────────────────────────────
    const monthMap = {};
    invoices.forEach((inv) => {
      const d     = new Date(inv.invoice_date);
      const key   = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleString("en-US", { month: "short", year: "2-digit" });
      if (!monthMap[key]) monthMap[key] = { key, label, count: 0, total: 0 };
      monthMap[key].count += 1;
      monthMap[key].total += Number(inv.total || 0);
    });
    const byMonth = Object.values(monthMap).sort((a, b) => a.key.localeCompare(b.key));

    // ── Group by week ─────────────────────────────────────────────────────────
    const weekMap = {};
    invoices.forEach((inv) => {
      const d    = new Date(inv.invoice_date);
      const day  = d.getDay();
      const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday
      const mon  = new Date(d.setDate(diff));
      const key  = mon.toISOString().split("T")[0];
      const label = `W/C ${mon.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
      if (!weekMap[key]) weekMap[key] = { key, label, count: 0, total: 0 };
      weekMap[key].count += 1;
      weekMap[key].total += Number(inv.total || 0);
    });
    const byWeek = Object.values(weekMap).sort((a, b) => a.key.localeCompare(b.key));

    // ── Top clients ───────────────────────────────────────────────────────────
    const clientMap = {};
    invoices.forEach((inv) => {
      const name = inv.client_name || "Unknown";
      if (!clientMap[name]) clientMap[name] = { name, count: 0, total: 0 };
      clientMap[name].count += 1;
      clientMap[name].total += Number(inv.total || 0);
    });
    const topClients = Object.values(clientMap).sort((a, b) => b.total - a.total).slice(0, 5);

    return Response.json({
      currency,
      from,
      to,
      totalInvoices,
      totalRevenue,
      totalSubtotal,
      totalTax,
      totalDiscount,
      byMonth,
      byWeek,
      topClients,
      invoices, // for export
    });

  } catch (err) {
    console.error("Reports API error:", err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}
