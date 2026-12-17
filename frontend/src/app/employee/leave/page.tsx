import { EmployeeShell } from "@/components/employee/EmployeeShell";
import { PersonalLeaveWorkspace } from "@/components/leave/PersonalLeaveWorkspace";

export default function EmployeeLeavePage() {
  return (
    <EmployeeShell>
      <PersonalLeaveWorkspace />
    </EmployeeShell>
  );
}
