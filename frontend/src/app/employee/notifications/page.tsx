import { EmployeeShell } from "@/components/employee/EmployeeShell";
import { NotificationCenterWorkspace } from "@/components/shared/NotificationCenterWorkspace";

export default function EmployeeNotificationsPage() {
  return (
    <EmployeeShell>
      <NotificationCenterWorkspace />
    </EmployeeShell>
  );
}
