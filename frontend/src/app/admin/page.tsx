import type { Metadata } from "next";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { PendingDashboardShell } from "@/components/auth/PendingDashboardShell";

export const metadata: Metadata = {
  title: "Admin Workspace",
};

export default function AdminPlaceholderPage() {
  return (
    <ProtectedRoute allowedRoles={["ADMIN"]}>
      <PendingDashboardShell
        title="Admin Workspace — Pending Dashboard Implementation"
        description="Your Admin session is authenticated and role-verified via the backend. Full Admin Dashboard modules (user provisioning, departments, and audit logs) will be built in upcoming steps."
      />
    </ProtectedRoute>
  );
}
