import type { ReactNode } from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    default: "HR Overview",
    template: "%s | AttendEase HR",
  },
};

export default function HrLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
