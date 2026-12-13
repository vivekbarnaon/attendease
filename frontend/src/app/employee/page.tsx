import type { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { PendingDashboardShell } from "@/components/auth/PendingDashboardShell";

export const metadata: Metadata = {
  title: "Employee Workspace",
};

export default function EmployeePlaceholderPage() {
  return (
    <ProtectedRoute allowedRoles={["EMPLOYEE"]}>
      <PendingDashboardShell
        title="Employee Workspace — Pending Dashboard Implementation"
        description="Your Employee session is authenticated and role-verified via the backend. Full Employee Dashboard modules (check-in/out, working hours, and leave requests) will be built in upcoming steps."
      />
    </ProtectedRoute>
  );
}
