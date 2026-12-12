import axios from "axios";
import type { ApiErrorResponse } from "@/types/auth.types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000";

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

export function extractApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    if (!error.response) {
      return "Unable to reach the authentication server. Please ensure the backend service is running and try again.";
    }

    const serverMessage = error.response.data?.message;
    if (typeof serverMessage === "string" && serverMessage.trim().length > 0) {
      return serverMessage;
    }

    if (error.response.status === 401) {
      return "Invalid email or password.";
    }

    if (error.response.status === 403) {
      return "Your selected role or account permissions do not match.";
    }

    if (error.response.status === 429) {
      return "Too many login attempts. Please wait a moment and try again.";
    }

    return "Authentication request failed. Please try again.";
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }

  return "An unexpected error occurred. Please try again.";
}
