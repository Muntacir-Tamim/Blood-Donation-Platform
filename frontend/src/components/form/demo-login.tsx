"use client";

import {
  Building2Icon,
  DropletIcon,
  HeartHandshakeIcon,
  ShieldCheckIcon,
  UserIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { DEMO_ACCOUNTS } from "@/constants/demo-accounts.constant";
import { useLogin } from "@/hooks";
import { getDashboardPath } from "@/lib/auth-redirect";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types";
import { getErrorMessage } from "@/utils";

const ICONS: Record<UserRole, typeof UserIcon> = {
  ADMIN: ShieldCheckIcon,
  DONOR: DropletIcon,
  PATIENT: UserIcon,
  HOSPITAL: Building2Icon,
  VOLUNTEER: HeartHandshakeIcon,
};

const ICON_COLORS: Record<UserRole, string> = {
  ADMIN: "text-[#0b4fc4]",
  DONOR: "text-[#d91e26]",
  PATIENT: "text-[#0b4fc4]",
  HOSPITAL: "text-[#0b4fc4]",
  VOLUNTEER: "text-[#d91e26]",
};

/** One-click demo login: a card for each role (3 + 2 centered layout). */
export default function DemoLogin() {
  const router = useRouter();
  const { mutate: login, isPending } = useLogin();
  const [activeRole, setActiveRole] = useState<UserRole | null>(null);

  const handleDemoLogin = (role: UserRole, email: string, password: string) => {
    setActiveRole(role);
    login(
      { email, password },
      {
        onSuccess: (res) => {
          toast.add({
            title: "Demo login successful",
            description: `Signed in as ${role.toLowerCase()}`,
            type: "success",
          });
          router.replace(getDashboardPath(res.data.role));
        },
        onError: (err) => {
          setActiveRole(null);
          toast.add({
            title: "Demo login failed",
            description: getErrorMessage(err),
            type: "error",
          });
        },
      },
    );
  };

  return (
    <fieldset className="flex flex-wrap justify-center gap-3">
      <legend className="sr-only">Demo login</legend>
      {DEMO_ACCOUNTS.map(({ role, label, description, email, password }) => {
        const Icon = ICONS[role];
        const loading = isPending && activeRole === role;

        return (
          <button
            key={role}
            type="button"
            disabled={isPending}
            onClick={() => handleDemoLogin(role, email, password)}
            aria-label={`Demo login as ${label}: ${description}`}
            title={description}
            className="flex w-[calc(33.333%-0.5rem)] min-w-[6.5rem] flex-col items-center gap-0.5 rounded-xl border border-slate-200 bg-white px-2 py-3 shadow-sm transition hover:-translate-y-0.5 hover:border-[#0b4fc4]/40 hover:shadow-md disabled:pointer-events-none disabled:opacity-60"
          >
            {loading ? (
              <Spinner />
            ) : (
              <Icon className={cn("size-6", ICON_COLORS[role])} />
            )}
            <span className="text-sm font-semibold text-[#0b2a6b]">
              {label}
            </span>
            <span className="text-xs text-slate-500">Demo Login</span>
          </button>
        );
      })}
    </fieldset>
  );
}
