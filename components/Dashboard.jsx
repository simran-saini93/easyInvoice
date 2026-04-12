"use client";

import React, { useEffect, useState } from "react";
import {
  FileText,
  Download,
  Eye,
  Trash2,
  DollarSign,
  Clock,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  Calendar,
} from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { getInvoices, getInvoiceStats, deleteInvoice } from "@/lib/operations/invoiceOperations";
import { exportInvoicesToExcel, exportSalesReport } from "@/lib/generators/excelExport";
import { formatDateByLang } from "@/lib/utils";
import TopNav from "@/components/nav/TopNav";

export default function Dashboard() {
  const business = useAuthStore((s) => s.business);
  const [invoices, setInvoices] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    let isMounted = true;

    const loadDashboardData = async () => {
      if (!business) return;

      setLoading(true);

      try {
        const invoicesResult = await getInvoices(business.id, {
          status: filter === "all" ? null : filter,
          limit: 100,
        });

        if (isMounted && invoicesResult.success) {
          setInvoices(invoicesResult.data);
        }

        const statsResult = await getInvoiceStats(business.id);
        if (isMounted && statsResult.success) {
          setStats(statsResult.data);
        }
      } catch (error) {
        console.error("Dashboard load error:", error);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadDashboardData();

    return () => {
      isMounted = false;
    };
  }, [business, filter]);

  const handleDelete = async (invoiceId) => {
    if (!confirm("Are you sure you want to cancel this invoice?")) return;

    const result = await deleteInvoice(invoiceId);
    if (result.success) {
      const invoicesResult = await getInvoices(business.id, {
        status: filter === "all" ? null : filter,
        limit: 100,
      });
      if (invoicesResult.success) {
        setInvoices(invoicesResult.data);
      }

      const statsResult = await getInvoiceStats(business.id);
      if (statsResult.success) {
        setStats(statsResult.data);
      }
    }
  };

  const handleExportInvoices = async () => {
    await exportInvoicesToExcel(invoices, business.name);
  };

  const handleExportReport = async () => {
    await exportSalesReport(invoices, business.name);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        <TopNav />
        <div className="flex items-center justify-center min-h-[calc(100vh-65px)]">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-slate-600 dark:text-slate-400">Loading dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">

      {/* TopNav */}
      <TopNav />

      {/* Page Content */}
      <div className="max-w-7xl mx-auto p-6 space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Dashboard</h1>
            <p className="text-slate-600 dark:text-slate-400 mt-1">
              Welcome back, {business?.name}
            </p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={handleExportInvoices}
              className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors text-slate-700 dark:text-slate-200 font-medium"
            >
              <Download size={18} />
              Export Invoices
            </button>
            <button
              onClick={handleExportReport}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              <FileText size={18} />
              Sales Report
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg">
                  <DollarSign className="text-green-600 dark:text-green-400" size={24} />
                </div>
                <span className="text-xs font-semibold text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/30 px-2 py-1 rounded">
                  PAID
                </span>
              </div>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
                ${stats.total_revenue.toFixed(2)}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Total Revenue ({stats.paid} invoices)
              </p>
            </div>

            <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                  <Clock className="text-blue-600 dark:text-blue-400" size={24} />
                </div>
                <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/30 px-2 py-1 rounded">
                  PENDING
                </span>
              </div>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
                ${stats.pending_amount.toFixed(2)}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Awaiting Payment ({stats.sent} sent)
              </p>
            </div>

            <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-slate-100 dark:bg-slate-900/30 rounded-lg">
                  <FileText className="text-slate-600 dark:text-slate-400" size={24} />
                </div>
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-900/30 px-2 py-1 rounded">
                  DRAFT
                </span>
              </div>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{stats.draft}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Draft Invoices</p>
            </div>

            <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-lg">
                  <AlertCircle className="text-red-600 dark:text-red-400" size={24} />
                </div>
                <span className="text-xs font-semibold text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/30 px-2 py-1 rounded">
                  OVERDUE
                </span>
              </div>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{stats.overdue}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Overdue Invoices</p>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="flex gap-2 border-b border-slate-200 dark:border-slate-700 overflow-x-auto">
          {[
            { key: "all", label: "All" },
            { key: "draft", label: "Draft" },
            { key: "sent", label: "Sent" },
            { key: "paid", label: "Paid" },
            { key: "overdue", label: "Overdue" },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              className={[
                "px-4 py-2 font-semibold text-sm transition-colors border-b-2 whitespace-nowrap",
                filter === tab.key
                  ? "border-blue-600 text-blue-600 dark:text-blue-400"
                  : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white",
              ].join(" ")}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Invoice Table */}
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                    Invoice #
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                    Client
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {invoices.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-6 py-12 text-center text-slate-500 dark:text-slate-400">
                      <FileText className="mx-auto mb-4 text-slate-400" size={48} />
                      <p className="text-lg font-medium mb-1">No invoices found</p>
                      <p className="text-sm">Create your first invoice to get started!</p>
                    </td>
                  </tr>
                ) : (
                  invoices.map((invoice) => (
                    <tr
                      key={invoice.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors"
                    >
                      <td className="px-6 py-4 text-sm font-mono font-semibold text-slate-900 dark:text-white">
                        {invoice.invoice_number}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-700 dark:text-slate-300">
                        {invoice.client_name}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-400">
                        {formatDateByLang(invoice.invoice_date, "en")}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={[
                            "inline-flex px-3 py-1 text-xs font-bold rounded-full",
                            invoice.status === "paid"
                              ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                              : invoice.status === "sent"
                              ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                              : invoice.status === "overdue"
                              ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                              : "bg-slate-100 text-slate-700 dark:bg-slate-900/30 dark:text-slate-400",
                          ].join(" ")}
                        >
                          {invoice.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm font-semibold text-right text-slate-900 dark:text-white">
                        {invoice.currency}
                        {invoice.total.toFixed(2)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => window.open(`/invoice/${invoice.id}`, "_blank")}
                            className="p-2 text-slate-600 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 transition-colors"
                            title="View"
                          >
                            <Eye size={18} />
                          </button>
                          <button
                            onClick={() => handleDelete(invoice.id)}
                            className="p-2 text-slate-600 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 transition-colors"
                            title="Delete"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination Info */}
        {invoices.length > 0 && (
          <div className="text-center text-sm text-slate-600 dark:text-slate-400">
            Showing {invoices.length} invoice{invoices.length !== 1 ? "s" : ""}
          </div>
        )}

      </div>
    </div>
  );
}