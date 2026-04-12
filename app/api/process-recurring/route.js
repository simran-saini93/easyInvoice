// app/api/process-recurring/route.js
// Triggered daily by a cron job (Vercel Cron, external cron, or pg_cron via HTTP)
// POST /api/process-recurring
// Headers: { Authorization: Bearer YOUR_CRON_SECRET }

import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const resend = new Resend(process.env.RESEND_API_KEY);

// ─── Helpers ──────────────────────────────────────────────────────────────────

function advanceDate(current, frequency) {
  const date = new Date(current);
  switch (frequency) {
    case "weekly":    date.setDate(date.getDate() + 7);         break;
    case "monthly":   date.setMonth(date.getMonth() + 1);       break;
    case "quarterly": date.setMonth(date.getMonth() + 3);       break;
    case "yearly":    date.setFullYear(date.getFullYear() + 1); break;
  }
  return date.toISOString();
}

function buildInvoiceNumber(prefix = "INV", date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const rand = Math.floor(Math.random() * 900) + 100;
  return `${prefix}-${y}${m}${d}-${rand}`;
}

function calcTotals(items, taxRate = 0, discount = 0) {
  const subtotal = items.reduce((sum, i) => sum + i.quantity * i.unit_price, 0);
  const discountAmt = subtotal * (discount / 100);
  const taxable = subtotal - discountAmt;
  const tax = taxable * (taxRate / 100);
  const total = taxable + tax;
  return { subtotal, discountAmt, tax, total };
}

function buildEmailHTML(schedule, invoiceNumber, totals, dueDate) {
  const t = schedule.template_payload;
  const currency = t.currency || "USD";
  const fmt = (n) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency }).format(n);

  const itemRows = t.items.map((item) => `
    <tr>
      <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;">${item.description}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;text-align:center;">${item.quantity}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;text-align:right;">${fmt(item.unit_price)}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;text-align:right;">${fmt(item.quantity * item.unit_price)}</td>
    </tr>`).join("");

  const dueDateFormatted = new Date(dueDate).toLocaleDateString("en-US", {
    year: "numeric", month: "long", day: "numeric",
  });

  return `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:Arial,sans-serif;">
  <div style="max-width:600px;margin:32px auto;background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
    <div style="background:#1a1a2e;padding:32px;color:#fff;">
      <h1 style="margin:0;font-size:24px;">Invoice</h1>
      <p style="margin:8px 0 0;opacity:0.7;font-size:14px;">${invoiceNumber}</p>
    </div>
    <div style="padding:24px 32px;border-bottom:1px solid #f0f0f0;">
      <table style="width:100%;"><tr>
        <td>
          <p style="margin:0;font-size:11px;color:#888;text-transform:uppercase;">From</p>
          <p style="margin:4px 0 0;font-weight:600;">${t.from_name}</p>
          ${t.from_email ? `<p style="margin:2px 0 0;font-size:13px;color:#555;">${t.from_email}</p>` : ""}
        </td>
        <td style="text-align:right;">
          <p style="margin:0;font-size:11px;color:#888;text-transform:uppercase;">Bill To</p>
          <p style="margin:4px 0 0;font-weight:600;">${schedule.client_name}</p>
          ${schedule.client_email ? `<p style="margin:2px 0 0;font-size:13px;color:#555;">${schedule.client_email}</p>` : ""}
        </td>
      </tr></table>
    </div>
    <div style="padding:12px 32px;background:#fafafa;border-bottom:1px solid #f0f0f0;">
      <p style="margin:0;font-size:13px;color:#555;"><strong>Due Date:</strong> ${dueDateFormatted}</p>
    </div>
    <div style="padding:24px 32px;">
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <thead>
          <tr style="background:#f8f8f8;">
            <th style="padding:10px 12px;text-align:left;color:#555;">Description</th>
            <th style="padding:10px 12px;text-align:center;color:#555;">Qty</th>
            <th style="padding:10px 12px;text-align:right;color:#555;">Rate</th>
            <th style="padding:10px 12px;text-align:right;color:#555;">Amount</th>
          </tr>
        </thead>
        <tbody>${itemRows}</tbody>
      </table>
    </div>
    <div style="padding:16px 32px 32px;text-align:right;">
      ${totals.discountAmt > 0 ? `<p style="margin:4px 0;font-size:13px;color:#555;">Subtotal: ${fmt(totals.subtotal)}</p>` : ""}
      ${totals.discountAmt > 0 ? `<p style="margin:4px 0;font-size:13px;color:#e74c3c;">Discount: -${fmt(totals.discountAmt)}</p>` : ""}
      ${totals.tax > 0 ? `<p style="margin:4px 0;font-size:13px;color:#555;">Tax: ${fmt(totals.tax)}</p>` : ""}
      <div style="display:inline-block;background:#1a1a2e;color:#fff;padding:12px 24px;border-radius:6px;margin-top:12px;">
        <span style="font-size:13px;opacity:0.8;">Total Due </span>
        <strong style="font-size:20px;">${fmt(totals.total)}</strong>
      </div>
    </div>
    ${t.notes ? `<div style="padding:0 32px 32px;"><p style="margin:0;font-size:13px;color:#888;font-style:italic;">${t.notes}</p></div>` : ""}
  </div>
</body>
</html>`;
}

