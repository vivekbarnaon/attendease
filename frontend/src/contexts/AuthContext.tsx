"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { extractApiErrorMessage } from "@/lib/axios";
import {
  getCurrentUser,
  login as loginRequest,
  logout as logoutRequest,
  type LoginResult,
} from "@/services/auth.service";
import type {
  AuthenticatedUser,
  LoginRequestPayload,
} from "@/types/auth.types";

export interface AuthContextValue {
  user: AuthenticatedUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  refreshUser: () => Promise<AuthenticatedUser | null>;
  loginUser: (payload: LoginRequestPayload) => Promise<LoginResult>;
  logoutUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(
  undefined
);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const router = useRouter();
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshUser = useCallback(async (): Promise<AuthenticatedUser | null> => {
    setIsLoading(true);
    try {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      return currentUser;
    } catch {
      setUser(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function bootstrapSession() {
      try {
        const currentUser = await getCurrentUser();
        if (isMounted) {
          setUser(currentUser);
        }
      } catch {
        if (isMounted) {
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void bootstrapSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const loginUser = useCallback(
    async (payload: LoginRequestPayload): Promise<LoginResult> => {
      const result = await loginRequest(payload);
      setUser(result.user);
      return result;
    },
    []
  );

  const logoutUser = useCallback(async (): Promise<void> => {
    try {
      await logoutRequest();
      setUser(null);
      router.replace("/login");
    } catch (error) {
      throw new Error(extractApiErrorMessage(error));
    }
  }, [router]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      refreshUser,
      loginUser,
      logoutUser,
    }),
    [user, isLoading, refreshUser, loginUser, logoutUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
