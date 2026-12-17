import { HrShell } from "@/components/hr/HrShell";
import { ReportsWorkspace } from "@/components/reports/ReportsWorkspace";

export default function HrReportsPage() {
  return (
    <HrShell>
      <ReportsWorkspace roleMode="HR" />
    </HrShell>
  );
}
