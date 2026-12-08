import type { ReactNode } from "react";
import RoleGuard from "@/components/auth/role-guard";
import DashboardShell from "@/components/dashboard/dashboard-shell";
import { ROLES } from "@/constants";

export default function VolunteerLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard roles={[ROLES.VOLUNTEER]}>
      <DashboardShell role={ROLES.VOLUNTEER}>{children}</DashboardShell>
    </RoleGuard>
  );
}
