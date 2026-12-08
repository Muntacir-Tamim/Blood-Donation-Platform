import {
  BellRingIcon,
  CalendarCheckIcon,
  GaugeIcon,
  HospitalIcon,
  RouteIcon,
  UsersIcon,
} from "lucide-react";

export const FEATURES = [
  { icon: GaugeIcon, title: "Emergency prioritisation", text: "Critical requests are verified first and contact more donors, faster, than routine ones." },
  { icon: RouteIcon, title: "Location-based matching", text: "Donors are ranked by distance and notified in waves that widen from 5 km up to 50 km." },
  { icon: CalendarCheckIcon, title: "Donor eligibility", text: "Age, weight, recovery period and medical deferrals are checked automatically." },
  { icon: BellRingIcon, title: "Instant notifications", text: "In-app and email alerts reach every matched donor at the same moment." },
  { icon: UsersIcon, title: "No double assignment", text: "A donor is invited once per request and can commit to one request at a time." },
  { icon: HospitalIcon, title: "Verified hospitals", text: "Approved hospitals get automatic verification and can search donors directly." },
];

export default function Features() {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      <h2 className="mb-10 font-heading text-3xl font-semibold tracking-tight">Built for emergencies</h2>
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map(({ icon: Icon, title, text }) => (
          <li key={title} className="space-y-3 rounded-xl border bg-card p-5">
            <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <h3 className="font-heading font-medium">{title}</h3>
            <p className="text-sm text-muted-foreground">{text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
