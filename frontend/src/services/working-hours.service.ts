import { axiosInstance } from "@/lib/axios";
import type { AttendanceStatus } from "@/types/hr.types";
import type {
  AttendanceReportData,
  EmployeeWorkingHoursDetailData,
  PersonalDailyWorkingHoursData,
  PersonalMonthlyWorkingHoursData,
  PersonalWeeklyWorkingHoursData,
  WorkforceWorkingHoursData,
  WorkingHoursReportData,
} from "@/types/reports.types";

interface ApiSuccess<T> {
  success: boolean;
  data: T;
}

export interface ReportFilterParams {
  startDate?: string;
  endDate?: string;
  month?: string;
  departmentId?: string;
  status?: AttendanceStatus;
  search?: string;
  page?: number;
  limit?: number;
}

function cleanParams(params: Record<string, string | number | undefined>) {
  const result: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") {
      result[k] = v;
    }
  }
  return result;
}

export async function getPersonalDailyWorkingHours(
  date?: string
): Promise<PersonalDailyWorkingHoursData> {
  const res = await axiosInstance.get<
    ApiSuccess<PersonalDailyWorkingHoursData>
  >("/working-hours/me/daily", {
    params: cleanParams({ date }),
  });
  return res.data.data;
}

export async function getPersonalWeeklyWorkingHours(
  weekStart?: string
): Promise<PersonalWeeklyWorkingHoursData> {
  const res = await axiosInstance.get<
    ApiSuccess<PersonalWeeklyWorkingHoursData>
  >("/working-hours/me/weekly", {
    params: cleanParams({ weekStart }),
  });
  return res.data.data;
}

export async function getPersonalMonthlyWorkingHours(
  params: {
    month?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  } = {}
): Promise<PersonalMonthlyWorkingHoursData> {
  const res = await axiosInstance.get<
    ApiSuccess<PersonalMonthlyWorkingHoursData>
  >("/working-hours/me/monthly", {
    params: cleanParams({
      month: params.month,
      startDate: params.startDate,
      endDate: params.endDate,
      page: params.page,
      limit: params.limit,
    }),
  });
  return res.data.data;
}

export async function getWorkforceWorkingHours(
  params: {
    startDate?: string;
    endDate?: string;
    departmentId?: string;
    search?: string;
    page?: number;
    limit?: number;
  } = {}
): Promise<WorkforceWorkingHoursData> {
  const res = await axiosInstance.get<ApiSuccess<WorkforceWorkingHoursData>>(
    "/working-hours",
    {
      params: cleanParams({
        startDate: params.startDate,
        endDate: params.endDate,
        departmentId: params.departmentId,
        search: params.search,
        page: params.page,
        limit: params.limit,
      }),
    }
  );
  return res.data.data;
}

export async function getEmployeeWorkingHoursDetail(
  employeeId: string,
  params: { startDate?: string; endDate?: string; page?: number; limit?: number } = {}
): Promise<EmployeeWorkingHoursDetailData> {
  const res = await axiosInstance.get<
    ApiSuccess<EmployeeWorkingHoursDetailData>
  >(`/working-hours/employee/${employeeId}`, {
    params: cleanParams({
      startDate: params.startDate,
      endDate: params.endDate,
      page: params.page,
      limit: params.limit,
    }),
  });
  return res.data.data;
}

export async function getAttendanceReport(
  params: ReportFilterParams = {}
): Promise<AttendanceReportData> {
  const res = await axiosInstance.get<ApiSuccess<AttendanceReportData>>(
    "/reports/attendance",
    {
      params: cleanParams({
        startDate: params.startDate,
        endDate: params.endDate,
        month: params.month,
        departmentId: params.departmentId,
        status: params.status,
        search: params.search,
        page: params.page,
        limit: params.limit,
        format: "json",
      }),
    }
  );
  return res.data.data;
}

export async function getWorkingHoursReport(
  params: ReportFilterParams = {}
): Promise<WorkingHoursReportData> {
  const res = await axiosInstance.get<ApiSuccess<WorkingHoursReportData>>(
    "/reports/working-hours",
    {
      params: cleanParams({
        startDate: params.startDate,
        endDate: params.endDate,
        month: params.month,
        departmentId: params.departmentId,
        search: params.search,
        page: params.page,
        limit: params.limit,
        format: "json",
      }),
    }
  );
  return res.data.data;
}

export async function downloadReportCsv(
  reportType: "attendance" | "working-hours",
  params: ReportFilterParams = {}
): Promise<string> {
  const endpoint =
    reportType === "attendance"
      ? "/reports/attendance"
      : "/reports/working-hours";

  const response = await axiosInstance.get<Blob>(endpoint, {
    params: cleanParams({
      startDate: params.startDate,
      endDate: params.endDate,
      month: params.month,
      departmentId: params.departmentId,
      status: params.status,
      search: params.search,
      format: "csv",
    }),
    responseType: "blob",
  });

  const disposition = response.headers["content-disposition"] as
    | string
    | undefined;
  const filenameMatch = disposition?.match(/filename="?([^"]+)"?/);
  const filename =
    filenameMatch?.[1] ??
    `${reportType}-report-${new Date().toISOString().slice(0, 10)}.csv`;

  const url = window.URL.createObjectURL(response.data);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.URL.revokeObjectURL(url);

  return filename;
}
