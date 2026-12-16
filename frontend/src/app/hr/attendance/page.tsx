import { WorkforceAttendanceWorkspace } from "@/components/attendance/WorkforceAttendanceWorkspace";
import { HrShell } from "@/components/hr/HrShell";

export default function HrAttendancePage() {
  return (
    <HrShell>
      <WorkforceAttendanceWorkspace roleMode="HR" />
    </HrShell>
  );
}
