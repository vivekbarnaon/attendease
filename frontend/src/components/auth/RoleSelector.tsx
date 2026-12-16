"use client";

import type { LucideIcon } from "lucide-react";
import { Shield, UserCheck, Users } from "lucide-react";
import { cn } from "@/lib/cn";
import { ROLE_OPTIONS, type UserRole } from "@/types/auth.types";

interface RoleSelectorProps {
  value: UserRole;
  onChange: (role: UserRole) => void;
  disabled?: boolean;
  error?: string;
}

const ROLE_ICONS: Record<UserRole, LucideIcon> = {
  ADMIN: Shield,
  HR: Users,
  EMPLOYEE: UserCheck,
};

export function RoleSelector({
  value,
  onChange,
  disabled = false,
  error,
}: RoleSelectorProps) {
  return (
    <div>
      <div className="flex items-center justify-between">
        <span
          id="role-selector-label"
          className="block text-sm font-medium text-foreground"
        >
          Select Role
        </span>
        <span className="text-xs text-muted">Verified by server</span>
      </div>

      <div
        role="radiogroup"
        aria-labelledby="role-selector-label"
        className="mt-2 grid grid-cols-3 gap-2.5"
      >
        {ROLE_OPTIONS.map((option) => {
          const Icon = ROLE_ICONS[option.value];
          const isSelected = value === option.value;

          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={disabled}
              onClick={() => onChange(option.value)}
              className={cn(
                "flex flex-col items-center justify-center rounded-xl border px-2.5 py-3 text-center transition-all",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1",
                "disabled:cursor-not-allowed disabled:opacity-60",
                isSelected
                  ? "border-accent-orange bg-orange-50/90 text-editorial-dark shadow-xs ring-1 ring-accent-orange"
                  : "border-border bg-surface text-muted hover:border-stone-300 hover:bg-stone-50 hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="mt-1.5 text-xs font-semibold sm:text-sm">
                {option.label}
              </span>
            </button>
          );
        })}
      </div>

      {error && (
        <p className="mt-1.5 text-xs font-medium text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
