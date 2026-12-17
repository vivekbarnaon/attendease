import type { PaginationMeta } from "@/types/admin.types";
import type { DepartmentSummary, UserRole } from "@/types/auth.types";
import type { AttendanceRecord, AttendanceStatus } from "@/types/hr.types";

export type SessionState =
  | "COMPLETED"
  | "ACTIVE"
  | "INCOMPLETE"
  | "ON_LEAVE"
  | "NOT_RECORDED";

export interface PolicySummary {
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
  isWorkScheduleConfigured: boolean;
  isExpectedHoursConfigured: boolean;
  isWeeklyDaysConfigured: boolean;
  policyNotes: string[];
}

export interface PersonalDailyWorkingHoursData {
  date: string;
  isToday: boolean;
  attendance: AttendanceRecord | null;
  status: AttendanceStatus | null;
  checkIn: string | null;
  checkOut: string | null;
  completedWorkingMinutes: number;
  liveElapsedMinutes: number | null;
  sessionState: SessionState;
  isCompleted: boolean;
  breakMinutesApplied: number;
  expectedDailyMinutes: number | null;
  varianceMinutes: number | null;
  policySummary: PolicySummary;
}

export interface WeeklyWorkingDayPoint {
  date: string;
  isoWeekday: number;
  status: AttendanceStatus | null;
  checkIn: string | null;
  checkOut: string | null;
  completedMinutes: number;
  liveElapsedMinutes: number | null;
  sessionState: SessionState;
  isCompleted: boolean;
}

export interface PersonalWeeklyWorkingHoursData {
  weekStart: string;
  weekEnd: string;
  summary: {
    totalCompletedMinutes: number;
    completedDays: number;
    presentDays: number;
    incompleteDays: number;
    lateDays: number;
    averageMinutesPerCompletedDay: number;
    expectedWeeklyMinutes: number | null;
  };
  days: WeeklyWorkingDayPoint[];
  policySummary: PolicySummary;
}

export interface WorkingHoursRecordRow extends AttendanceRecord {
  sessionState: SessionState;
  isCompleted: boolean;
  completedMinutes: number;
  liveElapsedMinutes: number | null;
}

export interface DailyWorkingSeriesPoint {
  date: string;
  workingMinutes: number;
  status?: AttendanceStatus;
  isCompleted?: boolean;
  sessionState?: SessionState;
  completedCount?: number;
}

export interface PersonalMonthlyWorkingHoursData {
  periodLabel: string;
  startDate: string;
  endDate: string;
  summary: {
    totalCompletedMinutes: number;
    completedDays: number;
    averageMinutesPerCompletedDay: number;
    presentDays: number;
    absentDays: number | null;
    lateArrivals: number;
    halfDays: number;
    incompleteSessions: number;
  };
  dailySeries: DailyWorkingSeriesPoint[];
  records: WorkingHoursRecordRow[];
  pagination: PaginationMeta;
  policySummary: PolicySummary;
}

export interface DepartmentWorkingHoursSummary {
  departmentId: string | null;
  departmentName: string;
  employeeCount: number;
  completedDays: number;
  totalWorkingMinutes: number;
  averageMinutesPerEmployee: number;
}

export interface EmployeeWorkingHoursSummaryRow {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  designation: string | null;
  department: DepartmentSummary | null;
  completedDays: number;
  incompleteSessions: number;
  lateDays?: number;
  totalWorkingMinutes: number;
  averageMinutesPerDay: number;
  lastAttendanceDate: string | null;
}

export interface WorkforceWorkingHoursData {
  startDate: string;
  endDate: string;
  summary: {
    totalWorkforceMinutes: number;
    totalCompletedLogs: number;
    incompleteSessionsCount: number;
    scopedStaffCount: number;
    averageMinutesPerEmployee: number;
    averageMinutesPerLog: number;
  };
  departmentSummary: DepartmentWorkingHoursSummary[];
  dailySeries: DailyWorkingSeriesPoint[];
  employees: EmployeeWorkingHoursSummaryRow[];
  departments: DepartmentSummary[];
  pagination: PaginationMeta;
  policySummary: PolicySummary;
}

export interface EmployeeWorkingHoursDetailData
  extends PersonalMonthlyWorkingHoursData {
  employee: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    designation: string | null;
    isActive: boolean;
    department: DepartmentSummary | null;
  };
  weeklySummary: PersonalWeeklyWorkingHoursData["summary"];
}

export interface AttendanceReportDailyPoint {
  date: string;
  presentCount: number;
  lateCount: number;
  halfDayCount: number;
  onLeaveCount: number;
  completedMinutes: number;
}

export interface AttendanceReportDepartmentItem {
  departmentId: string | null;
  departmentName: string;
  activeStaffInLogs: number;
  presentLogs: number;
  lateLogs: number;
  halfDayLogs: number;
  completedLogs: number;
  totalWorkingMinutes: number;
  averageMinutesPerLog: number;
}

export interface MonthlyAttendanceReportStat {
  month: string;
  totalLogs: number;
  presentLogs: number;
  lateLogs: number;
  halfDayLogs: number;
  completedLogs: number;
  totalWorkingMinutes: number;
}

export interface AttendanceReportData {
  format: "json";
  periodLabel: string;
  startDate: string;
  endDate: string;
  summary: {
    totalLogs: number;
    presentCount: number;
    lateCount: number;
    halfDayCount: number;
    onLeaveCount: number;
    absentCount: number;
    pendingCount: number;
    completedLogsCount: number;
    incompleteLogsCount: number;
    totalCompletedWorkingMinutes: number;
    averageMinutesPerCompletedLog: number;
  };
  dailyTrends: AttendanceReportDailyPoint[];
  lateArrivalTrends: Array<{ date: string; lateCount: number }>;
  departmentComparison: AttendanceReportDepartmentItem[];
  monthlyStats: MonthlyAttendanceReportStat[];
  departments: DepartmentSummary[];
  records: Array<
    WorkingHoursRecordRow & {
      user?: {
        id: string;
        name: string;
        email: string;
        role: UserRole;
        designation: string | null;
        department: DepartmentSummary | null;
      };
    }
  >;
  pagination: PaginationMeta;
  policySummary: PolicySummary;
}

export interface WeeklyReportBucket {
  weekStart: string;
  weekEnd: string;
  totalWorkingMinutes: number;
  completedLogs: number;
}

export interface WorkingHoursReportData {
  format: "json";
  periodLabel: string;
  startDate: string;
  endDate: string;
  summary: {
    totalCompletedMinutes: number;
    totalCompletedLogs: number;
    incompleteSessionsCount: number;
    scopedStaffCount: number;
    averageMinutesPerEmployee: number;
    averageMinutesPerCompletedDay: number;
  };
  dailySeries: DailyWorkingSeriesPoint[];
  weeklySeries: WeeklyReportBucket[];
  departmentComparison: DepartmentWorkingHoursSummary[];
  departments: DepartmentSummary[];
  employees: EmployeeWorkingHoursSummaryRow[];
  pagination: PaginationMeta;
  policySummary: PolicySummary;
}
