import type { PaginationMeta } from "@/types/admin.types";
import type { AuthenticatedUser, DepartmentSummary, UserRole } from "@/types/auth.types";

export type AttendanceStatus = "PRESENT" | "HALF_DAY" | "ABSENT" | "ON_LEAVE";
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
  search?: string;
  departmentId?: string;
  status?: AttendanceStatus;
  page?: number;
  limit?: number;
}

export interface WorkforceAttendanceData {
  records: AttendanceRecord[];
  departments: DepartmentSummary[];
  pagination: PaginationMeta;
}

export interface MyAttendanceData {
  today: AttendanceRecord | null;
  summary: {
    totalDays: number;
    totalWorkingMinutes: number;
  };
  records: AttendanceRecord[];
  pagination: PaginationMeta;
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