// ─── POST Handler ─────────────────────────────────────────────────────────────

export async function POST(request) {
  // Verify cron secret to prevent unauthorized calls
  const auth = request.headers.get("Authorization");
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();

  // Fetch all active schedules that are due
  const { data: schedules, error: fetchError } = await supabase
    .from("recurring_invoices")
    .select("*")
    .eq("status", "active")
    .lte("next_run_date", now.toISOString());

  if (fetchError) {
    return Response.json({ error: fetchError.message }, { status: 500 });
  }

  if (!schedules || schedules.length === 0) {
    return Response.json({ message: "No recurring invoices due.", processed: 0, succeeded: 0, failed: 0 });
  }

  const results = { processed: 0, succeeded: 0, failed: 0, errors: [] };

  for (const schedule of schedules) {
    results.processed++;
    try {
      const t = schedule.template_payload;
      const dueDays = t.due_days ?? 14;
      const dueDate = new Date(now);
      dueDate.setDate(dueDate.getDate() + dueDays);

      const invoiceNumber = buildInvoiceNumber(t.invoice_number_prefix, now);
      const totals = calcTotals(t.items, t.tax_rate ?? 0, t.discount ?? 0);

      // Insert invoice into DB
      const { error: insertError } = await supabase.from("invoices").insert({
        user_id: schedule.user_id,
        invoice_number: invoiceNumber,
        client_name: schedule.client_name,
        client_email: schedule.client_email,
        invoice_date: now.toISOString().split("T")[0],
        due_date: dueDate.toISOString().split("T")[0],
        currency: t.currency,
        items: t.items,
        notes: t.notes ?? null,
        tax_rate: t.tax_rate ?? 0,
        discount: t.discount ?? 0,
        subtotal: totals.subtotal,
        tax_amount: totals.tax,
        discount_amount: totals.discountAmt,
        total: totals.total,
        status: schedule.delivery_method === "email" ? "sent" : "draft",
        from_name: t.from_name,
        from_email: t.from_email ?? null,
        recurring_invoice_id: schedule.id,
      });

      if (insertError) throw new Error(`DB insert failed: ${insertError.message}`);

      // Send email if delivery_method = "email"
      if (schedule.delivery_method === "email") {
        if (!schedule.client_email) throw new Error(`No email for client "${schedule.client_name}"`);
        const html = buildEmailHTML(schedule, invoiceNumber, totals, dueDate.toISOString());
        const { error: emailError } = await resend.emails.send({
          from: process.env.RESEND_FROM_EMAIL,
          to: [schedule.client_email],
          subject: `Invoice ${invoiceNumber} from ${t.from_name}`,
          html,
        });
        if (emailError) throw new Error(`Email failed: ${emailError.message}`);
      }

      // Advance next_run_date
      const { error: updateError } = await supabase
        .from("recurring_invoices")
        .update({
          next_run_date: advanceDate(schedule.next_run_date, schedule.frequency),
          last_run_date: now.toISOString(),
        })
        .eq("id", schedule.id);

      if (updateError) throw new Error(`Schedule update failed: ${updateError.message}`);

      results.succeeded++;
    } catch (err) {
      results.failed++;
      const msg = err instanceof Error ? err.message : String(err);
      results.errors.push(`[${schedule.id}] ${schedule.client_name}: ${msg}`);
      console.error(`Recurring invoice error for ${schedule.id}:`, msg);
    }
  }

  console.log("Recurring run complete:", results);
  return Response.json(results);
}