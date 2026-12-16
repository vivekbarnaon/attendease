import type { ReactNode } from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    default: "Employee Overview",
    template: "%s | AttendEase Employee",
  },
};

export default function EmployeeLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
