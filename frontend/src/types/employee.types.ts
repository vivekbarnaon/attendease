import type { PaginationMeta } from "@/types/admin.types";
import type {
  AttendanceRecord,
  AttendanceStatus,
  LeaveRequestRecord,
} from "@/types/hr.types";

export interface EmployeeDashboardStats {
  todayStatus: AttendanceStatus | null;
  totalWorkingMinutesThisMonth: number;
  presentDays: number;
  absentDays: number;
  remainingLeaveBalance: number;
}

export interface EmployeeMonthlyTrendPoint {
  date: string;
  workingMinutes: number;
  status: AttendanceStatus;
}

export interface EmployeeDashboardData {
  todayDate: string;
  todayAttendance: AttendanceRecord | null;
  stats: EmployeeDashboardStats;
  recentAttendance: AttendanceRecord[];
  recentLeaves: LeaveRequestRecord[];
  monthlyTrend: EmployeeMonthlyTrendPoint[];
}

export interface MyAttendanceFilters {
  date?: string;
  month?: string;
  startDate?: string;
  endDate?: string;
  status?: AttendanceStatus;
  page?: number;
  limit?: number;
}

export interface EmployeeWorkingHoursSummary {
  todayMinutes: number;
  weekMinutes: number;
  monthMinutes: number;
  totalMinutes: number;
  completedDays: number;
  averageMinutesPerDay: number;
}

export interface EmployeeWorkingHoursData {
  summary: EmployeeWorkingHoursSummary;
  policyNote: string;
  dailyRecords: AttendanceRecord[];
}

export interface UpdateProfilePayload {
  name: string;
}

export interface PaginatedRecordsMeta {
  pagination: PaginationMeta;
}
