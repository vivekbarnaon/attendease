import type { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { PendingDashboardShell } from "@/components/auth/PendingDashboardShell";

export const metadata: Metadata = {
  title: "HR Workspace",
};

export default function HrPlaceholderPage() {
  return (
    <ProtectedRoute allowedRoles={["HR"]}>
      <PendingDashboardShell
        title="HR Workspace — Pending Dashboard Implementation"
        description="Your HR session is authenticated and role-verified via the backend. Full HR Dashboard modules (employee attendance, leave approvals, and personal attendance) will be built in upcoming steps."
      />
    </ProtectedRoute>
  );
}
