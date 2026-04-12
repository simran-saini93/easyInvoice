import ProtectedRoute   from '@/components/ProtectedRoute';
import DashboardLayout from "@/components/DashboardLayout";
import ServicesPage    from "@/components/ServicesPage";

export default function Page() {
  return (
    <ProtectedRoute>
        <DashboardLayout>
            <ServicesPage />
        </DashboardLayout>
    </ProtectedRoute>
  );
}