import {
  Bell,
  ClipboardList,
  HandHeart,
  LayoutDashboard,
  Search,
  UserCircle,
} from "lucide-react";
import type { SidebarItems } from "@/types";

export const VOLUNTEER_ROUTES = {
  root: "/volunteer",
  bloodRequests: "/volunteer/blood-requests",
  findDonors: "/volunteer/find-donors",
  donations: "/volunteer/donations",
  notifications: "/volunteer/notifications",
  profile: "/volunteer/profile",
} as const;

export const volunteerMenu: SidebarItems = [
  {
    title: "Overview",
    items: [
      { title: "Dashboard", url: VOLUNTEER_ROUTES.root, icon: LayoutDashboard, exact: true },
    ],
  },
  {
    title: "Coordination",
    items: [
      { title: "Blood Requests", url: VOLUNTEER_ROUTES.bloodRequests, icon: ClipboardList },
      { title: "Find Donors", url: VOLUNTEER_ROUTES.findDonors, icon: Search },
      { title: "Donations", url: VOLUNTEER_ROUTES.donations, icon: HandHeart },
    ],
  },
  {
    title: "Account",
    items: [
      { title: "Notifications", url: VOLUNTEER_ROUTES.notifications, icon: Bell },
      { title: "Profile", url: VOLUNTEER_ROUTES.profile, icon: UserCircle },
    ],
  },
];
