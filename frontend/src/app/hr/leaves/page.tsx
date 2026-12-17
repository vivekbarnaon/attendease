import { HrShell } from "@/components/hr/HrShell";
import { WorkforceLeaveWorkspace } from "@/components/leave/WorkforceLeaveWorkspace";

export default function HrLeavesPage() {
  return (
    <HrShell>
      <WorkforceLeaveWorkspace roleMode="HR" />
    </HrShell>
  );
}
