import { axiosInstance } from "@/lib/axios";
import type {
  ApplyLeavePayload,
  AttendanceRecord,
  HrDashboardData,
  HrEmployeesData,
  HrEmployeesParams,
  LeaveRequestRecord,
  LeaveStatus,
  MyAttendanceData,
  MyLeavesData,
  ReviewLeavePayload,
  WorkforceAttendanceData,
  WorkforceAttendanceParams,
  WorkforceLeavesData,
  WorkforceLeavesParams,
} from "@/types/hr.types";

interface ApiSuccess<T> {
  success: boolean;
  message?: string;
  data: T;
}

export async function getHrDashboard(): Promise<HrDashboardData> {
  const res = await axiosInstance.get<ApiSuccess<HrDashboardData>>("/hr/dashboard");
  return res.data.data;
}

export async function getHrEmployees(
  params: HrEmployeesParams = {}
): Promise<HrEmployeesData> {
  const query: Record<string, string | number> = {};
  if (params.search?.trim()) query.search = params.search.trim();
  if (params.departmentId) query.departmentId = params.departmentId;
  if (params.isActive !== undefined) query.isActive = String(params.isActive);
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;

  const res = await axiosInstance.get<ApiSuccess<HrEmployeesData>>(
    "/hr/employees",
    { params: query }
  );
  return res.data.data;
}

export async function getWorkforceAttendance(
  params: WorkforceAttendanceParams = {}
): Promise<WorkforceAttendanceData> {
  const query: Record<string, string | number> = {};
  if (params.date) query.date = params.date;
  if (params.startDate) query.startDate = params.startDate;
  if (params.endDate) query.endDate = params.endDate;
  if (params.search?.trim()) query.search = params.search.trim();
  if (params.departmentId) query.departmentId = params.departmentId;
  if (params.status) query.status = params.status;
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;

  const res = await axiosInstance.get<ApiSuccess<WorkforceAttendanceData>>(
    "/attendance",
    { params: query }
  );
  return res.data.data;
}

export async function getMyAttendance(
  page = 1,
  limit = 15
): Promise<MyAttendanceData> {
  const res = await axiosInstance.get<ApiSuccess<MyAttendanceData>>(
    "/attendance/me",
    { params: { page, limit } }
  );
  return res.data.data;
}

export async function checkInToday(): Promise<{
  attendance: AttendanceRecord;
  message: string;
}> {
  const res = await axiosInstance.post<
    ApiSuccess<{ attendance: AttendanceRecord }>
  >("/attendance/check-in");
  return {
    attendance: res.data.data.attendance,
    message: res.data.message ?? "Checked in successfully.",
  };
}

export async function checkOutToday(): Promise<{
  attendance: AttendanceRecord;
  message: string;
}> {
  const res = await axiosInstance.post<
    ApiSuccess<{ attendance: AttendanceRecord }>
  >("/attendance/check-out");
  return {
    attendance: res.data.data.attendance,
    message: res.data.message ?? "Checked out successfully.",
  };
}

export async function getWorkforceLeaves(
  params: WorkforceLeavesParams = {}
): Promise<WorkforceLeavesData> {
  const query: Record<string, string | number> = {};
  if (params.status) query.status = params.status;
  if (params.leaveTypeId) query.leaveTypeId = params.leaveTypeId;
  if (params.departmentId) query.departmentId = params.departmentId;
  if (params.startDate) query.startDate = params.startDate;
  if (params.endDate) query.endDate = params.endDate;
  if (params.search?.trim()) query.search = params.search.trim();
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;

  const res = await axiosInstance.get<ApiSuccess<WorkforceLeavesData>>("/leave", {
    params: query,
  });
  return res.data.data;
}

export async function reviewLeaveApplication(
  leaveId: string,
  payload: ReviewLeavePayload
): Promise<{ leaveRequest: LeaveRequestRecord; message: string }> {
  const res = await axiosInstance.patch<
    ApiSuccess<{ leaveRequest: LeaveRequestRecord }>
  >(`/leave/${leaveId}/review`, payload);
  return {
    leaveRequest: res.data.data.leaveRequest,
    message: res.data.message ?? "Leave request updated.",
  };
}

export async function getMyLeaves(
  params: {
    status?: LeaveStatus;
    leaveTypeId?: string;
    page?: number;
    limit?: number;
  } = {}
): Promise<MyLeavesData> {
  const query: Record<string, string | number> = {};
  if (params.status) query.status = params.status;
  if (params.leaveTypeId) query.leaveTypeId = params.leaveTypeId;
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;

  const res = await axiosInstance.get<ApiSuccess<MyLeavesData>>("/leave/me", {
    params: query,
  });
  return res.data.data;
}

export async function applyForLeave(
  payload: ApplyLeavePayload
): Promise<{ leaveRequest: LeaveRequestRecord; message: string }> {
  const res = await axiosInstance.post<
    ApiSuccess<{ leaveRequest: LeaveRequestRecord }>
  >("/leave", payload);
  return {
    leaveRequest: res.data.data.leaveRequest,
    message: res.data.message ?? "Leave application submitted.",
  };
}
