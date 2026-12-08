import BloodRequestList from "@/components/modules/blood/blood-request-list";
import { HOSPITAL_ROUTES } from "@/routes";

export default function Page() {
  return (
    <BloodRequestList
      scope="mine"
      basePath={HOSPITAL_ROUTES.bloodRequests}
      title="Blood requests"
      description="Requests created by or for your hospital."
      canCreate
    />
  );
}
