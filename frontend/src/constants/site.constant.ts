export const SITE = {
  name: "LifeLink",
  fullName: "Blood Donation & Emergency Assistance Platform",
  tagline: "Find compatible blood donors nearby, in minutes, when it matters most.",
  email: "support@example.com",
  phone: "+880 1700-000000",
  address: "Chattogram, Bangladesh",
  hours: "Emergency desk open 24/7",
} as const;

export const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "How it works", href: "/services" },
  { label: "About us", href: "/about-us" },
  { label: "Contact", href: "/contact-us" },
] as const;

export const HOW_IT_WORKS = [
  {
    title: "Create a blood request",
    description:
      "Patients and hospitals post the blood group, units, urgency and location.",
  },
  {
    title: "Request is verified",
    description:
      "Trusted hospitals are verified instantly; others are checked by an admin or volunteer.",
  },
  {
    title: "Compatible donors are notified",
    description:
      "We match blood compatibility, eligibility and distance, then notify donors in widening waves.",
  },
  {
    title: "Donate and complete",
    description:
      "A donor accepts, donates and the hospital confirms. The request completes automatically.",
  },
] as const;
