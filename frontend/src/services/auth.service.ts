import { axiosInstance } from "@/lib/axios";
import {
  ROLE_REDIRECT_PATHS,
  type AcceptInvitationPayload,
  type AuthenticatedUser,
  type AuthUserApiResponse,
  type ForgotPasswordPayload,
  type LoginRequestPayload,
  type MessageApiResponse,
  type ResetPasswordPayload,
} from "@/types/auth.types";

export interface LoginResult {
  user: AuthenticatedUser;
  redirectTo: string;
}

/**
 * Authenticates via POST /api/auth/login.
 * Authorization relies strictly on the backend-issued HttpOnly cookie and
 * database-verified role — never on browser storage or client-only state.
 */
export async function login(
  payload: LoginRequestPayload
): Promise<LoginResult> {
  const response = await axiosInstance.post<AuthUserApiResponse>("/auth/login", {
    email: payload.email,
    password: payload.password,
    requestedRole: payload.requestedRole,
    rememberMe: Boolean(payload.rememberMe),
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

export async function logout(): Promise<MessageApiResponse> {
  const response =
    await axiosInstance.post<MessageApiResponse>("/auth/logout");
  return response.data;
}

export async function getCurrentUser(): Promise<AuthenticatedUser> {
  const response = await axiosInstance.get<AuthUserApiResponse>("/auth/me");
  const user = response.data?.data?.user;

  if (!user || !user.role || !(user.role in ROLE_REDIRECT_PATHS)) {
    throw new Error("Invalid session response received from server.");
  }

  return user;
}

export async function forgotPassword(
  payload: ForgotPasswordPayload
): Promise<MessageApiResponse> {
  const response = await axiosInstance.post<MessageApiResponse>(
    "/auth/forgot-password",
    payload
  );
  return response.data;
}

export async function resetPassword(
  payload: ResetPasswordPayload
): Promise<MessageApiResponse> {
  const response = await axiosInstance.post<MessageApiResponse>(
    "/auth/reset-password",
    payload
  );
  return response.data;
}

export async function acceptInvitation(
  payload: AcceptInvitationPayload
): Promise<AuthUserApiResponse> {
  const response = await axiosInstance.post<AuthUserApiResponse>(
    "/auth/accept-invitation",
    payload
  );
  return response.data;
}
