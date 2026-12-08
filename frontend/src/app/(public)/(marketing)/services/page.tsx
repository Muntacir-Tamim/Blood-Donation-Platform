import CallToAction from "@/components/modules/homepage/CallToAction";
import Features from "@/components/modules/homepage/Features";
import HowItWorks from "@/components/modules/homepage/HowItWorks";
import { createMetadata } from "@/lib/metadata";

export const metadata = createMetadata({
  title: "How it works",
  description: "How blood requests are verified, matched and fulfilled.",
  path: "/services",
});

export default function HowItWorksPage() {
  return (
    <>
      <HowItWorks />
      <Features />
      <CallToAction />
    </>
  );
}
