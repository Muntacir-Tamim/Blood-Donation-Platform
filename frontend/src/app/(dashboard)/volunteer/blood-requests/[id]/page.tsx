import BloodRequestDetailView from "@/components/modules/blood/blood-request-detail";
import { VOLUNTEER_ROUTES } from "@/routes";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BloodRequestDetailView id={id} role="VOLUNTEER" backHref={VOLUNTEER_ROUTES.bloodRequests} />;
}
