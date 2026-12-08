import {
  Bell,
  ClipboardList,
  Droplets,
  HandHeart,
  Hospital,
  LayoutDashboard,
  ScrollText,
  UserCircle,
  Users,
} from "lucide-react";
import type { SidebarItems } from "@/types";

export const ADMIN_ROUTES = {
  root: "/admin",
  bloodRequests: "/admin/blood-requests",
  donations: "/admin/donations",
  donors: "/admin/donors",
  hospitals: "/admin/hospitals",
  users: "/admin/users",
  auditLogs: "/admin/audit-logs",
  notifications: "/admin/notifications",
  profile: "/admin/profile",
} as const;

export const adminMenu: SidebarItems = [
  {
    title: "Overview",
    items: [
      { title: "Dashboard", url: ADMIN_ROUTES.root, icon: LayoutDashboard, exact: true },
    ],
  },
  {
    title: "Operations",
    items: [
      { title: "Blood Requests", url: ADMIN_ROUTES.bloodRequests, icon: ClipboardList },
      { title: "Donations", url: ADMIN_ROUTES.donations, icon: HandHeart },
    ],
  },
  {
    title: "People",
    items: [
      { title: "Donors", url: ADMIN_ROUTES.donors, icon: Droplets },
      { title: "Hospitals", url: ADMIN_ROUTES.hospitals, icon: Hospital },
      { title: "Users", url: ADMIN_ROUTES.users, icon: Users },
    ],
  },
  {
    title: "System",
    items: [
      { title: "Audit Logs", url: ADMIN_ROUTES.auditLogs, icon: ScrollText },
      { title: "Notifications", url: ADMIN_ROUTES.notifications, icon: Bell },
      { title: "Profile", url: ADMIN_ROUTES.profile, icon: UserCircle },
    ],
  },
];
