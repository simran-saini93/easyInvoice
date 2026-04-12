// ─── Invoice HTML Template ────────────────────────────────────────────────────
// Mirrors the A4Preview.jsx component exactly, using inline styles.
// Sent to /api/generate-pdf which renders it with Puppeteer Chromium.

export async function buildInvoiceHTML(invoiceData, currency = "$", lang = "en") {

  const fmt = (d) => {
    if (!d) return "";
    try {
      return new Date(d).toLocaleDateString("en-GB", {
        day: "numeric", month: "short", year: "numeric",
      });
    } catch { return String(d); }
  };

  const esc = (v) =>
    String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  // Rich text content — already HTML from the editor, render as-is
  // Strip only truly dangerous tags (script/iframe) but keep formatting tags
  const safeRichText = (v) => {
    if (!v) return "";
    return String(v)
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<iframe[\s\S]*?<\/iframe>/gi, "");
  };

  // ── Custom field chips ────────────────────────────────────────────────────
  const renderChips = (fields = []) => {
    const valid = (fields || []).filter((f) => f.label?.trim() && f.value?.trim());
    if (!valid.length) return "";
    return `
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">
        ${valid.map((f) => `
          <span style="display:inline-flex;align-items:center;gap:4px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:2px 8px;font-size:11px;">
            <span style="color:#94a3b8;font-weight:600;">${esc(f.label)}:</span>
            ${f.type === "url"
              ? `<a href="${esc(f.value.startsWith("http") ? f.value : "https://" + f.value)}" style="color:#3b82f6;font-weight:600;">${esc(f.value)}</a>`
              : `<span style="color:#334155;font-weight:600;">${esc(f.value)}</span>`
            }
          </span>`).join("")}
      </div>`;
  };

  // ── Logo ──────────────────────────────────────────────────────────────────
  let logoHTML = "";
  if (invoiceData.logo?.type === "image" && invoiceData.logo?.image) {
    try {
      const res  = await fetch(invoiceData.logo.image);
      const buf  = await res.arrayBuffer();
      const b64  = Buffer.from(buf).toString("base64");
      const mime = res.headers.get("content-type") || "image/png";
      logoHTML = `<img src="data:${mime};base64,${b64}" alt="Company Logo" style="height:56px;object-fit:contain;" />`;
    } catch {
      logoHTML = `<img src="${esc(invoiceData.logo.image)}" alt="Company Logo" style="height:56px;object-fit:contain;" />`;
    }
  } else if (invoiceData.logo?.type === "text" && invoiceData.logo?.text) {
    logoHTML = `<h1 style="font-size:28px;font-weight:700;color:#0f172a;letter-spacing:-0.5px;margin:0;">${esc(invoiceData.logo.text)}</h1>`;
  }

  // ── Items ─────────────────────────────────────────────────────────────────
  const itemRows = invoiceData.items.map((item) => `
    <tr style="border-bottom:1px solid #f8fafc;">
      <td style="padding:13px 8px;font-size:13px;font-weight:600;color:#1e293b;">${esc(item.description)}</td>
      <td style="padding:13px 8px;font-size:12.5px;color:#475569;text-align:center;">${esc(item.quantity)}</td>
      <td style="padding:13px 8px;font-size:12.5px;color:#475569;text-align:right;">${esc(currency)}${Number(item.rate).toFixed(2)}</td>
      <td style="padding:13px 8px;font-size:12.5px;font-weight:500;color:#1e293b;text-align:right;">${esc(currency)}${(Number(item.quantity) * Number(item.rate)).toFixed(2)}</td>
    </tr>`).join("");

  // ── Totals ────────────────────────────────────────────────────────────────
  const subtotal = invoiceData.items.reduce(
    (s, i) => s + Number(i.quantity) * Number(i.rate), 0
  );
  const taxRate  = Number(invoiceData.taxRate      || 0);
  const discRate = Number(invoiceData.discountRate || 0);
  const taxAmt   = subtotal * (taxRate  / 100);
  const discAmt  = subtotal * (discRate / 100);
  const total    = subtotal + taxAmt - discAmt;

  const totalsColHTML = `
    <div style="display:flex;justify-content:space-between;font-size:13px;padding:7px 0;border-bottom:1px dashed #e8edf5;">
      <span style="color:#64748b;">Subtotal</span>
      <span style="color:#334155;">${esc(currency)}${subtotal.toFixed(2)}</span>
    </div>
    ${taxRate > 0 ? `
    <div style="display:flex;justify-content:space-between;font-size:13px;padding:7px 0;border-bottom:1px dashed #e8edf5;">
      <span style="color:#64748b;">Tax (${taxRate}%)</span>
      <span style="font-size:12.5px;color:#334155;">${esc(currency)}${taxAmt.toFixed(2)}</span>
    </div>` : ""}
    ${discRate > 0 ? `
    <div style="display:flex;justify-content:space-between;font-size:13px;padding:7px 0;border-bottom:1px dashed #e8edf5;">
      <span style="color:#64748b;">Discount (${discRate}%)</span>
      <span style="font-size:12.5px;color:#ef4444;">-${esc(currency)}${discAmt.toFixed(2)}</span>
    </div>` : ""}
    <div style="margin-top:14px;padding:13px 16px;background:#155dfc;border-radius:8px;display:flex;justify-content:space-between;align-items:center;">
      <span style="font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:rgba(255,255,255,.55);">Total Due</span>
      <span style="font-size:20px;font-weight:500;color:#fff;letter-spacing:-0.5px;">${esc(currency)}${total.toFixed(2)}</span>
    </div>`;

  // ── Notes & Terms (rich text — rendered as HTML, not escaped) ─────────────
  const hasNotesTerms = !!(invoiceData.notes || invoiceData.terms);
  const notesColHTML = hasNotesTerms ? `
    ${invoiceData.notes ? `
    <div style="margin-bottom:${invoiceData.terms ? "16px" : "0"};">
      <h4 style="font-size:9.5px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.14em;margin:0 0 7px;">Notes</h4>
      <div style="font-size:12.5px;color:#64748b;line-height:1.7;">${safeRichText(invoiceData.notes)}</div>
    </div>
    ${invoiceData.terms ? '<div style="height:1px;background:#f1f5f9;margin-bottom:16px;"></div>' : ""}` : ""}
    ${invoiceData.terms ? `
    <div>
      <h4 style="font-size:9.5px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.14em;margin:0 0 7px;">Terms &amp; Conditions</h4>
      <div style="font-size:12.5px;color:#64748b;line-height:1.7;">${safeRichText(invoiceData.terms)}</div>
    </div>` : ""}` : "";

  const footerHTML = `
    <div style="position:absolute;bottom:0;left:0;right:0;padding:13px 48px;background:#f8fafc;border-top:1px solid #e2e8f0;display:flex;justify-content:space-between;align-items:center;">
      <p style="font-size:11.5px;color:#94a3b8;margin:0;">${esc(invoiceData.footer || "Thank you for your business!")}</p>
      <span style="font-size:9.5px;color:#cbd5e1;letter-spacing:.08em;">${esc(invoiceData.invoiceNumber)}</span>
    </div>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Helvetica Neue', Arial, sans-serif;
      background: #fff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    table { border-collapse: collapse; width: 100%; }
    /* Rich text editor output */
    ol { list-style: decimal; padding-left: 20px; margin: 4px 0; }
    ul { list-style: disc; padding-left: 20px; margin: 4px 0; }
    li { margin: 2px 0; }
    strong, b { font-weight: 700; }
    em, i { font-style: italic; }
    p { margin: 2px 0; }
    u { text-decoration: underline; }
  </style>
</head>
<body>

<div style="width:794px;min-height:1123px;background:#fff;color:#1e293b;font-size:14px;line-height:1.5;box-shadow:0 25px 50px rgba(0,0,0,.15);border-radius:4px;overflow:hidden;position:relative;padding-bottom:44px;">

  <!-- HEADER -->
  <div style="padding:40px 48px 32px;border-bottom:1px solid #f1f5f9;display:flex;justify-content:space-between;align-items:flex-start;">
    <div>
      <div style="margin-bottom:16px;">${logoHTML}</div>
      <div style="font-size:12.5px;color:#64748b;line-height:1.7;">
        <div style="font-weight:600;color:#334155;margin-bottom:2px;">${esc(invoiceData.from?.name || "")}</div>
        <div>${[invoiceData.from?.email, invoiceData.from?.phone, invoiceData.from?.address].filter(Boolean).map(v => esc(v)).join('<span style="margin:0 8px;color:#94a3b8;font-size:16px;line-height:1;">·</span>')}</div>
      </div>
      ${renderChips(invoiceData.from?.customFields)}
    </div>
    <div style="text-align:right;">
      <div style="font-size:42px;font-weight:200;color:#e2e8f0;letter-spacing:6px;text-transform:uppercase;margin-bottom:14px;">Invoice</div>
      <div style="display:flex;flex-direction:column;gap:5px;">
        <div style="display:flex;justify-content:flex-end;gap:20px;align-items:baseline;">
          <span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:#94a3b8;">Invoice #</span>
          <span style="font-size:13px;font-weight:700;color:#2563eb;">${esc(invoiceData.invoiceNumber)}</span>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:20px;align-items:baseline;">
          <span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:#94a3b8;">Date</span>
          <span style="font-size:13px;font-weight:500;color:#334155;">${fmt(invoiceData.date)}</span>
        </div>
        ${invoiceData.showDueDate && invoiceData.dueDate ? `
        <div style="display:flex;justify-content:flex-end;gap:20px;align-items:baseline;">
          <span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:#94a3b8;">Due Date</span>
          <span style="font-size:13px;font-weight:500;color:#334155;">${fmt(invoiceData.dueDate)}</span>
        </div>` : ""}
      </div>
    </div>
  </div>

  <!-- BILL TO -->
  <div style="padding:24px 48px;border-bottom:1px solid #f1f5f9;background:#fafbfd;">
    <div style="font-size:9.5px;font-weight:700;text-transform:uppercase;letter-spacing:.14em;color:#94a3b8;margin-bottom:8px;">Bill To</div>
    <div style="font-size:18px;font-weight:700;color:#0f172a;margin-bottom:3px;">${esc(invoiceData.to?.name || "Client Name")}</div>
    <div style="font-size:12.5px;color:#64748b;line-height:1.7;">
      ${invoiceData.to?.businessName ? `<div style="font-weight:500;color:#334155;">${esc(invoiceData.to.businessName)}</div>` : ""}
      ${invoiceData.to?.customerId   ? `<div><span style="display:inline-block;background:#f1f5f9;color:#64748b;font-size:11px;font-weight:700;padding:2px 8px;border-radius:6px;">ID: ${esc(invoiceData.to.customerId)}</span></div>` : ""}
      <div>${[invoiceData.to?.email, invoiceData.to?.phone, invoiceData.to?.address].filter(Boolean).map(v => esc(v)).join('<span style="margin:0 8px;color:#94a3b8;font-size:16px;line-height:1;">·</span>')}</div>
    </div>
    ${renderChips(invoiceData.to?.customFields)}
  </div>

  <!-- ITEMS TABLE -->
  <div style="padding:0 48px;">
    <table>
      <thead>
        <tr style="border-bottom:2px solid #e2e8f0;">
          <th style="padding:12px 8px;text-align:left;font-size:10px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:.1em;width:46%;">Description</th>
          <th style="padding:12px 8px;text-align:center;font-size:10px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:.1em;width:10%;">Qty</th>
          <th style="padding:12px 8px;text-align:right;font-size:10px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:.1em;width:20%;">Rate</th>
          <th style="padding:12px 8px;text-align:right;font-size:10px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:.1em;width:24%;">Amount</th>
        </tr>
      </thead>
      <tbody>${itemRows}</tbody>
    </table>
  </div>

  <!-- BOTTOM: Notes left + Totals right -->
  <div style="display:grid;grid-template-columns:1fr 1fr;border-top:1px solid #f1f5f9;border-bottom:1px solid #f1f5f9;">
    <div style="padding:28px 40px;border-right:1px solid #f1f5f9;">
      ${notesColHTML}
    </div>
    <div style="padding:28px 40px;background:#fafbfd;">
      ${totalsColHTML}
    </div>
  </div>

  <!-- FOOTER -->
  ${footerHTML}

</div>

</body>
</html>`;
}
