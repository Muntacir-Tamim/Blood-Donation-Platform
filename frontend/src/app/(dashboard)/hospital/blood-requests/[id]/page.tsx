import BloodRequestDetailView from "@/components/modules/blood/blood-request-detail";
import { HOSPITAL_ROUTES } from "@/routes";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BloodRequestDetailView id={id} role="HOSPITAL" backHref={HOSPITAL_ROUTES.bloodRequests} />;
}
