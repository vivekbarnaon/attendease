"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2, MailCheck, UserPlus, X } from "lucide-react";
import {
  createUserSchema,
  type CreateUserFormValues,
} from "@/features/admin/create-user.schema";
import { extractApiErrorMessage } from "@/lib/axios";
import { cn } from "@/lib/cn";
import { createAdminUser } from "@/services/admin.service";
import type { AuthenticatedUser } from "@/types/auth.types";

interface CreateUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUserCreated: (user: AuthenticatedUser, message: string) => void;
}

export function CreateUserModal({
  isOpen,
  onClose,
  onUserCreated,
}: CreateUserModalProps) {
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      name: "",
      email: "",
      role: "EMPLOYEE",
      department: "",
      designation: "",
    },
  });

  if (!isOpen) return null;

  const handleClose = () => {
    if (isSubmitting) return;
    setServerError(null);
    reset();
    onClose();
  };

  const onSubmit = async (values: CreateUserFormValues) => {
    if (isSubmitting) return;
    setServerError(null);

    try {
      const result = await createAdminUser({
        name: values.name,
        email: values.email,
        role: values.role,
        department: values.department,
        designation: values.designation,
      });

      reset();
      onUserCreated(result.user, result.message);
      onClose();
    } catch (error) {
      setServerError(extractApiErrorMessage(error));
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-user-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg rounded-2xl border border-border bg-surface p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-accent-orange">
              <UserPlus className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="create-user-modal-title"
                className="text-lg font-bold text-foreground"
              >
                Invite HR or Employee
              </h2>
              <p className="text-xs text-muted">
                Sends a secure one-time password setup link via email.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-muted transition-colors hover:bg-slate-100 hover:text-foreground disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {serverError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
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
          noValidate
          className="mt-5 space-y-4"
        >
          <div>
            <label
              htmlFor="invite-name"
              className="block text-sm font-medium text-foreground"
            >
              Full Name
            </label>
            <input
              id="invite-name"
              type="text"
              placeholder="e.g. Priya Sharma"
              disabled={isSubmitting}
              className={cn(
                "mt-1.5 block w-full rounded-lg border bg-surface px-3.5 py-2.5 text-sm text-foreground placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-slate-50",
                errors.name
                  ? "border-red-400 focus:border-red-500"
                  : "border-border focus:border-primary"
              )}
              {...register("name")}
            />
            {errors.name && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {errors.name.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="invite-email"
              className="block text-sm font-medium text-foreground"
            >
              Email Address
            </label>
            <input
              id="invite-email"
              type="email"
              placeholder="e.g. priya@company.com"
              disabled={isSubmitting}
              className={cn(
                "mt-1.5 block w-full rounded-lg border bg-surface px-3.5 py-2.5 text-sm text-foreground placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-slate-50",
                errors.email
                  ? "border-red-400 focus:border-red-500"
                  : "border-border focus:border-primary"
              )}
              {...register("email")}
            />
            {errors.email && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {errors.email.message}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="invite-role"
                className="block text-sm font-medium text-foreground"
              >
                Role
              </label>
              <select
                id="invite-role"
                disabled={isSubmitting}
                className={cn(
                  "mt-1.5 block w-full rounded-lg border bg-surface px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-slate-50",
                  errors.role
                    ? "border-red-400 focus:border-red-500"
                    : "border-border focus:border-primary"
                )}
                {...register("role")}
              >
                <option value="EMPLOYEE">Employee</option>
                <option value="HR">HR</option>
              </select>
              {errors.role && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {errors.role.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="invite-department"
                className="block text-sm font-medium text-foreground"
              >
                Department
              </label>
              <input
                id="invite-department"
                type="text"
                placeholder="e.g. Engineering"
                disabled={isSubmitting}
                className={cn(
                  "mt-1.5 block w-full rounded-lg border bg-surface px-3.5 py-2.5 text-sm text-foreground placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-slate-50",
                  errors.department
                    ? "border-red-400 focus:border-red-500"
                    : "border-border focus:border-primary"
                )}
                {...register("department")}
              />
              {errors.department && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {errors.department.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="invite-designation"
              className="block text-sm font-medium text-foreground"
            >
              Designation
            </label>
            <input
              id="invite-designation"
              type="text"
              placeholder="e.g. Software Engineer"
              disabled={isSubmitting}
              className={cn(
                "mt-1.5 block w-full rounded-lg border bg-surface px-3.5 py-2.5 text-sm text-foreground placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-slate-50",
                errors.designation
                  ? "border-red-400 focus:border-red-500"
                  : "border-border focus:border-primary"
              )}
              {...register("designation")}
            />
            {errors.designation && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {errors.designation.message}
              </p>
            )}
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-orange-200/80 bg-orange-50/70 px-3.5 py-2.5 text-xs text-slate-700">
            <MailCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>
              No plain-text password will be sent. The invited user will receive
              a 48-hour one-time setup link to create their password.
            </span>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  <span>Sending Invitation...</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  <span>Send Invitation</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
