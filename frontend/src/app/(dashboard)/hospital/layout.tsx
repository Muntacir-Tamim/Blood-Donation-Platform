import type { ReactNode } from "react";
import RoleGuard from "@/components/auth/role-guard";
import DashboardShell from "@/components/dashboard/dashboard-shell";
import { ROLES } from "@/constants";

export default function HospitalLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard roles={[ROLES.HOSPITAL]}>
      <DashboardShell role={ROLES.HOSPITAL}>{children}</DashboardShell>
    </RoleGuard>
  );
}
