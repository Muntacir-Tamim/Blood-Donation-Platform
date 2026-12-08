import BloodRequestList from "@/components/modules/blood/blood-request-list";
import { VOLUNTEER_ROUTES } from "@/routes";

export default function Page() {
  return (
    <BloodRequestList
      scope="all"
      basePath={VOLUNTEER_ROUTES.bloodRequests}
      title="Blood requests"
      description="Verify requests and coordinate donors."
    />
  );
}
