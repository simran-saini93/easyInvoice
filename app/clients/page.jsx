'use client';

import ProtectedRoute  from '@/components/ProtectedRoute';
import DashboardLayout from '@/components/DashboardLayout';
import ClientsPage     from '@/components/ClientsPage';

export default function ClientsRoute() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <ClientsPage />
      </DashboardLayout>
    </ProtectedRoute>
  );
}