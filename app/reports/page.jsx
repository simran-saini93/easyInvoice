"use client";

import ProtectedRoute  from "@/components/ProtectedRoute";
import DashboardLayout from "@/components/DashboardLayout";
import ReportsPage from "@/components/ReportsPage";

export default function Page() {
  return (
     <ProtectedRoute>
      <DashboardLayout>
        <ReportsPage />;
      </DashboardLayout>
    </ProtectedRoute>
  );
}
