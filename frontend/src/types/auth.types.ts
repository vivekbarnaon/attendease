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

export interface LoginRequestPayload {
  email: string;
  password: string;
  requestedRole: UserRole;
  rememberMe: boolean;
}

export interface AuthenticatedUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  department?: string | null;
  designation?: string | null;
  isActive: boolean;
}

export interface LoginApiResponse {
  success: boolean;
  message: string;
  data: {
    user: AuthenticatedUser;
  };
}

export interface ApiErrorResponse {
  success?: boolean;
  message?: string;
  errors?: Record<string, string[]>;
}
