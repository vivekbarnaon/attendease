"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
} from "lucide-react";
import {
  setPasswordWithTokenSchema,
  type SetPasswordWithTokenFormValues,
} from "@/features/auth/password-setup.schema";
import { extractApiErrorMessage } from "@/lib/axios";
import { cn } from "@/lib/cn";
import { acceptInvitation, resetPassword } from "@/services/auth.service";
import type { AuthenticatedUser } from "@/types/auth.types";

interface TokenPasswordFormProps {
  mode: "invitation" | "reset";
}

export function TokenPasswordForm({ mode }: TokenPasswordFormProps) {
  const searchParams = useSearchParams();
  const tokenFromUrl = searchParams.get("token")?.trim() ?? "";

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<{
    message: string;
    user?: AuthenticatedUser;
  } | null>(null);

  const isInvitation = mode === "invitation";

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<SetPasswordWithTokenFormValues>({
    resolver: zodResolver(setPasswordWithTokenSchema),
    defaultValues: {
      token: tokenFromUrl,
      password: "",
      confirmPassword: "",
    },
  });

  const watchedPassword = useWatch({ control, name: "password" }) ?? "";

  const passwordChecks = [
    { label: "At least 8 characters", met: watchedPassword.length >= 8 },
    { label: "One uppercase letter (A-Z)", met: /[A-Z]/.test(watchedPassword) },
    { label: "One lowercase letter (a-z)", met: /[a-z]/.test(watchedPassword) },
    { label: "One number (0-9)", met: /[0-9]/.test(watchedPassword) },
  ];

  const onSubmit = async (values: SetPasswordWithTokenFormValues) => {
    setServerError(null);

    try {
      if (isInvitation) {
        const response = await acceptInvitation({
          token: values.token.trim(),
          password: values.password,
        });
        setSuccessInfo({
          message:
            response.message ??
            "Account activated successfully. You can now sign in.",
          user: response.data?.user,
        });
      } else {
        const response = await resetPassword({
          token: values.token.trim(),
          password: values.password,
        });
        setSuccessInfo({
          message:
            response.message ??
            "Password reset successfully. Please sign in with your new password.",
        });
      }
    } catch (error) {
      setServerError(extractApiErrorMessage(error));
    }
  };

  if (successInfo) {
    return (
      <div className="space-y-6">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>

        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            {isInvitation ? "Account Activated" : "Password Updated"}
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            {successInfo.message}
          </p>
        </div>

        {successInfo.user && (
          <div className="rounded-xl border border-stone-200 bg-editorial-warm/70 p-4 text-sm">
            <p className="font-semibold text-foreground">
              {successInfo.user.name}
            </p>
            <p className="mt-0.5 text-xs text-muted">
              {successInfo.user.email}
            </p>
            <p className="mt-2 inline-flex items-center rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-accent-orange ring-1 ring-orange-200">
              Role: {successInfo.user.role}
            </p>
          </div>
        )}

        <Link
          href="/login"
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-editorial-dark px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-all hover:bg-stone-800"
        >
          Continue to Sign In
          <ArrowRight className="h-4 w-4 text-amber-400" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div>
        <span className="inline-flex items-center rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-accent-orange">
          {isInvitation ? "Account Setup" : "Reset Password"}
        </span>
        <h2 className="mt-3 text-2xl font-bold tracking-tight text-foreground">
          {isInvitation
            ? "Create your password"
            : "Set a new password"}
        </h2>
        <p className="mt-1.5 text-sm text-muted">
          {isInvitation
            ? "Activate your AttendEase HR or Employee account by choosing a strong password."
            : "Choose a strong new password for your AttendEase account."}
        </p>
      </div>

      {serverError && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-700"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0"
            aria-hidden="true"
          />
          <span>{serverError}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="mt-6 space-y-4"
        noValidate
      >
        {!tokenFromUrl && (
          <div>
            <label
              htmlFor="setup-token"
              className="mb-1.5 block text-sm font-medium text-foreground"
            >
              {isInvitation ? "Invitation Token" : "Reset Token"}
            </label>
            <div className="relative">
              <KeyRound
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="setup-token"
                type="text"
                placeholder="Paste the token from your email..."
                disabled={isSubmitting}
                className={cn(
                  "block w-full rounded-lg border bg-surface py-2.5 pl-10 pr-3 font-mono text-xs text-foreground placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20",
                  errors.token ? "border-red-400" : "border-border focus:border-primary"
                )}
                {...register("token")}
              />
            </div>
            {errors.token && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {errors.token.message}
              </p>
            )}
          </div>
        )}

        <div>
          <label
            htmlFor="new-password"
            className="mb-1.5 block text-sm font-medium text-foreground"
          >
            New Password
          </label>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="new-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Create a strong password"
              disabled={isSubmitting}
              className={cn(
                "block w-full rounded-lg border bg-surface py-2.5 pl-10 pr-10 text-sm text-foreground placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20",
                errors.password
                  ? "border-red-400"
                  : "border-border focus:border-primary"
              )}
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-foreground"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {errors.password && (
            <p className="mt-1 text-xs font-medium text-red-600">
              {errors.password.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="confirm-password"
            className="mb-1.5 block text-sm font-medium text-foreground"
          >
            Confirm Password
          </label>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="confirm-password"
              type={showConfirmPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Re-enter your password"
              disabled={isSubmitting}
              className={cn(
                "block w-full rounded-lg border bg-surface py-2.5 pl-10 pr-10 text-sm text-foreground placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20",
                errors.confirmPassword
                  ? "border-red-400"
                  : "border-border focus:border-primary"
              )}
              {...register("confirmPassword")}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={
                showConfirmPassword ? "Hide confirm password" : "Show confirm password"
              }
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-foreground"
            >
              {showConfirmPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {errors.confirmPassword && (
            <p className="mt-1 text-xs font-medium text-red-600">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>

        {/* Password Strength Checklist */}
        <ul className="grid grid-cols-1 gap-1.5 rounded-xl border border-stone-200 bg-editorial-warm/60 p-3 text-xs sm:grid-cols-2">
          {passwordChecks.map((rule) => (
            <li
              key={rule.label}
              className={cn(
                "flex items-center gap-1.5",
                rule.met ? "font-medium text-emerald-700" : "text-muted"
              )}
            >
              <Check
                className={cn(
                  "h-3.5 w-3.5 shrink-0",
                  rule.met ? "text-emerald-600" : "text-slate-300"
                )}
                aria-hidden="true"
              />
              <span>{rule.label}</span>
            </li>
          ))}
        </ul>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-editorial-dark px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-all hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              {isInvitation ? "Activating Account..." : "Updating Password..."}
            </>
          ) : isInvitation ? (
            "Set Password & Activate Account"
          ) : (
            "Reset Password"
          )}
        </button>

        <p className="text-center text-xs text-muted">
          Already have an active password?{" "}
          <Link
            href="/login"
            className="font-semibold text-accent-orange hover:text-orange-700"
          >
            Back to Sign In
          </Link>
        </p>
      </form>
    </div>
  );
}
