"use client";

import ProtectedRoute  from "@/components/ProtectedRoute";
import DashboardLayout from "@/components/DashboardLayout";
import InvoiceApp      from "@/components/InvoiceApp";

export default function NewInvoicePage() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <InvoiceApp />
      </DashboardLayout>
    </ProtectedRoute>
  );
}