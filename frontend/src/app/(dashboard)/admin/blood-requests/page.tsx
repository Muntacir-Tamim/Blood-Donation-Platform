import BloodRequestList from "@/components/modules/blood/blood-request-list";
import { ADMIN_ROUTES } from "@/routes";

export default function Page() {
  return (
    <BloodRequestList
      scope="all"
      basePath={ADMIN_ROUTES.bloodRequests}
      title="Blood requests"
      description="Verify, monitor and escalate every blood request."
    />
  );
}
