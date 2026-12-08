"use client";

import { Eye, EyeOff, LockKeyholeIcon } from "lucide-react";
import { type ComponentProps, useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export default function PasswordInput({
  className,
  placeholder = "Enter your password",
  ...props
}: Omit<ComponentProps<typeof Input>, "type">) {
  const [show, setShow] = useState(false);

  return (
    <div className="relative">
      <LockKeyholeIcon className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-[#0b2a6b]" />
      <Input
        {...props}
        placeholder={placeholder}
        type={show ? "text" : "password"}
        className={cn(
          "h-12 rounded-xl border-slate-200 bg-white pl-11 pr-11 text-base shadow-sm placeholder:text-slate-400",
          className,
        )}
      />
      <button
        type="button"
        onClick={() => setShow((prev) => !prev)}
        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#0b2a6b] focus:outline-none"
        aria-label={show ? "Hide password" : "Show password"}
      >
        {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
      </button>
    </div>
  );
}
