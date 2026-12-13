export type UserRole = "ADMIN" | "HR" | "EMPLOYEE";

export interface RoleOption {
  value: UserRole;
  label: string;
  helperText: string;
}

export const ROLE_OPTIONS: readonly RoleOption[] = [
  {
    value: "ADMIN",
    label: "Admin",
    helperText: "System & accounts",
  },
  {
    value: "HR",
    label: "HR",
    helperText: "Workforce & leaves",
  },
  {
    value: "EMPLOYEE",
    label: "Employee",
    helperText: "Attendance & self-service",
  },
];

export const ROLE_REDIRECT_PATHS: Record<UserRole, string> = {
  ADMIN: "/admin",
  HR: "/hr",
  EMPLOYEE: "/employee",
};

export interface DepartmentSummary {
  id: string;
  name: string;
}

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  departmentId: string | null;
  department: DepartmentSummary | null;
  designation: string | null;
  isActive: boolean;
  isEmailVerified: boolean;
  mustChangePassword: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LoginRequestPayload {
  email: string;
  password: string;
  requestedRole: UserRole;
  rememberMe?: boolean;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  token: string;
  password: string;
}

export interface AcceptInvitationPayload {
  token: string;
  password: string;
}

export interface AuthUserApiResponse {
  success: boolean;
  message?: string;
  data: {
    user: AuthenticatedUser;
  };
}

export interface MessageApiResponse {
  success: boolean;
  message: string;
}

export interface ApiErrorResponse {
  success?: boolean;
  message?: string;
  errors?: Record<string, string[]>;
}
