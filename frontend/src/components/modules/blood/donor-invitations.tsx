"use client";

import { MailOpenIcon } from "lucide-react";
import { useState } from "react";
import EmptyState from "@/components/common/empty-state";
import PageHeader from "@/components/common/page-header";
import StatusBadge from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import TablePagination from "@/components/ui/table-pagination";
import { toast } from "@/components/ui/toast";
import { useGetMyMatches, useRespondToMatch } from "@/hooks";
import type { DonorMatch } from "@/types";
import { formatDateTime, getErrorMessage, humanizeEnum } from "@/utils";
import BloodGroupBadge from "./blood-badge";
import ReasonDialog from "./reason-dialog";

function InvitationCard({ m }: { m: DonorMatch }) {
  const respond = useRespondToMatch();
  const [declining, setDeclining] = useState(false);
  const r = m.request;
  const open = m.status === "NOTIFIED";

  const send = (action: "ACCEPT" | "DECLINE", reason?: string) =>
    respond.mutate(
      { matchId: m.id, action, reason },
      {
        onSuccess: () => {
          setDeclining(false);
          toast.add({
            title: action === "ACCEPT" ? "Thank you for helping!" : "Invitation declined",
            description:
              action === "ACCEPT"
                ? "Please go to the hospital. They will confirm your donation."
                : undefined,
            type: "success",
          });
        },
        onError: (err) =>
          toast.add({
            title: "Could not respond",
            description: getErrorMessage(err),
            type: "error",
          }),
      },
    );

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <BloodGroupBadge group={r.bloodGroup} />
            <StatusBadge kind="urgency" value={r.urgency} />
            <StatusBadge kind="match" value={m.status} />
          </div>
          <p className="font-medium">
            {r.patientName} needs {r.unitsRequired} unit(s) of {humanizeEnum(r.component).toLowerCase()}
          </p>
          <p className="text-sm text-muted-foreground">
            {r.hospitalName}, {r.address}, {r.city}
            {m.distanceKm != null ? ` · ${m.distanceKm.toFixed(1)} km away` : ""}
          </p>
          <p className="text-sm text-muted-foreground">
            Needed by {formatDateTime(r.neededBy)} · {r.unitsFulfilled}/{r.unitsRequired} donated
          </p>
          {m.status === "ACCEPTED" && r.contactNumber && (
            <p className="text-sm">Contact at the hospital: {r.contactNumber}</p>
          )}
          {r.note && <p className="text-sm text-muted-foreground">{r.note}</p>}
        </div>
        {open && (
          <div className="flex gap-2">
            <Button disabled={respond.isPending} onClick={() => send("ACCEPT")}>
              Accept
            </Button>
            <Button variant="outline" onClick={() => setDeclining(true)}>
              Decline
            </Button>
          </div>
        )}
      </CardContent>
      <ReasonDialog
        open={declining}
        onOpenChange={setDeclining}
        title="Decline this request"
        description="Others will be asked instead."
        confirmText="Decline"
        required={false}
        isLoading={respond.isPending}
        onConfirm={(reason) => send("DECLINE", reason || undefined)}
      />
    </Card>
  );
}

export default function DonorInvitations() {
  const [page, setPage] = useState(1);
  const { data, isPending, isError, error } = useGetMyMatches({ page, limit: 10 });
  const items = data?.data ?? [];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Invitations"
        description="Blood requests near you that match your blood group. Accept only if you can reach the hospital."
      />
      {isPending ? (
        <Skeleton className="h-40 w-full rounded-xl" />
      ) : isError ? (
        <EmptyState title="Could not load invitations" description={getErrorMessage(error)} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={MailOpenIcon}
          title="No invitations yet"
          description="Keep your profile complete and availability on. We will notify you when someone nearby needs your blood group."
        />
      ) : (
        <>
          <div className="flex flex-col gap-4">
            {items.map((m) => (
              <InvitationCard key={m.id} m={m} />
            ))}
          </div>
          <TablePagination
            page={page}
            totalPages={data?.meta?.totalPages ?? 1}
            handlePageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
