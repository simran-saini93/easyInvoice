/**
 * Excel Export
 * Export invoices and generate sales reports in Excel format
 */

import ExcelJS from "exceljs";
import { formatDateByLang } from "@/lib/utils";

// ============================================
// INVOICE LIST EXPORT
// ============================================

/**
 * Export invoices to Excel
 * @param {array} invoices - Array of invoice objects
 * @param {string} businessName - Business name for filename
 * @returns {Promise<void>}
 */
export async function exportInvoicesToExcel(invoices, businessName = "Business") {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("Invoices");

  // Set column widths and headers
  worksheet.columns = [
    { header: "Invoice #", key: "invoice_number", width: 15 },
    { header: "Date", key: "invoice_date", width: 12 },
    { header: "Due Date", key: "due_date", width: 12 },
    { header: "Client", key: "client_name", width: 25 },
    { header: "Status", key: "status", width: 12 },
    { header: "Subtotal", key: "subtotal", width: 12 },
    { header: "Tax", key: "tax_amount", width: 12 },
    { header: "Discount", key: "discount_amount", width: 12 },
    { header: "Total", key: "total", width: 15 },
    { header: "Currency", key: "currency", width: 10 },
  ];

  // Style header row
  worksheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  worksheet.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF2563EB" }, // Blue
  };
  worksheet.getRow(1).alignment = { vertical: "middle", horizontal: "center" };

  // Add data rows
  invoices.forEach((invoice) => {
    const row = worksheet.addRow({
      invoice_number: invoice.invoice_number,
      invoice_date: invoice.invoice_date,
      due_date: invoice.due_date || "N/A",
      client_name: invoice.client_name,
      status: invoice.status.toUpperCase(),
      subtotal: invoice.subtotal,
      tax_amount: invoice.tax_amount,
      discount_amount: invoice.discount_amount,
      total: invoice.total,
      currency: invoice.currency,
    });

    // Status color coding
    const statusCell = row.getCell("status");
    switch (invoice.status) {
      case "paid":
        statusCell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FF10B981" }, // Green
        };
        statusCell.font = { color: { argb: "FFFFFFFF" }, bold: true };
        break;
      case "sent":
        statusCell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FF3B82F6" }, // Blue
        };
        statusCell.font = { color: { argb: "FFFFFFFF" }, bold: true };
        break;
      case "overdue":
        statusCell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFEF4444" }, // Red
        };
        statusCell.font = { color: { argb: "FFFFFFFF" }, bold: true };
        break;
      case "draft":
        statusCell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FF94A3B8" }, // Gray
        };
        statusCell.font = { color: { argb: "FFFFFFFF" }, bold: true };
        break;
    }

    // Format currency columns
    ["subtotal", "tax_amount", "discount_amount", "total"].forEach((key) => {
      row.getCell(key).numFmt = "#,##0.00";
    });
  });

  // Add total row
  const totalRow = worksheet.addRow({
    invoice_number: "",
    invoice_date: "",
    due_date: "",
    client_name: "",
    status: "TOTAL",
    subtotal: { formula: `SUM(F2:F${invoices.length + 1})` },
    tax_amount: { formula: `SUM(G2:G${invoices.length + 1})` },
    discount_amount: { formula: `SUM(H2:H${invoices.length + 1})` },
    total: { formula: `SUM(I2:I${invoices.length + 1})` },
    currency: "",
  });

  totalRow.font = { bold: true };
  totalRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFF1F5F9" },
  };

  // Auto-filter
  worksheet.autoFilter = {
    from: "A1",
    to: "J1",
  };

  // Download file
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  downloadFile(blob, `${businessName}_Invoices_${new Date().toISOString().split("T")[0]}.xlsx`);
}

// ============================================
// SALES REPORT EXPORT
// ============================================

/**
 * Generate comprehensive sales report in Excel
 * @param {array} invoices - Array of invoice objects
 * @param {string} businessName - Business name
 * @param {object} dateRange - { start: Date, end: Date }
 * @returns {Promise<void>}
 */
