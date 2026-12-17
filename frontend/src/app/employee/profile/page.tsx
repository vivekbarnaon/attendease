"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";
import { EmployeeShell } from "@/components/employee/EmployeeShell";
import {
  RoleBadge,
  UserStatusBadge,
} from "@/components/admin/user-badges";
import {
  updateProfileSchema,
  type UpdateProfileFormValues,
} from "@/features/employee/profile.schema";
import { useAuth } from "@/hooks/useAuth";
import { extractApiErrorMessage } from "@/lib/axios";
import { cn } from "@/lib/cn";
import { formatShortDate } from "@/lib/format";
import { updateEmployeeProfile } from "@/services/employee.service";

export default function EmployeeProfilePage() {
  const { user, refreshUser } = useAuth();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<UpdateProfileFormValues>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      name: user?.name ?? "",
    },
  });

  useEffect(() => {
    if (user?.name) {
      reset({ name: user.name });
    }
  }, [user?.name, reset]);

  const onSubmit = async (values: UpdateProfileFormValues) => {
    setFeedback(null);
    try {
      const response = await updateEmployeeProfile({
        name: values.name.trim(),
      });
      await refreshUser();
      reset({ name: response.user.name });
      setFeedback({
        type: "success",
        message: response.message,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: extractApiErrorMessage(err),
      });
    }
  };

  return (
    <EmployeeShell>
      {!user ? (
        <div className="h-64 animate-pulse rounded-xl border border-border bg-surface" />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Account Summary Card */}
          <section className="rounded-xl border border-border bg-surface p-6 shadow-xs lg:col-span-5">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-orange-50 text-accent-orange">
                <UserIcon className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-lg font-semibold text-foreground">
                  {user.name}
                </h2>
                <p className="truncate text-sm text-muted">{user.email}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <RoleBadge role={user.role} />
                  <UserStatusBadge user={user} />
                </div>
              </div>
            </div>

            <dl className="mt-6 space-y-4 border-t border-border pt-5 text-sm">
              <div className="flex items-start gap-3">
                <Mail
                  className="mt-0.5 h-4 w-4 shrink-0 text-muted"
                  aria-hidden="true"
                />
                <div>
                  <dt className="text-xs text-muted">Email Address</dt>
                  <dd className="font-medium text-foreground">{user.email}</dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Building2
                  className="mt-0.5 h-4 w-4 shrink-0 text-muted"
                  aria-hidden="true"
                />
                <div>
                  <dt className="text-xs text-muted">Department</dt>
                  <dd className="font-medium text-foreground">
                    {user.department?.name ?? "Unassigned"}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Briefcase
                  className="mt-0.5 h-4 w-4 shrink-0 text-muted"
                  aria-hidden="true"
                />
                <div>
                  <dt className="text-xs text-muted">Designation</dt>
                  <dd className="font-medium text-foreground">
                    {user.designation ?? "Not specified"}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Calendar
                  className="mt-0.5 h-4 w-4 shrink-0 text-muted"
                  aria-hidden="true"
                />
                <div>
                  <dt className="text-xs text-muted">Account Created</dt>
                  <dd className="font-medium text-foreground">
                    {formatShortDate(user.createdAt)}
                  </dd>
                </div>
              </div>
            </dl>
          </section>

          {/* Authorized Profile Edit Form */}
          <section className="rounded-xl border border-border bg-surface p-6 shadow-xs lg:col-span-7">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-50 text-accent-orange">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Personal Profile Settings
                </h2>
                <p className="text-xs text-muted">
                  Update authorized account details. Organizational fields are managed by Admin.
                </p>
              </div>
            </div>

            {feedback && (
              <div
                className={cn(
                  "mt-4 flex items-start gap-2.5 rounded-lg border p-3 text-sm",
                  feedback.type === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-red-200 bg-red-50 text-red-700"
                )}
              >
                {feedback.type === "success" ? (
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                ) : (
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                )}
                <span>{feedback.message}</span>
              </div>
            )}

            <form
              onSubmit={handleSubmit(onSubmit)}
              className="mt-5 space-y-5"
              noValidate
            >
              <div>
                <label
                  htmlFor="name"
                  className="mb-1.5 block text-sm font-medium text-foreground"
                >
                  Full Name
                </label>
                <input
                  id="name"
                  type="text"
                  {...register("name")}
                  className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
                {errors.name && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.name.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-muted">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    Email Address (Read-only)
                  </label>
                  <input
                    type="text"
                    value={user.email}
                    disabled
                    className="h-10 w-full cursor-not-allowed rounded-lg border border-border bg-slate-50 px-3 text-sm text-muted"
                  />
                </div>

                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-muted">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    Role (Read-only)
                  </label>
                  <input
                    type="text"
                    value={user.role}
                    disabled
                    className="h-10 w-full cursor-not-allowed rounded-lg border border-border bg-slate-50 px-3 text-sm text-muted"
                  />
                </div>

                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-muted">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    Department (Read-only)
                  </label>
                  <input
                    type="text"
                    value={user.department?.name ?? "Unassigned"}
                    disabled
                    className="h-10 w-full cursor-not-allowed rounded-lg border border-border bg-slate-50 px-3 text-sm text-muted"
                  />
                </div>

                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-muted">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    Designation (Read-only)
                  </label>
                  <input
                    type="text"
                    value={user.designation ?? "Not specified"}
                    disabled
                    className="h-10 w-full cursor-not-allowed rounded-lg border border-border bg-slate-50 px-3 text-sm text-muted"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
                <button
                  type="submit"
                  disabled={isSubmitting || !isDirty}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                      Saving...
                    </>
                  ) : (
                    "Save Changes"
                  )}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </EmployeeShell>
  );
}
