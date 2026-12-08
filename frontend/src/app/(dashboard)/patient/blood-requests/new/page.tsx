import BloodRequestForm from "@/components/modules/blood/blood-request-form";
import { PATIENT_ROUTES } from "@/routes";

export default function Page() {
  return <BloodRequestForm role="PATIENT" basePath={PATIENT_ROUTES.bloodRequests} />;
}
