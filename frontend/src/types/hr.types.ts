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
  expectedDailyMinutes: number | null;
  minFullDayMinutes: number | null;
  minHalfDayMinutes: number;
  breakMinutes: number;
  weeklyWorkingDays: number[];
  allowOvernightShifts: boolean;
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
export type LeaveStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";

export interface LeaveTypeConfig {
  id: string;
  code: string;
  name: string;
  description: string | null;
  defaultAllocation: number;
  allowNegativeBalance: boolean;
  isActive: boolean;
}

export interface LeaveTypeSummary {
  id: string;
  code: string;
  name: string;
}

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
  leaveTypeId: string;
  leaveType: LeaveTypeSummary;
  startDate: string;
  endDate: string;
  totalDays: number;
  reason: string;
  status: LeaveStatus;
  reviewedById: string | null;
  reviewedAt: string | null;
  rejectionReason: string | null;
  cancelledAt?: string | null;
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
  expectedDailyMinutes?: number | null;
  minFullDayMinutes?: number | null;
  minHalfDayMinutes?: number;
  breakMinutes?: number;
  weeklyWorkingDays?: number[];
  allowOvernightShifts?: boolean;
}

export interface LeaveBalanceItem {
  id: string;
  userId: string;
  leaveTypeId: string;
  year: number;
  allocatedDays: number;
  usedDays: number;
  remainingDays: number;
  leaveType: LeaveTypeConfig;
}

export interface MyLeavesSummary {
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  cancelledCount: number;
}

export interface MyLeavesData {
  year: number;
  balances: LeaveBalanceItem[];
  summary: MyLeavesSummary;
  requests: LeaveRequestRecord[];
  pagination: PaginationMeta;
}

export interface WorkforceLeavesParams {
  status?: LeaveStatus;
  leaveTypeId?: string;
  departmentId?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface WorkforceLeavesSummary {
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  cancelledCount: number;
  currentlyOnLeaveCount: number;
}

export interface LeaveDepartmentSummary {
  id: string;
  name: string;
  totalEmployees: number;
  onLeaveToday: number;
}

export interface LeaveTypeUsageSummary {
  leaveTypeId: string;
  code: string;
  name: string;
  allocatedDays: number;
  usedDays: number;
  remainingDays: number;
}

export interface WorkforceLeavesData {
  todayDate: string;
  summary: WorkforceLeavesSummary;
  departmentSummary: LeaveDepartmentSummary[];
  usageByLeaveType: LeaveTypeUsageSummary[];
  leaveTypes: LeaveTypeConfig[];
  departments: DepartmentSummary[];
  requests: LeaveRequestRecord[];
  pagination: PaginationMeta;
}

export interface LeaveDetailData {
  leaveRequest: LeaveRequestRecord;
  auditLogs: AttendanceAuditLogEntry[];
}

export interface ApplyLeavePayload {
  leaveTypeId: string;
  startDate: string;
  endDate: string;
  reason: string;
}

export interface ReviewLeavePayload {
  status: "APPROVED" | "REJECTED";
  rejectionReason?: string;
}

export interface CreateLeaveTypePayload {
  name: string;
  code?: string;
  description?: string | null;
  defaultAllocation: number;
  allowNegativeBalance: boolean;
  isActive?: boolean;
}

export interface UpdateLeaveTypePayload {
  name?: string;
  description?: string | null;
  defaultAllocation?: number;
  allowNegativeBalance?: boolean;
  isActive?: boolean;
}

export type NotificationType =
  | "USER_INVITED"
  | "ACCOUNT_STATUS_CHANGED"
  | "LEAVE_APPLIED"
  | "LEAVE_APPROVED"
  | "LEAVE_REJECTED"
  | "LEAVE_CANCELLED"
  | "ATTENDANCE_CORRECTED"
  | "ADMIN_POLICY_UPDATED";

export interface NotificationRecord {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  entityType: string | null;
  entityId: string | null;
  metadata?: Record<string, unknown> | null;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
}

export interface MyNotificationsData {
  unreadCount: number;
  notifications: NotificationRecord[];
  pagination: PaginationMeta;
}
