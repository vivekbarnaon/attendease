"use client";

import { useState, type ReactNode } from "react";
import { AlertCircle } from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { EmployeeHeader } from "@/components/employee/EmployeeHeader";
import { EmployeeSidebar } from "@/components/employee/EmployeeSidebar";
import { useAuth } from "@/hooks/useAuth";

export function EmployeeShell({ children }: { children: ReactNode }) {
  const { user, logoutUser } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setLogoutError(null);
    setIsLoggingOut(true);

    try {
      await logoutUser();
    } catch (error) {
      setLogoutError(
        error instanceof Error
          ? error.message
          : "Failed to sign out. Please try again."
      );
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <ProtectedRoute allowedRoles={["EMPLOYEE"]}>
      <div className="flex min-h-screen bg-background text-foreground">
        <EmployeeSidebar
          isCollapsed={isCollapsed}
          onToggleCollapse={() => setIsCollapsed((prev) => !prev)}
          isMobileOpen={isMobileOpen}
          onCloseMobile={() => setIsMobileOpen(false)}
          onLogout={handleLogout}
          isLoggingOut={isLoggingOut}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <EmployeeHeader
            user={user}
            onOpenMobileMenu={() => setIsMobileOpen(true)}
            onLogout={handleLogout}
            isLoggingOut={isLoggingOut}
          />

          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl">
              {logoutError && (
                <div
                  role="alert"
                  className="mb-6 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{logoutError}</span>
                </div>
              )}
              {children}
            </div>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
