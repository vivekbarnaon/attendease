import { apiClient } from "@/lib/api-client";
import {
  ROLE_REDIRECT_PATHS,
  type AuthenticatedUser,
  type LoginApiResponse,
  type LoginRequestPayload,
} from "@/types/auth.types";

export interface LoginResult {
  user: AuthenticatedUser;
  redirectTo: string;
}

/**
 * Authenticates a user against POST /api/auth/login.
 * Authorization relies strictly on the HttpOnly cookie and database-verified role
 * returned by the backend — never on the client-selected UI role alone.
 */
export async function loginUser(
  payload: LoginRequestPayload
): Promise<LoginResult> {
  const response = await apiClient.post<LoginApiResponse>("/api/auth/login", {
    email: payload.email,
    password: payload.password,
    requestedRole: payload.requestedRole,
    rememberMe: payload.rememberMe,
  });

  const user = response.data?.data?.user;

  if (!user || !user.role || !(user.role in ROLE_REDIRECT_PATHS)) {
    throw new Error("Invalid authentication response received from server.");
  }

  if (user.role !== payload.requestedRole) {
    throw new Error(
      "Selected role does not match your account role. Please choose the correct role and try again."
    );
  }

  return {
    user,
    redirectTo: ROLE_REDIRECT_PATHS[user.role],
  };
}
