import type { AuthenticatedUser, UserRole } from "@/types/auth.types";
import { cn } from "@/lib/cn";

export function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

const ROLE_BADGE_STYLES: Record<UserRole, string> = {
  ADMIN: "bg-slate-900 text-white",
  HR: "bg-blue-50 text-primary ring-1 ring-blue-200",
  EMPLOYEE: "bg-slate-100 text-foreground ring-1 ring-slate-200",
};

export function RoleBadge({ role }: { role: UserRole }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
        ROLE_BADGE_STYLES[role]
      )}
    >
      {role}
    </span>
  );
}

export function UserStatusBadge({ user }: { user: AuthenticatedUser }) {
  if (!user.isEmailVerified) {
    return (
      <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-amber-200">
        Pending Invite
      </span>
    );
  }

  if (user.isActive) {
    return (
      <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">
        Active
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700 ring-1 ring-red-200">
      Inactive
    </span>
  );
}
