import { axiosInstance } from "@/lib/axios";
import type { AuthenticatedUser } from "@/types/auth.types";
import type {
  EmployeeDashboardData,
  EmployeeWorkingHoursData,
  MyAttendanceFilters,
  UpdateProfilePayload,
} from "@/types/employee.types";
import type { MyAttendanceData } from "@/types/hr.types";

interface ApiSuccess<T> {
  success: boolean;
  message?: string;
  data: T;
}

export async function getEmployeeDashboard(): Promise<EmployeeDashboardData> {
  const res = await axiosInstance.get<ApiSuccess<EmployeeDashboardData>>(
    "/employee/dashboard"
  );
  return res.data.data;
}

export async function getEmployeeAttendance(
  filters: MyAttendanceFilters = {}
): Promise<MyAttendanceData> {
  const params: Record<string, string | number> = {};
  if (filters.date) params.date = filters.date;
  if (filters.month) params.month = filters.month;
  if (filters.startDate) params.startDate = filters.startDate;
  if (filters.endDate) params.endDate = filters.endDate;
  if (filters.status) params.status = filters.status;
  if (filters.page) params.page = filters.page;
  if (filters.limit) params.limit = filters.limit;

  const res = await axiosInstance.get<ApiSuccess<MyAttendanceData>>(
    "/attendance/me",
    { params }
  );
  return res.data.data;
}

export async function getEmployeeWorkingHours(): Promise<EmployeeWorkingHoursData> {
  const res = await axiosInstance.get<ApiSuccess<EmployeeWorkingHoursData>>(
    "/employee/working-hours"
  );
  return res.data.data;
}

export async function updateEmployeeProfile(
  payload: UpdateProfilePayload
): Promise<{ user: AuthenticatedUser; message: string }> {
  const res = await axiosInstance.patch<
    ApiSuccess<{ user: AuthenticatedUser }>
  >("/employee/profile", payload);

  return {
    user: res.data.data.user,
    message: res.data.message ?? "Profile updated successfully.",
  };
}
