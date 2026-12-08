import {
  Bell,
  ClipboardList,
  LayoutDashboard,
  PlusCircle,
  UserCircle,
} from "lucide-react";
import type { SidebarItems } from "@/types";

export const PATIENT_ROUTES = {
  root: "/patient",
  bloodRequests: "/patient/blood-requests",
  newBloodRequest: "/patient/blood-requests/new",
  notifications: "/patient/notifications",
  profile: "/patient/profile",
} as const;

export const patientMenu: SidebarItems = [
  {
    title: "Overview",
    items: [
      { title: "Dashboard", url: PATIENT_ROUTES.root, icon: LayoutDashboard, exact: true },
    ],
  },
  {
    title: "Blood",
    items: [
      { title: "New Request", url: PATIENT_ROUTES.newBloodRequest, icon: PlusCircle, exact: true },
      { title: "My Requests", url: PATIENT_ROUTES.bloodRequests, icon: ClipboardList },
    ],
  },
  {
    title: "Account",
    items: [
      { title: "Notifications", url: PATIENT_ROUTES.notifications, icon: Bell },
      { title: "Profile", url: PATIENT_ROUTES.profile, icon: UserCircle },
    ],
  },
];
