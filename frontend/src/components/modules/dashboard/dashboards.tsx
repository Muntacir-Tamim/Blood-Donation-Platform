"use client";

import {
  AlertTriangleIcon,
  ClipboardListIcon,
  DropletsIcon,
  HandHeartIcon,
  HeartPulseIcon,
  HospitalIcon,
  MailOpenIcon,
  UsersIcon,
} from "lucide-react";
import Link from "next/link";
import PageHeader from "@/components/common/page-header";
import StatCard from "@/components/common/stat-card";
import StatusBadge from "@/components/common/status-badge";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { formatBloodGroup } from "@/constants";
import {
  useGetAdminAnalytics,
  useGetDonorDashboard,
  useGetMyEligibility,
  useGetRequesterDashboard,
  useGetVolunteerDashboard,
  useSetAvailability,
} from "@/hooks";
import { cn } from "@/lib/utils";
import {
  ADMIN_ROUTES,
  DONOR_ROUTES,
  HOSPITAL_ROUTES,
  PATIENT_ROUTES,
  VOLUNTEER_ROUTES,
} from "@/routes";
import { formatDate, formatNumber, getErrorMessage } from "@/utils";
import BloodGroupBadge from "../blood/blood-badge";

export function DonorDashboard() {
  const { data, isPending } = useGetDonorDashboard();
  const { data: elig } = useGetMyEligibility();
  const availability = useSetAvailability();
  const d = data?.data;
  const e = elig?.data;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Donor dashboard" description="Your donation activity and availability." />

      {e && !e.profileComplete && (
        <Card className="border-amber-500/50">
          <CardContent className="flex items-center gap-3 pt-6 text-sm">
            <AlertTriangleIcon className="size-5 text-amber-600" />
            <span>
              Your profile is incomplete. Add blood group, date of birth, weight and city so we can match you.{" "}
              <Link className="font-medium underline" href={DONOR_ROUTES.profile}>
                Complete profile
              </Link>
            </span>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Blood group" value={formatBloodGroup(d?.bloodGroup)} icon={DropletsIcon} isLoading={isPending} />
        <StatCard title="Donations" value={formatNumber(d?.totalDonations)} icon={HandHeartIcon} isLoading={isPending} description={`${formatNumber(d?.livesImpacted)} lives impacted`} />
        <StatCard title="Pending invitations" value={formatNumber(d?.invitations.pending)} icon={MailOpenIcon} isLoading={isPending} />
        <StatCard title="Accepted" value={formatNumber(d?.invitations.accepted)} icon={HeartPulseIcon} isLoading={isPending} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Availability</CardTitle>
            <CardDescription>
              When off, you will not receive new invitations and pending ones are withdrawn.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <span className="text-sm font-medium">
              {d?.isAvailable ? "Available to donate" : "Currently unavailable"}
            </span>
            <Switch
              checked={Boolean(d?.isAvailable)}
              disabled={availability.isPending || isPending}
              onCheckedChange={(checked) =>
                availability.mutate(checked, {
                  onError: (err) =>
                    toast.add({ title: "Could not update", description: getErrorMessage(err), type: "error" }),
                })
              }
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Eligibility</CardTitle>
            <CardDescription>
              {d?.lastDonationDate ? `Last donated ${formatDate(d.lastDonationDate)}` : "No donation recorded yet"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {e?.eligible ? (
              <Badge variant="success">Eligible to donate</Badge>
            ) : (
              <>
                <Badge variant="warning">Not eligible right now</Badge>
                <ul className="list-disc pl-5 text-muted-foreground">
                  {e?.reasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </>
            )}
            {d?.nextEligibleDate && <p>Next eligible: {formatDate(d.nextEligibleDate)}</p>}
            {e && e.canDonateTo.length > 0 && (
              <p className="text-muted-foreground">
                You can help patients with: {e.canDonateTo.map(formatBloodGroup).join(", ")}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <Link href={DONOR_ROUTES.invitations} className={cn(buttonVariants(), "w-fit")}>
        View invitations
      </Link>
    </div>
  );
}

function RequestRow({
  r,
  base,
}: {
  r: { id: string; patientName: string; bloodGroup: never; urgency: never; status: never; unitsFulfilled: number; unitsRequired: number; acceptedDonors: number };
  base: string;
}) {
  return (
    <Link
      href={`${base}/${r.id}`}
      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 hover:bg-muted"
    >
      <div className="flex items-center gap-2">
        <BloodGroupBadge group={r.bloodGroup} />
        <span className="font-medium">{r.patientName}</span>
        <StatusBadge kind="urgency" value={r.urgency} />
      </div>
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <span>{r.acceptedDonors} accepted</span>
        <span>
          {r.unitsFulfilled}/{r.unitsRequired} units
        </span>
        <StatusBadge kind="bloodRequest" value={r.status} />
      </div>
    </Link>
  );
}

export function RequesterDashboard({ role }: { role: "PATIENT" | "HOSPITAL" }) {
  const { data, isPending } = useGetRequesterDashboard();
  const d = data?.data;
  const base = role === "PATIENT" ? PATIENT_ROUTES : HOSPITAL_ROUTES;
  const total = Object.values(d?.byStatus ?? {}).reduce((a, b) => a + b, 0);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={role === "PATIENT" ? "Patient dashboard" : "Hospital dashboard"}
        description="Track your blood requests and donor responses."
        actions={
          <Link href={base.newBloodRequest} className={buttonVariants()}>
            New request
          </Link>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total requests" value={formatNumber(total)} icon={ClipboardListIcon} isLoading={isPending} />
        <StatCard title="Active" value={formatNumber((d?.byStatus.PENDING ?? 0) + (d?.byStatus.VERIFIED ?? 0) + (d?.byStatus.MATCHING ?? 0))} icon={HeartPulseIcon} isLoading={isPending} />
        <StatCard title="Fulfilled" value={formatNumber(d?.byStatus.FULFILLED)} icon={HandHeartIcon} isLoading={isPending} />
        <StatCard title="Units received" value={`${d?.unitsFulfilled ?? 0}/${d?.unitsRequired ?? 0}`} icon={DropletsIcon} isLoading={isPending} />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Active requests</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {d?.activeRequests.length ? (
            d.activeRequests.map((r) => (
              <RequestRow key={r.id} r={r as never} base={base.bloodRequests} />
            ))
          ) : (
            <p className="text-sm text-muted-foreground">No active requests.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function VolunteerDashboard() {
  const { data, isPending } = useGetVolunteerDashboard();
  const d = data?.data;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Volunteer dashboard" description="Requests that need your attention." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Awaiting verification" value={formatNumber(d?.pendingVerification)} icon={ClipboardListIcon} isLoading={isPending} />
        <StatCard title="Active critical" value={formatNumber(d?.activeCritical)} icon={AlertTriangleIcon} isLoading={isPending} />
        <StatCard title="Donors to confirm" value={formatNumber(d?.donorsAwaitingConfirmation)} icon={HandHeartIcon} isLoading={isPending} />
        <StatCard title="Verified by me" value={formatNumber(d?.verifiedByMe)} icon={HeartPulseIcon} isLoading={isPending} />
      </div>
      <Link href={VOLUNTEER_ROUTES.bloodRequests} className={cn(buttonVariants(), "w-fit")}>
        Review requests
      </Link>
    </div>
  );
}

function Bars({ items }: { items: { label: string; value: number }[] }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="flex h-40 items-end gap-1">
      {items.map((i) => (
        <div key={i.label} className="flex flex-1 flex-col items-center gap-1" title={`${i.label}: ${i.value}`}>
          <div className="w-full rounded-t bg-primary/80" style={{ height: `${(i.value / max) * 100}%`, minHeight: i.value ? 4 : 1 }} />
        </div>
      ))}
    </div>
  );
}

export function AdminDashboard() {
  const { data, isPending } = useGetAdminAnalytics({ days: 30 });
  const d = data?.data;
  const users = d?.users ?? {};
  const csvUrl = `${process.env.NEXT_PUBLIC_API_BASE_URL}/analytics/admin/report.csv?days=30`;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Admin dashboard"
        description="Last 30 days."
        actions={
          <a href={csvUrl} className={buttonVariants({ variant: "outline" })}>
            Download CSV report
          </a>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Requests" value={formatNumber(d?.requests.total)} icon={ClipboardListIcon} isLoading={isPending} description={`${d?.requests.pendingVerification ?? 0} awaiting verification`} />
        <StatCard title="Active critical" value={formatNumber(d?.requests.activeCritical)} icon={AlertTriangleIcon} isLoading={isPending} />
        <StatCard title="Fulfillment rate" value={`${Math.round((d?.requests.fulfillmentRate ?? 0) * 100)}%`} icon={HeartPulseIcon} isLoading={isPending} description={`avg ${d?.requests.avgFulfillmentHours ?? 0} h to fulfil`} />
        <StatCard title="Donations" value={formatNumber(d?.donations.total)} icon={HandHeartIcon} isLoading={isPending} description={`${d?.requests.unitsFulfilled ?? 0}/${d?.requests.unitsRequired ?? 0} units`} />
        <StatCard title="Donors" value={formatNumber(users.DONOR)} icon={DropletsIcon} isLoading={isPending} />
        <StatCard title="Patients" value={formatNumber(users.PATIENT)} icon={UsersIcon} isLoading={isPending} />
        <StatCard title="Hospitals" value={formatNumber(users.HOSPITAL)} icon={HospitalIcon} isLoading={isPending} description={`${d?.pendingHospitals ?? 0} pending approval`} />
        <StatCard title="Volunteers" value={formatNumber(users.VOLUNTEER)} icon={UsersIcon} isLoading={isPending} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Requests per day</CardTitle>
          </CardHeader>
          <CardContent>
            <Bars items={(d?.requestSeries ?? []).map((s) => ({ label: s.date, value: s.count }))} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Donations per day</CardTitle>
          </CardHeader>
          <CardContent>
            <Bars items={(d?.donations.series ?? []).map((s) => ({ label: s.date, value: s.count }))} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Blood group supply vs demand</CardTitle>
          <CardDescription>Available donors compared to units requested.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {d?.bloodGroups.map((g) => (
              <div key={g.bloodGroup} className="rounded-lg border p-3 text-sm">
                <div className="mb-1 flex items-center justify-between">
                  <BloodGroupBadge group={g.bloodGroup} />
                  {g.unitsRequired > g.availableDonors && <Badge variant="warning">Shortage</Badge>}
                </div>
                <p>{g.availableDonors} available / {g.registeredDonors} registered</p>
                <p className="text-muted-foreground">
                  {g.unitsFulfilled}/{g.unitsRequired} units fulfilled
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-2">
        <Link href={ADMIN_ROUTES.bloodRequests} className={buttonVariants()}>
          Blood requests
        </Link>
        <Link href={ADMIN_ROUTES.hospitals} className={buttonVariants({ variant: "outline" })}>
          Hospitals
        </Link>
      </div>
    </div>
  );
}
