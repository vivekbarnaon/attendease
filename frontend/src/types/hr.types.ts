import type { PaginationMeta } from "@/types/admin.types";
import type { AuthenticatedUser, DepartmentSummary, UserRole } from "@/types/auth.types";

export type AttendanceStatus =
  | "PRESENT"
  | "HALF_DAY"
  | "ABSENT"
  | "LATE"
  | "ON_LEAVE"
  | "PENDING";

export interface AttendancePolicy {
  id: string;
  key: string;
  timezone: string;
  workStartTime: string | null;
  workEndTime: string | null;
  gracePeriodMinutes: number;
  minFullDayMinutes: number | null;
  minHalfDayMinutes: number;
  breakMinutes: number;
  updatedAt: string;
}

export interface AttendanceAuditLogEntry {
  id: string;
  actorId: string | null;
  targetUserId: string | null;
  entityType: string;
  entityId: string | null;
  action: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  actor: {
    id: string;
    name: string;
    role: UserRole;
  } | null;
}

export interface AttendanceSummaryStats {
  totalStaff: number;
  presentCount: number;
  strictPresentCount: number;
  lateCount: number;
  halfDayCount: number;
  onLeaveCount: number;
  absentCount: number;
  pendingCount: number;
}

export interface AttendanceDepartmentSummary {
  id: string;
  name: string;
  totalEmployees: number;
  presentCount: number;
  lateCount: number;
  onLeaveCount: number;
  absentCount: number;
}
export type LeaveType = "ANNUAL" | "SICK" | "CASUAL";
export type LeaveStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface HrDashboardStats {
  totalEmployees: number;
  presentToday: number;
  absentToday: number;
  pendingLeaveRequests: number;
  employeesOnLeave: number;
}

export interface HrAttendanceUser {
  id: string;
  name: string;
  email: string;
  role?: UserRole;
  designation: string | null;
  department: DepartmentSummary | null;
}

export interface AttendanceRecord {
  id: string;
  userId: string;
  date: string;
  checkIn: string | null;
  checkOut: string | null;
  workingMinutes: number;
  status: AttendanceStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  user?: HrAttendanceUser;
}

export interface LeaveRequestRecord {
  id: string;
  userId: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  totalDays: number;
  reason: string;
  status: LeaveStatus;
  reviewedById: string | null;
  reviewedAt: string | null;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
  user?: HrAttendanceUser;
  reviewedBy?: {
    id: string;
    name: string;
    role: UserRole;
  } | null;
}

export interface HrDepartmentSummaryItem {
  id: string;
  name: string;
  employeeCount: number;
  activeCount: number;
  presentToday: number;
}

export interface AttendanceTrendPoint {
  date: string;
  presentCount: number;
  leaveCount: number;
}

export interface HrDashboardData {
  stats: HrDashboardStats;
  recentCheckIns: AttendanceRecord[];
  pendingLeaves: LeaveRequestRecord[];
  departmentSummary: HrDepartmentSummaryItem[];
  attendanceTrend: AttendanceTrendPoint[];
}

export interface HrEmployeesParams {
  search?: string;
  departmentId?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
}

export interface HrEmployeesData {
  employees: AuthenticatedUser[];
  departments: DepartmentSummary[];
  pagination: PaginationMeta;
}

export interface WorkforceAttendanceParams {
  date?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
  departmentId?: string;
  status?: AttendanceStatus;
  page?: number;
  limit?: number;
}

export interface WorkforceAttendanceData {
  summaryDate: string;
  policy: AttendancePolicy;
  summary: AttendanceSummaryStats;
  departmentSummary: AttendanceDepartmentSummary[];
  records: AttendanceRecord[];
  departments: DepartmentSummary[];
  pagination: PaginationMeta;
}

export interface MyAttendanceData {
  today: AttendanceRecord | null;
  policy?: AttendancePolicy;
  summary: {
    totalDays: number;
    totalWorkingMinutes: number;
  };
  records: AttendanceRecord[];
  pagination: PaginationMeta;
}

export interface MyTodayAttendanceData {
  todayDate: string;
  attendance: AttendanceRecord | null;
  policy: AttendancePolicy;
}

export interface AttendanceDetailData {
  attendance: AttendanceRecord;
  auditLogs: AttendanceAuditLogEntry[];
}

export interface UpdateAttendancePayload {
  checkIn?: string | null;
  checkOut?: string | null;
  status?: AttendanceStatus;
  notes: string;
}

export interface UpdateAttendancePolicyPayload {
  timezone?: string;
  workStartTime?: string | null;
  workEndTime?: string | null;
  gracePeriodMinutes?: number;
  minFullDayMinutes?: number | null;
  minHalfDayMinutes?: number;
  breakMinutes?: number;
}

export interface LeaveBalanceBucket {
  total: number;
  used: number;
  remaining: number;
}

export interface LeaveBalanceSummary {
  year: number;
  annual: LeaveBalanceBucket;
  sick: LeaveBalanceBucket;
  casual: LeaveBalanceBucket;
}

export interface MyLeavesData {
  balance: LeaveBalanceSummary;
  requests: LeaveRequestRecord[];
  pagination: PaginationMeta;
}

export interface WorkforceLeavesParams {
  status?: LeaveStatus;
  search?: string;
  page?: number;
  limit?: number;
}

export interface WorkforceLeavesData {
  requests: LeaveRequestRecord[];
  pagination: PaginationMeta;
}

export interface ApplyLeavePayload {
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  reason: string;
}

export interface ReviewLeavePayload {
  status: "APPROVED" | "REJECTED";
  rejectionReason?: string;
}
