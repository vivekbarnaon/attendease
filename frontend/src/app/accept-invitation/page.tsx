import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { TokenPasswordForm } from "@/components/auth/TokenPasswordForm";

export const metadata: Metadata = {
  title: "Accept Invitation",
  description: "Set up your AttendEase password and activate your account.",
};

export default function AcceptInvitationPage() {
  return (
    <AuthLayout>
      <Suspense
        fallback={
          <div className="h-64 animate-pulse rounded-xl bg-stone-100" />
        }
      >
        <TokenPasswordForm mode="invitation" />
      </Suspense>
    </AuthLayout>
  );
}
