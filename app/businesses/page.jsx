'use client';

import ProtectedRoute   from '@/components/ProtectedRoute';
import DashboardLayout  from '@/components/DashboardLayout';
import BusinessesPage   from '@/components/BusinessesPage';

export default function BusinessesRoute() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <BusinessesPage />
      </DashboardLayout>
    </ProtectedRoute>
  );
}