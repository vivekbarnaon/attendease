import { AdminShell } from "@/components/admin/AdminShell";
import { ReportsWorkspace } from "@/components/reports/ReportsWorkspace";

export default function AdminReportsPage() {
  return (
    <AdminShell>
      <ReportsWorkspace roleMode="ADMIN" />
    </AdminShell>
  );
}
