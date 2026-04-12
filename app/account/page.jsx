'use client';

import ProtectedRoute  from '@/components/ProtectedRoute';
import DashboardLayout from '@/components/DashboardLayout';
import AccountPage     from '@/components/AccountPage';

export default function AccountRoute() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <AccountPage />
      </DashboardLayout>
    </ProtectedRoute>
  );
}