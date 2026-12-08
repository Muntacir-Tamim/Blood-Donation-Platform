import {
  Bell,
  ClipboardList,
  HandHeart,
  LayoutDashboard,
  PlusCircle,
  Search,
  UserCircle,
} from "lucide-react";
import type { SidebarItems } from "@/types";

export const HOSPITAL_ROUTES = {
  root: "/hospital",
  bloodRequests: "/hospital/blood-requests",
  newBloodRequest: "/hospital/blood-requests/new",
  findDonors: "/hospital/find-donors",
  donations: "/hospital/donations",
  notifications: "/hospital/notifications",
  profile: "/hospital/profile",
} as const;

export const hospitalMenu: SidebarItems = [
  {
    title: "Overview",
    items: [
      { title: "Dashboard", url: HOSPITAL_ROUTES.root, icon: LayoutDashboard, exact: true },
    ],
  },
  {
    title: "Blood",
    items: [
      { title: "New Request", url: HOSPITAL_ROUTES.newBloodRequest, icon: PlusCircle, exact: true },
      { title: "Requests", url: HOSPITAL_ROUTES.bloodRequests, icon: ClipboardList },
      { title: "Find Donors", url: HOSPITAL_ROUTES.findDonors, icon: Search },
      { title: "Donations", url: HOSPITAL_ROUTES.donations, icon: HandHeart },
    ],
  },
  {
    title: "Account",
    items: [
      { title: "Notifications", url: HOSPITAL_ROUTES.notifications, icon: Bell },
      { title: "Profile", url: HOSPITAL_ROUTES.profile, icon: UserCircle },
    ],
  },
];
