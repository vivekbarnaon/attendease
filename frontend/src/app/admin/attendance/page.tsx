import { AdminShell } from "@/components/admin/AdminShell";
import { WorkforceAttendanceWorkspace } from "@/components/attendance/WorkforceAttendanceWorkspace";

export default function AdminAttendancePage() {
  return (
    <AdminShell>
      <WorkforceAttendanceWorkspace roleMode="ADMIN" />
    </AdminShell>
  );
}
