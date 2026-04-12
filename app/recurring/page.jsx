"use client";

import ProtectedRoute      from "@/components/ProtectedRoute";
import DashboardLayout     from "@/components/DashboardLayout";
import RecurringInvoices   from "@/components/RecurringInvoices";

export default function RecurringPage() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <RecurringInvoices />
      </DashboardLayout>
    </ProtectedRoute>
  );
}