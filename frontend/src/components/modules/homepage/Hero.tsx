import { DropletsIcon, HeartPulseIcon, MapPinIcon, ShieldCheckIcon } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { SITE } from "@/constants";
import { cn } from "@/lib/utils";
import { display } from "./display-font";

const POINTS = [
  { icon: DropletsIcon, text: "Blood-group compatibility rules built in" },
  { icon: MapPinIcon, text: "Nearby donors notified in widening waves" },
  { icon: ShieldCheckIcon, text: "Requests verified before donors are contacted" },
  { icon: HeartPulseIcon, text: "Emergency requests are prioritised" },
];

export default function Hero() {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      <div className="grid items-center gap-12 lg:grid-cols-2">
        <div className="space-y-6">
          <p className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
            <DropletsIcon className="size-4" /> {SITE.fullName}
          </p>
          <h1 className={cn(display.className, "text-4xl font-bold tracking-tight text-brand-navy sm:text-5xl")}>
            When every minute counts, the right donor is one tap away.
          </h1>
          <p className="max-w-xl text-lg text-muted-foreground">{SITE.tagline}</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/register" className={cn(buttonVariants({ size: "lg" }), "h-11 px-6 text-base")}>
              Join as a donor
            </Link>
            <Link href="/login" className={cn(buttonVariants({ size: "lg", variant: "outline" }), "h-11 px-6 text-base")}>
              Request blood
            </Link>
          </div>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {POINTS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-start gap-3 rounded-2xl border bg-card p-5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="text-sm font-medium">{text}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
