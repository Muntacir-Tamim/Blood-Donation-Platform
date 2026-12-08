import type { ReactNode } from "react";
import RoleGuard from "@/components/auth/role-guard";
import DashboardShell from "@/components/dashboard/dashboard-shell";
import { ROLES } from "@/constants";

export default function PatientLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard roles={[ROLES.PATIENT]}>
      <DashboardShell role={ROLES.PATIENT}>{children}</DashboardShell>
    </RoleGuard>
  );
}
