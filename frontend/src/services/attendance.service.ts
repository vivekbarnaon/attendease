import { axiosInstance } from "@/lib/axios";
import type {
  AttendanceDetailData,
  AttendancePolicy,
  AttendanceRecord,
  MyTodayAttendanceData,
  UpdateAttendancePayload,
  UpdateAttendancePolicyPayload,
} from "@/types/hr.types";

interface ApiSuccess<T> {
  success: boolean;
  message?: string;
  data: T;
}

export async function getMyTodayAttendance(): Promise<MyTodayAttendanceData> {
  const res = await axiosInstance.get<ApiSuccess<MyTodayAttendanceData>>(
    "/attendance/me/today"
  );
  return res.data.data;
}

export async function getAttendancePolicy(): Promise<AttendancePolicy> {
  const res = await axiosInstance.get<
    ApiSuccess<{ policy: AttendancePolicy }>
  >("/attendance/policy");
  return res.data.data.policy;
}

export async function updateAttendancePolicy(
  payload: UpdateAttendancePolicyPayload
): Promise<{ policy: AttendancePolicy; message: string }> {
  const res = await axiosInstance.patch<
    ApiSuccess<{ policy: AttendancePolicy }>
  >("/attendance/policy", payload);
  return {
    policy: res.data.data.policy,
    message: res.data.message ?? "Attendance policy updated.",
  };
}

export async function getAttendanceDetail(
  attendanceId: string
): Promise<AttendanceDetailData> {
  const res = await axiosInstance.get<ApiSuccess<AttendanceDetailData>>(
    `/attendance/${attendanceId}`
  );
  return res.data.data;
}

export async function updateAttendanceRecord(
  attendanceId: string,
  payload: UpdateAttendancePayload
): Promise<{ attendance: AttendanceRecord; message: string }> {
  const res = await axiosInstance.patch<
    ApiSuccess<{ attendance: AttendanceRecord }>
  >(`/attendance/${attendanceId}`, payload);
  return {
    attendance: res.data.data.attendance,
    message: res.data.message ?? "Attendance record updated.",
  };
}
