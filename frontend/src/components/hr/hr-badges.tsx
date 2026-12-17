import { cn } from "@/lib/cn";
import type {
  AttendanceStatus,
  LeaveStatus,
  LeaveTypeSummary,
} from "@/types/hr.types";

const ATTENDANCE_STYLES: Record<
  AttendanceStatus,
  { label: string; className: string }
> = {
  PRESENT: {
    label: "Present",
    className: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  },
  LATE: {
    label: "Late",
    className: "bg-orange-50 text-orange-700 ring-1 ring-orange-200",
  },
  HALF_DAY: {
    label: "Half Day",
    className: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  },
  ABSENT: {
    label: "Absent",
    className: "bg-red-50 text-red-700 ring-1 ring-red-200",
  },
  ON_LEAVE: {
    label: "On Leave",
    className: "bg-orange-50 text-accent-orange ring-1 ring-orange-200",
  },
  PENDING: {
    label: "Pending",
    className: "bg-slate-100 text-slate-700 ring-1 ring-slate-200",
  },
};

export function AttendanceStatusBadge({
  status,
}: {
  status: AttendanceStatus;
}) {
  const style = ATTENDANCE_STYLES[status];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        style.className
      )}
    >
      {style.label}
    </span>
  );
}

const LEAVE_STATUS_STYLES: Record<
  LeaveStatus,
  { label: string; className: string }
> = {
  PENDING: {
    label: "Pending",
    className: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  },
  APPROVED: {
    label: "Approved",
    className: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  },
  REJECTED: {
    label: "Rejected",
    className: "bg-red-50 text-red-700 ring-1 ring-red-200",
  },
  CANCELLED: {
    label: "Cancelled",
    className: "bg-stone-100 text-stone-600 ring-1 ring-stone-200",
  },
};

export function LeaveStatusBadge({ status }: { status: LeaveStatus }) {
  const style = LEAVE_STATUS_STYLES[status];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        style.className
      )}
    >
      {style.label}
    </span>
  );
}

export function LeaveTypeBadge({
  leaveType,
}: {
  leaveType: LeaveTypeSummary | string;
}) {
  const label =
    typeof leaveType === "string" ? leaveType : leaveType?.name ?? "Leave";
  return (
    <span className="inline-flex items-center rounded-md bg-stone-100 px-2 py-0.5 text-xs font-medium text-foreground ring-1 ring-stone-200/70">
      {label}
    </span>
  );
}
