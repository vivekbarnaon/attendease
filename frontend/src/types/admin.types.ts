import type { AuthenticatedUser, UserRole } from "@/types/auth.types";

export interface AdminOverviewStats {
  totalEmployees: number;
  totalHr: number;
  activeUsers: number;
  inactiveUsers: number;
}

export interface DepartmentWorkforceItem {
  id: string;
  name: string;
  userCount: number;
}

export type InvitationActivityStatus =
  | "PENDING"
  | "ACCEPTED"
  | "REVOKED"
  | "EXPIRED";

export interface RecentActivityItem {
  id: string;
  status: InvitationActivityStatus;
  createdAt: string;
  acceptedAt: string | null;
  expiresAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
  };
}

export interface AdminOverviewData {
  stats: AdminOverviewStats;
  recentUsers: AuthenticatedUser[];
  departments: DepartmentWorkforceItem[];
  recentActivity: RecentActivityItem[];
}

export interface ListUsersParams {
  role?: UserRole;
  isActive?: boolean;
  search?: string;
  page?: number;
  limit?: number;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ListUsersResponseData {
  users: AuthenticatedUser[];
  pagination: PaginationMeta;
}

export type InvitableRole = "HR" | "EMPLOYEE";

export interface CreateInvitedUserPayload {
  name: string;
  email: string;
  role: InvitableRole;
  department: string;
  designation: string;
}
