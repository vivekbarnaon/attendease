import { axiosInstance } from "@/lib/axios";
import type {
  CreateLeaveTypePayload,
  LeaveBalanceItem,
  LeaveDetailData,
  LeaveRequestRecord,
  LeaveTypeConfig,
  MyNotificationsData,
  UpdateLeaveTypePayload,
} from "@/types/hr.types";

interface ApiSuccess<T> {
  success: boolean;
  message?: string;
  data: T;
}

export async function getLeaveTypes(
  includeInactive = false
): Promise<LeaveTypeConfig[]> {
  const res = await axiosInstance.get<
    ApiSuccess<{ leaveTypes: LeaveTypeConfig[] }>
  >("/leave/types", {
    params: includeInactive ? { includeInactive: "true" } : undefined,
  });
  return res.data.data.leaveTypes;
}

export async function createLeaveTypePolicy(
  payload: CreateLeaveTypePayload
): Promise<{ leaveType: LeaveTypeConfig; message: string }> {
  const res = await axiosInstance.post<
    ApiSuccess<{ leaveType: LeaveTypeConfig }>
  >("/leave/types", payload);
  return {
    leaveType: res.data.data.leaveType,
    message: res.data.message ?? "Leave type created successfully.",
  };
}

export async function updateLeaveTypePolicy(
  leaveTypeId: string,
  payload: UpdateLeaveTypePayload
): Promise<{ leaveType: LeaveTypeConfig; message: string }> {
  const res = await axiosInstance.patch<
    ApiSuccess<{ leaveType: LeaveTypeConfig }>
  >(`/leave/types/${leaveTypeId}`, payload);
  return {
    leaveType: res.data.data.leaveType,
    message: res.data.message ?? "Leave policy updated successfully.",
  };
}

export async function getMyLeaveBalance(): Promise<{
  year: number;
  balances: LeaveBalanceItem[];
}> {
  const res = await axiosInstance.get<
    ApiSuccess<{ year: number; balances: LeaveBalanceItem[] }>
  >("/leave/me/balance");
  return res.data.data;
}

export async function getLeaveDetail(
  leaveId: string
): Promise<LeaveDetailData> {
  const res = await axiosInstance.get<ApiSuccess<LeaveDetailData>>(
    `/leave/${leaveId}`
  );
  return res.data.data;
}

export async function approveLeaveApplication(
  leaveId: string
): Promise<{ leaveRequest: LeaveRequestRecord; message: string }> {
  const res = await axiosInstance.patch<
    ApiSuccess<{ leaveRequest: LeaveRequestRecord }>
  >(`/leave/${leaveId}/approve`);
  return {
    leaveRequest: res.data.data.leaveRequest,
    message: res.data.message ?? "Leave application approved.",
  };
}

export async function rejectLeaveApplication(
  leaveId: string,
  rejectionReason: string
): Promise<{ leaveRequest: LeaveRequestRecord; message: string }> {
  const res = await axiosInstance.patch<
    ApiSuccess<{ leaveRequest: LeaveRequestRecord }>
  >(`/leave/${leaveId}/reject`, { rejectionReason });
  return {
    leaveRequest: res.data.data.leaveRequest,
    message: res.data.message ?? "Leave application rejected.",
  };
}

export async function cancelLeaveApplication(
  leaveId: string
): Promise<{ leaveRequest: LeaveRequestRecord; message: string }> {
  const res = await axiosInstance.patch<
    ApiSuccess<{ leaveRequest: LeaveRequestRecord }>
  >(`/leave/${leaveId}/cancel`);
  return {
    leaveRequest: res.data.data.leaveRequest,
    message: res.data.message ?? "Leave application cancelled.",
  };
}

export async function getMyNotifications(
  limit = 15
): Promise<MyNotificationsData> {
  const res = await axiosInstance.get<ApiSuccess<MyNotificationsData>>(
    "/notifications/me",
    { params: { limit } }
  );
  return res.data.data;
}

export async function markNotificationRead(
  notificationId: string
): Promise<void> {
  await axiosInstance.patch(`/notifications/${notificationId}/read`);
}

export async function markAllNotificationsRead(): Promise<void> {
  await axiosInstance.patch("/notifications/read-all");
}
