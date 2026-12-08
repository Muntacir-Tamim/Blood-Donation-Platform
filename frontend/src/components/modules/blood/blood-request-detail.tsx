"use client";

import { useState } from "react";
import EmptyState from "@/components/common/empty-state";
import InfoRow from "@/components/common/info-row";
import PageHeader from "@/components/common/page-header";
import StatusBadge from "@/components/common/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import ConfirmDialog from "@/components/common/confirm-dialog";
import {
  useCancelBloodRequest,
  useConfirmDonation,
  useGetBloodRequest,
  useMarkNoShow,
  useRejectBloodRequest,
  useRematchBloodRequest,
  useVerifyBloodRequest,
} from "@/hooks";
import type { RequestMatch, UserRole } from "@/types";
import { formatDateTime, getErrorMessage, humanizeEnum } from "@/utils";
import BloodGroupBadge from "./blood-badge";
import ReasonDialog from "./reason-dialog";

type Dialog = "reject" | "cancel" | null;

export default function BloodRequestDetailView({
  id,
  role,
  backHref,
}: {
  id: string;
  role: UserRole;
  backHref: string;
}) {
  const { data, isPending, isError, error } = useGetBloodRequest(id);
  const verify = useVerifyBloodRequest();
  const reject = useRejectBloodRequest();
  const cancel = useCancelBloodRequest();
  const rematch = useRematchBloodRequest();
  const confirmDonation = useConfirmDonation();
  const noShow = useMarkNoShow();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [donated, setDonated] = useState<RequestMatch | null>(null);

  if (isPending) return <Skeleton className="h-96 w-full rounded-xl" />;
  if (isError || !data) {
    return <EmptyState title="Could not load the request" description={getErrorMessage(error)} />;
  }

  const r = data.data;
  const staff = role === "ADMIN" || role === "VOLUNTEER";
  const canModerate = staff && r.status === "PENDING";
  const open = ["PENDING", "VERIFIED", "MATCHING"].includes(r.status);
  const canCancel = open && role !== "VOLUNTEER" && role !== "DONOR";
  const canRematch = staff && ["VERIFIED", "MATCHING"].includes(r.status);
  const canConfirm = role !== "PATIENT" && role !== "DONOR";
  const pct = Math.min(100, Math.round((r.unitsFulfilled / r.unitsRequired) * 100));

  const onError = (title: string) => (err: unknown) =>
    toast.add({ title, description: getErrorMessage(err), type: "error" });

  const actions = (
    <div className="flex flex-wrap gap-2">
      {canModerate && (
        <>
          <Button
            disabled={verify.isPending}
            onClick={() =>
              verify.mutate(r.id, {
                onSuccess: () => toast.add({ title: "Request verified", type: "success" }),
                onError: onError("Could not verify"),
              })
            }
          >
            Verify & notify donors
          </Button>
          <Button variant="destructive" onClick={() => setDialog("reject")}>
            Reject
          </Button>
        </>
      )}
      {canRematch && (
        <Button
          variant="outline"
          disabled={rematch.isPending}
          onClick={() =>
            rematch.mutate(r.id, {
              onSuccess: (res) =>
                toast.add({
                  title: "Extra wave sent",
                  description: `${res.data.notified} donor(s) notified within ${res.data.radiusKm} km`,
                  type: "success",
                }),
              onError: onError("No extra wave sent"),
            })
          }
        >
          Notify more donors
        </Button>
      )}
      {canCancel && (
        <Button variant="outline" onClick={() => setDialog("cancel")}>
          Cancel request
        </Button>
      )}
    </div>
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={`${r.patientName} needs ${r.unitsRequired} unit(s)`}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <BloodGroupBadge group={r.bloodGroup} />
            <StatusBadge kind="urgency" value={r.urgency} />
            <StatusBadge kind="bloodRequest" value={r.status} />
          </span>
        }
        backHref={backHref}
        backLabel="Requests"
        actions={actions}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Request details</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-4 sm:grid-cols-2">
              <InfoRow label="Component">{humanizeEnum(r.component)}</InfoRow>
              <InfoRow label="Needed by">{formatDateTime(r.neededBy)}</InfoRow>
              <InfoRow label="Hospital">{r.hospitalName}</InfoRow>
              <InfoRow label="Location">
                {r.address}, {r.city}
              </InfoRow>
              <InfoRow label="Contact">{r.contactNumber ?? "—"}</InfoRow>
              <InfoRow label="Created">{formatDateTime(r.createdAt)}</InfoRow>
              {r.createdBy && (
                <InfoRow label="Requested by">
                  {r.createdBy.name} ({humanizeEnum(r.createdBy.role)})
                </InfoRow>
              )}
              {r.note && <InfoRow label="Note">{r.note}</InfoRow>}
              {r.rejectionReason && (
                <InfoRow label="Rejection reason">{r.rejectionReason}</InfoRow>
              )}
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Progress</CardTitle>
            <CardDescription>
              {r.unitsFulfilled} of {r.unitsRequired} unit(s) donated
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
            </div>
            <dl className="grid grid-cols-2 gap-3">
              <InfoRow label="Search wave">{r.currentWave}</InfoRow>
              <InfoRow label="Radius">{r.searchRadiusKm} km</InfoRow>
              <InfoRow label="Last wave">{r.lastWaveAt ? formatDateTime(r.lastWaveAt) : "—"}</InfoRow>
              <InfoRow label="Donors asked">{r._count?.matches ?? 0}</InfoRow>
            </dl>
          </CardContent>
        </Card>
      </div>

      {data.data.matches && (
        <Card>
          <CardHeader>
            <CardTitle>Donors</CardTitle>
            <CardDescription>
              {staff
                ? "Everyone who was invited, ranked by match score."
                : "Donor contact details appear after they accept."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.data.matches.length === 0 ? (
              <EmptyState title="No donors notified yet" />
            ) : (
              <div className="rounded-xl border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Donor</TableHead>
                      <TableHead>Blood</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="hidden md:table-cell">Distance</TableHead>
                      <TableHead className="hidden md:table-cell">Wave</TableHead>
                      <TableHead className="hidden lg:table-cell">Contact</TableHead>
                      <TableHead />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.data.matches.map((m) => (
                      <TableRow key={m.id}>
                        <TableCell className="font-medium">{m.donor.name}</TableCell>
                        <TableCell>
                          <BloodGroupBadge group={m.donor.bloodGroup} />
                        </TableCell>
                        <TableCell>
                          <StatusBadge kind="match" value={m.status} />
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          {m.distanceKm != null ? `${m.distanceKm.toFixed(1)} km` : "same city"}
                        </TableCell>
                        <TableCell className="hidden md:table-cell">{m.wave}</TableCell>
                        <TableCell className="hidden lg:table-cell">
                          {m.donor.contactNumber ?? "—"}
                        </TableCell>
                        <TableCell className="space-x-2 text-right">
                          {canConfirm && m.status === "ACCEPTED" && (
                            <>
                              <Button size="sm" onClick={() => setDonated(m)}>
                                Confirm donation
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={noShow.isPending}
                                onClick={() =>
                                  noShow.mutate(
                                    { matchId: m.id },
                                    {
                                      onSuccess: () =>
                                        toast.add({
                                          title: "Marked as no-show",
                                          description: "Searching for a replacement donor.",
                                          type: "info",
                                        }),
                                      onError: onError("Could not update"),
                                    },
                                  )
                                }
                              >
                                No-show
                              </Button>
                            </>
                          )}
                          {m.status === "DONATED" && <Badge variant="success">Done</Badge>}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <ReasonDialog
        open={dialog === "reject"}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Reject this request"
        description="The requester will be told why."
        confirmText="Reject request"
        isLoading={reject.isPending}
        onConfirm={(reason) =>
          reject.mutate(
            { id: r.id, reason },
            {
              onSuccess: () => {
                setDialog(null);
                toast.add({ title: "Request rejected", type: "success" });
              },
              onError: onError("Could not reject"),
            },
          )
        }
      />
      <ReasonDialog
        open={dialog === "cancel"}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Cancel this request"
        description="Donors who accepted will be told the request was cancelled."
        confirmText="Cancel request"
        required={false}
        isLoading={cancel.isPending}
        onConfirm={(reason) =>
          cancel.mutate(
            { id: r.id, reason: reason || undefined },
            {
              onSuccess: () => {
                setDialog(null);
                toast.add({ title: "Request cancelled", type: "success" });
              },
              onError: onError("Could not cancel"),
            },
          )
        }
      />
      <ConfirmDialog
        open={Boolean(donated)}
        onOpenChange={(o) => !o && setDonated(null)}
        title="Confirm this donation?"
        description={`${donated?.donor.name ?? "The donor"} physically donated one unit. This updates the donor's history and the request progress.`}
        confirmText="Confirm donation"
        isLoading={confirmDonation.isPending}
        onConfirm={() =>
          donated &&
          confirmDonation.mutate(
            { matchId: donated.id },
            {
              onSuccess: () => {
                setDonated(null);
                toast.add({ title: "Donation confirmed", type: "success" });
              },
              onError: onError("Could not confirm"),
            },
          )
        }
      />
    </div>
  );
}
