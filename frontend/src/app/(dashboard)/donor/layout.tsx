import type { ReactNode } from "react";
import RoleGuard from "@/components/auth/role-guard";
import DashboardShell from "@/components/dashboard/dashboard-shell";
import { ROLES } from "@/constants";

export default function DonorLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard roles={[ROLES.DONOR]}>
      <DashboardShell role={ROLES.DONOR}>{children}</DashboardShell>
    </RoleGuard>
  );
}
