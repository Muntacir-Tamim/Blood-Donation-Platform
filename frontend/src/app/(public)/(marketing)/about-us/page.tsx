import {
  ClipboardCheckIcon,
  HandshakeIcon,
  ShieldCheckIcon,
} from "lucide-react";
import CallToAction from "@/components/modules/homepage/CallToAction";
import { SITE } from "@/constants";
import { createMetadata } from "@/lib/metadata";

export const metadata = createMetadata({
  title: "About us",
  description: "Why we built a faster way to connect blood donors with patients in need.",
  path: "/about-us",
});

const VALUES = [
  {
    icon: ShieldCheckIcon,
    title: "Verified requests",
    text: "Every request is verified by a trusted hospital, an administrator or a volunteer before donors are contacted.",
  },
  {
    icon: ClipboardCheckIcon,
    title: "Safe by design",
    text: "Blood compatibility and donor eligibility rules are enforced for every match, so only suitable donors are asked.",
  },
  {
    icon: HandshakeIcon,
    title: "Community powered",
    text: "Donors, patients, hospitals and volunteers work together in one transparent place.",
  },
];

export default function AboutPage() {
  return (
    <>
      <section className="mx-auto w-full max-w-4xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="space-y-4">
          <h1 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
            About {SITE.fullName}
          </h1>
          <p className="text-lg text-muted-foreground">
            Finding the right blood donor in an emergency should not depend on
            phone calls and social media posts. {SITE.name} connects patients
            and hospitals with compatible, eligible donors nearby and keeps
            everyone informed until the donation is complete.
          </p>
          <p className="text-muted-foreground">
            A request is created, verified, matched with donors by blood group,
            eligibility and distance, and completed once a hospital confirms
            the donation.
          </p>
        </div>

        <ul className="mt-14 grid gap-6 sm:grid-cols-3">
          {VALUES.map(({ icon: Icon, title, text }) => (
            <li key={title} className="space-y-3 rounded-xl border bg-card p-5">
              <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <h2 className="font-heading font-medium">{title}</h2>
              <p className="text-sm text-muted-foreground">{text}</p>
            </li>
          ))}
        </ul>
      </section>
      <CallToAction />
    </>
  );
}
