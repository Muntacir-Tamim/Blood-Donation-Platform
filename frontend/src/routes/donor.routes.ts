import {
  Bell,
  HandHeart,
  LayoutDashboard,
  MailOpen,
  UserCircle,
} from "lucide-react";
import type { SidebarItems } from "@/types";

export const DONOR_ROUTES = {
  root: "/donor",
  invitations: "/donor/invitations",
  donations: "/donor/donations",
  notifications: "/donor/notifications",
  profile: "/donor/profile",
} as const;

export const donorMenu: SidebarItems = [
  {
    title: "Overview",
    items: [
      { title: "Dashboard", url: DONOR_ROUTES.root, icon: LayoutDashboard, exact: true },
    ],
  },
  {
    title: "Donate",
    items: [
      { title: "Invitations", url: DONOR_ROUTES.invitations, icon: MailOpen },
      { title: "My Donations", url: DONOR_ROUTES.donations, icon: HandHeart },
    ],
  },
  {
    title: "Account",
    items: [
      { title: "Notifications", url: DONOR_ROUTES.notifications, icon: Bell },
      { title: "Profile", url: DONOR_ROUTES.profile, icon: UserCircle },
    ],
  },
];
