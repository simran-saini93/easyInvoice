"use client";

import ProtectedRoute  from "@/components/ProtectedRoute";
import DashboardLayout from "@/components/DashboardLayout";
import InvoicesList    from "@/components/InvoicesList";

export default function InvoicesPage() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <InvoicesList />
      </DashboardLayout>
    </ProtectedRoute>
  );
}