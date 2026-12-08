"use client";

import type { ComponentProps, ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const AUTH_LABEL_CLASS = "text-base font-semibold text-[#0b2a6b]";

export const AUTH_BUTTON_CLASS =
  "h-12 w-full rounded-xl bg-gradient-to-r from-[#0b4fc4] to-[#2a86e8] text-base font-semibold text-white shadow-md shadow-blue-600/25 transition hover:brightness-110 hover:bg-gradient-to-r disabled:opacity-70";

/** Text input with a leading icon, styled for the auth pages. */
export default function AuthInput({
  icon,
  className,
  ...props
}: ComponentProps<typeof Input> & { icon?: ReactNode }) {
  return (
    <div className="relative">
      {icon && (
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#0b2a6b] [&>svg]:size-5">
          {icon}
        </span>
      )}
      <Input
        {...props}
        className={cn(
          "h-12 rounded-xl border-slate-200 bg-white pr-3 text-base shadow-sm placeholder:text-slate-400",
          icon ? "pl-11" : "pl-3.5",
          className,
        )}
      />
    </div>
  );
}
