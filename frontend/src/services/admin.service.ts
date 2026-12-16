import { axiosInstance } from "@/lib/axios";
import type {
  AdminOverviewData,
  CreateInvitedUserPayload,
  ListUsersParams,
  ListUsersResponseData,
} from "@/types/admin.types";
import type { AuthenticatedUser } from "@/types/auth.types";

interface AdminOverviewApiResponse {
  success: boolean;
  data: AdminOverviewData;
}

interface AdminUsersListApiResponse {
  success: boolean;
  data: ListUsersResponseData;
}

interface AdminUserMutationApiResponse {
  success: boolean;
  message: string;
  data: {
    user: AuthenticatedUser;
  };
}

export async function getAdminOverview(): Promise<AdminOverviewData> {
  const response =
    await axiosInstance.get<AdminOverviewApiResponse>("/admin/overview");
  return response.data.data;
}

export async function getAdminUsers(
  params: ListUsersParams = {}
): Promise<ListUsersResponseData> {
  const queryParams: Record<string, string | number> = {};

  if (params.role) queryParams.role = params.role;
  if (params.isActive !== undefined) {
    queryParams.isActive = String(params.isActive);
  }
  if (params.search && params.search.trim().length > 0) {
    queryParams.search = params.search.trim();
  }
  if (params.page) queryParams.page = params.page;
  if (params.limit) queryParams.limit = params.limit;

  const response = await axiosInstance.get<AdminUsersListApiResponse>(
    "/admin/users",
    { params: queryParams }
  );
  return response.data.data;
}

export async function createAdminUser(
  payload: CreateInvitedUserPayload
): Promise<{ user: AuthenticatedUser; message: string }> {
  const response = await axiosInstance.post<AdminUserMutationApiResponse>(
    "/admin/users",
    payload
  );
  return {
    user: response.data.data.user,
    message: response.data.message,
  };
}

export async function updateAdminUserStatus(
  userId: string,
  isActive: boolean
): Promise<{ user: AuthenticatedUser; message: string }> {
  const response = await axiosInstance.patch<AdminUserMutationApiResponse>(
    `/admin/users/${userId}/status`,
    { isActive }
  );
  return {
    user: response.data.data.user,
    message: response.data.message,
  };
}
