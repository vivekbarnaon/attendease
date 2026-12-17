import { AdminShell } from "@/components/admin/AdminShell";
import { WorkforceLeaveWorkspace } from "@/components/leave/WorkforceLeaveWorkspace";

export default function AdminLeavesPage() {
  return (
    <AdminShell>
      <WorkforceLeaveWorkspace roleMode="ADMIN" />
    </AdminShell>
  );
}
