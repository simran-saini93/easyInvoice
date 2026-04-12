"use client";

import { use } from "react";
import ProtectedRoute   from "@/components/ProtectedRoute";
import DashboardLayout  from "@/components/DashboardLayout";
import InvoiceViewer    from "@/components/InvoiceViewer";

export default function InvoiceViewPage({ params }) {
  const { id } = use(params);
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <InvoiceViewer invoiceId={id} />
      </DashboardLayout>
    </ProtectedRoute>
  );
}