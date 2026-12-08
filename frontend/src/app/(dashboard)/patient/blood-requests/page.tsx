import BloodRequestList from "@/components/modules/blood/blood-request-list";
import { PATIENT_ROUTES } from "@/routes";

export default function Page() {
  return (
    <BloodRequestList
      scope="mine"
      basePath={PATIENT_ROUTES.bloodRequests}
      title="My blood requests"
      description="Track the requests you created."
      canCreate
    />
  );
}