export async function exportSalesReport(invoices, businessName = "Business", dateRange = null) {
  const workbook = new ExcelJS.Workbook();

  // ============================================
  // SHEET 1: SUMMARY
  // ============================================
  const summarySheet = workbook.addWorksheet("Summary");

  // Title
  summarySheet.mergeCells("A1:D1");
  summarySheet.getCell("A1").value = "Sales Report Summary";
  summarySheet.getCell("A1").font = { size: 16, bold: true };
  summarySheet.getCell("A1").alignment = { horizontal: "center" };

  // Business & Date Range
  summarySheet.getCell("A3").value = "Business:";
  summarySheet.getCell("B3").value = businessName;
  summarySheet.getCell("B3").font = { bold: true };

  if (dateRange) {
    summarySheet.getCell("A4").value = "Period:";
    summarySheet.getCell("B4").value = `${dateRange.start} to ${dateRange.end}`;
  }

  // Calculate metrics
  const totalInvoices = invoices.length;
  const paidInvoices = invoices.filter((i) => i.status === "paid");
  const totalRevenue = paidInvoices.reduce((sum, i) => sum + i.total, 0);
  const pendingAmount = invoices
    .filter((i) => i.status === "sent" || i.status === "overdue")
    .reduce((sum, i) => sum + i.total, 0);
  const overdueAmount = invoices
    .filter((i) => i.status === "overdue")
    .reduce((sum, i) => sum + i.total, 0);

  // Metrics table
  summarySheet.getCell("A6").value = "Metric";
  summarySheet.getCell("B6").value = "Value";
  summarySheet.getRow(6).font = { bold: true };
  summarySheet.getRow(6).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF2563EB" },
  };
  summarySheet.getRow(6).font.color = { argb: "FFFFFFFF" };

  const metrics = [
    ["Total Invoices", totalInvoices],
    ["Paid Invoices", paidInvoices.length],
    ["Draft Invoices", invoices.filter((i) => i.status === "draft").length],
    ["Sent Invoices", invoices.filter((i) => i.status === "sent").length],
    ["Overdue Invoices", invoices.filter((i) => i.status === "overdue").length],
    ["", ""],
    ["Total Revenue (Paid)", `$${totalRevenue.toFixed(2)}`],
    ["Pending Amount", `$${pendingAmount.toFixed(2)}`],
    ["Overdue Amount", `$${overdueAmount.toFixed(2)}`],
    ["Average Invoice Value", `$${(totalRevenue / (paidInvoices.length || 1)).toFixed(2)}`],
  ];

  metrics.forEach((metric, index) => {
    const row = summarySheet.addRow(metric);
    if (metric[0] === "") {
      // Empty row for spacing
      return;
    }
    if (index >= 6) {
      // Revenue rows - bold and colored
      row.font = { bold: true };
      row.getCell(2).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFF0FDF4" },
      };
    }
  });

  summarySheet.columns = [
    { width: 25 },
    { width: 20 },
  ];

  // ============================================
  // SHEET 2: DETAILED INVOICES
  // ============================================
  const detailsSheet = workbook.addWorksheet("Invoice Details");

  detailsSheet.columns = [
    { header: "Invoice #", key: "invoice_number", width: 15 },
    { header: "Date", key: "invoice_date", width: 12 },
    { header: "Client", key: "client_name", width: 25 },
    { header: "Client Email", key: "client_email", width: 25 },
    { header: "Status", key: "status", width: 12 },
    { header: "Subtotal", key: "subtotal", width: 12 },
    { header: "Tax Rate", key: "tax_rate", width: 10 },
    { header: "Tax Amount", key: "tax_amount", width: 12 },
    { header: "Discount", key: "discount_amount", width: 12 },
    { header: "Total", key: "total", width: 15 },
    { header: "Notes", key: "notes", width: 30 },
  ];

  // Style header
  detailsSheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  detailsSheet.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF2563EB" },
  };

  // Add invoice data
  invoices.forEach((invoice) => {
    detailsSheet.addRow({
      invoice_number: invoice.invoice_number,
      invoice_date: invoice.invoice_date,
      client_name: invoice.client_name,
      client_email: invoice.client_email || "N/A",
      status: invoice.status.toUpperCase(),
      subtotal: invoice.subtotal,
      tax_rate: `${invoice.tax_rate}%`,
      tax_amount: invoice.tax_amount,
      discount_amount: invoice.discount_amount,
      total: invoice.total,
      notes: invoice.notes || "",
    });
  });

  // ============================================
  // SHEET 3: CLIENT BREAKDOWN
  // ============================================
  const clientSheet = workbook.addWorksheet("By Client");

  // Group invoices by client
  const clientStats = {};
  invoices.forEach((invoice) => {
    if (!clientStats[invoice.client_name]) {
      clientStats[invoice.client_name] = {
        invoices: 0,
        total: 0,
        paid: 0,
        pending: 0,
      };
    }
    clientStats[invoice.client_name].invoices++;
    clientStats[invoice.client_name].total += invoice.total;
    if (invoice.status === "paid") {
      clientStats[invoice.client_name].paid += invoice.total;
    } else if (invoice.status === "sent" || invoice.status === "overdue") {
      clientStats[invoice.client_name].pending += invoice.total;
    }
  });

  clientSheet.columns = [
    { header: "Client", key: "client", width: 30 },
    { header: "# Invoices", key: "count", width: 12 },
    { header: "Total Billed", key: "total", width: 15 },
    { header: "Paid", key: "paid", width: 15 },
    { header: "Pending", key: "pending", width: 15 },
  ];

  clientSheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  clientSheet.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF2563EB" },
  };

  Object.entries(clientStats)
    .sort(([, a], [, b]) => b.total - a.total)
    .forEach(([client, stats]) => {
      const row = clientSheet.addRow({
        client: client,
        count: stats.invoices,
        total: stats.total,
        paid: stats.paid,
        pending: stats.pending,
      });
      ["total", "paid", "pending"].forEach((key) => {
        row.getCell(key).numFmt = "$#,##0.00";
      });
    });

  // ============================================
  // SHEET 4: MONTHLY BREAKDOWN
  // ============================================
  const monthlySheet = workbook.addWorksheet("By Month");

  // Group by month
  const monthlyStats = {};
  invoices.forEach((invoice) => {
    const month = invoice.invoice_date.substring(0, 7); // YYYY-MM
    if (!monthlyStats[month]) {
      monthlyStats[month] = {
        invoices: 0,
        revenue: 0,
        pending: 0,
      };
    }
    monthlyStats[month].invoices++;
    if (invoice.status === "paid") {
      monthlyStats[month].revenue += invoice.total;
    } else if (invoice.status === "sent" || invoice.status === "overdue") {
      monthlyStats[month].pending += invoice.total;
    }
  });

  monthlySheet.columns = [
    { header: "Month", key: "month", width: 15 },
    { header: "# Invoices", key: "count", width: 12 },
    { header: "Revenue", key: "revenue", width: 15 },
    { header: "Pending", key: "pending", width: 15 },
  ];

  monthlySheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  monthlySheet.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF2563EB" },
  };

  Object.entries(monthlyStats)
    .sort(([a], [b]) => a.localeCompare(b))
    .forEach(([month, stats]) => {
      const row = monthlySheet.addRow({
        month: month,
        count: stats.invoices,
        revenue: stats.revenue,
        pending: stats.pending,
      });
      ["revenue", "pending"].forEach((key) => {
        row.getCell(key).numFmt = "$#,##0.00";
      });
    });

  // Download file
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  downloadFile(
    blob,
    `${businessName}_Sales_Report_${new Date().toISOString().split("T")[0]}.xlsx`
  );
}

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Download file to user's device
 * @param {Blob} blob - File blob
 * @param {string} filename - Filename
 */
function downloadFile(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}