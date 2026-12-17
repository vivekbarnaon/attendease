import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { TokenPasswordForm } from "@/components/auth/TokenPasswordForm";

export const metadata: Metadata = {
  title: "Reset Password",
  description: "Choose a new password for your AttendEase account.",
};

export default function ResetPasswordPage() {
  return (
    <AuthLayout>
      <Suspense
        fallback={
          <div className="h-64 animate-pulse rounded-xl bg-stone-100" />
        }
      >
        <TokenPasswordForm mode="reset" />
      </Suspense>
    </AuthLayout>
  );
}
