import { AdminShell } from "@/components/admin/AdminShell";
import { NotificationCenterWorkspace } from "@/components/shared/NotificationCenterWorkspace";

export default function AdminNotificationsPage() {
  return (
    <AdminShell>
      <NotificationCenterWorkspace />
    </AdminShell>
  );
}
