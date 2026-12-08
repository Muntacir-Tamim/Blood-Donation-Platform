import BloodRequestForm from "@/components/modules/blood/blood-request-form";
import { HOSPITAL_ROUTES } from "@/routes";

export default function Page() {
  return <BloodRequestForm role="HOSPITAL" basePath={HOSPITAL_ROUTES.bloodRequests} />;
}
