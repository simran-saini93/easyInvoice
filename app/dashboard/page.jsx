'use client';

import ProtectedRoute    from '@/components/ProtectedRoute';
import DashboardLayout   from '@/components/DashboardLayout';
import DashboardPage     from '@/components/DashboardPage';

export default function DashboardRoute() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <DashboardPage />
      </DashboardLayout>
    </ProtectedRoute>
  );
}