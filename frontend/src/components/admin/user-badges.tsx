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
  ADMIN: "bg-editorial-dark text-amber-300 ring-1 ring-editorial-dark",
  HR: "bg-orange-50 text-accent-orange ring-1 ring-orange-200",
  EMPLOYEE: "bg-stone-100 text-foreground ring-1 ring-stone-200",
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
