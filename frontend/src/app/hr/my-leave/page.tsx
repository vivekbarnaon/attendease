import { HrShell } from "@/components/hr/HrShell";
import { PersonalLeaveWorkspace } from "@/components/leave/PersonalLeaveWorkspace";

export default function HrMyLeavePage() {
  return (
    <HrShell>
      <PersonalLeaveWorkspace subtitle="Same leave policy applies as all employees" />
    </HrShell>
  );
}
