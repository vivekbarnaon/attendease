"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from "lucide-react";
import { RoleSelector } from "@/components/auth/RoleSelector";
import {
  loginSchema,
  type LoginFormValues,
} from "@/features/auth/login.schema";
import { useAuth } from "@/hooks/useAuth";
import { extractApiErrorMessage } from "@/lib/axios";
import { cn } from "@/lib/cn";
import { ROLE_REDIRECT_PATHS } from "@/types/auth.types";

export function LoginForm() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, loginUser } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      role: "EMPLOYEE",
      email: "",
      password: "",
      rememberMe: false,
    },
  });

  useEffect(() => {
    if (!isLoading && isAuthenticated && user) {
      router.replace(ROLE_REDIRECT_PATHS[user.role]);
    }
  }, [isLoading, isAuthenticated, user, router]);

  const onSubmit = async (values: LoginFormValues) => {
    if (isSubmitting) return;
    setServerError(null);

    try {
      const result = await loginUser({
        email: values.email,
        password: values.password,
        requestedRole: values.role,
        rememberMe: values.rememberMe,
      });

      router.replace(result.redirectTo);
    } catch (error) {
      setServerError(extractApiErrorMessage(error));
    }
  };

  if (isLoading || (isAuthenticated && user)) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <Loader2
          className="h-6 w-6 animate-spin text-primary"
          aria-hidden="true"
        />
        <p className="mt-3 text-sm text-muted">
          {isAuthenticated
            ? "Redirecting to your workspace..."
            : "Checking active session..."}
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Sign in to your account
        </h2>
        <p className="mt-1.5 text-sm leading-6 text-muted">
          Select your role and enter your organization credentials to continue.
        </p>
      </div>

      {serverError && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <Controller
          control={control}
          name="role"
          render={({ field }) => (
            <RoleSelector
              value={field.value}
              onChange={(selectedRole) => {
                setServerError(null);
                field.onChange(selectedRole);
              }}
              disabled={isSubmitting}
              error={errors.role?.message}
            />
          )}
        />

        <div>
          <label
            htmlFor="email"
            className="block text-sm font-medium text-foreground"
          >
            Email address
          </label>
          <div className="relative mt-1.5">
            <Mail
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="name@company.com"
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "email-error" : undefined}
              className={cn(
                "block w-full rounded-lg border bg-surface py-2.5 pl-10 pr-3.5 text-sm text-foreground placeholder:text-slate-400 transition-colors",
                "focus:outline-none focus:ring-2 focus:ring-primary/20",
                "disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-70",
                errors.email
                  ? "border-red-400 focus:border-red-500"
                  : "border-border focus:border-primary"
              )}
              {...register("email", {
                onChange: () => {
                  if (serverError) setServerError(null);
                },
              })}
            />
          </div>
          {errors.email && (
            <p
              id="email-error"
              className="mt-1.5 text-xs font-medium text-red-600"
              role="alert"
            >
              {errors.email.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="password"
            className="block text-sm font-medium text-foreground"
          >
            Password
          </label>
          <div className="relative mt-1.5">
            <Lock
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "password-error" : undefined}
              className={cn(
                "block w-full rounded-lg border bg-surface py-2.5 pl-10 pr-10 text-sm text-foreground placeholder:text-slate-400 transition-colors",
                "focus:outline-none focus:ring-2 focus:ring-primary/20",
                "disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-70",
                errors.password
                  ? "border-red-400 focus:border-red-500"
                  : "border-border focus:border-primary"
              )}
              {...register("password", {
                onChange: () => {
                  if (serverError) setServerError(null);
                },
              })}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              disabled={isSubmitting}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {errors.password && (
            <p
              id="password-error"
              className="mt-1.5 text-xs font-medium text-red-600"
              role="alert"
            >
              {errors.password.message}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="rememberMe"
            className="inline-flex cursor-pointer items-center gap-2 text-sm text-muted select-none"
          >
            <input
              id="rememberMe"
              type="checkbox"
              disabled={isSubmitting}
              className="h-4 w-4 rounded border-border text-primary focus:ring-2 focus:ring-primary/20"
              {...register("rememberMe")}
            />
            <span>Remember me</span>
          </label>

          <Link
            href="/forgot-password"
            className="text-sm font-medium text-accent-orange transition-colors hover:text-orange-700"
          >
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-editorial-dark px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-all hover:bg-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-editorial-dark focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Signing in...</span>
            </>
          ) : (
            <>
              <span>Sign In</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      <p className="mt-6 border-t border-border pt-5 text-center text-xs leading-5 text-muted">
        Accounts are provisioned by your organization&apos;s administrator. Contact
        HR or Admin if you need access.
      </p>
    </div>
  );
}
