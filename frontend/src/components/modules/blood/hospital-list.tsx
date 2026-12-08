"use client";

import { HospitalIcon } from "lucide-react";
import { useState } from "react";
import EmptyState from "@/components/common/empty-state";
import FilterBar from "@/components/common/filter-bar";
import PageHeader from "@/components/common/page-header";
import StatusBadge from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import TablePagination from "@/components/ui/table-pagination";
import { toast } from "@/components/ui/toast";
import { DEFAULT_PAGE, HOSPITAL_VERIFICATION_OPTIONS } from "@/constants";
import { useGetHospitals, useReviewHospital, useUrlPage, useUrlState } from "@/hooks";
import type { Hospital, HospitalVerificationStatus } from "@/types";
import { formatDate, getErrorMessage } from "@/utils";
import ReasonDialog from "./reason-dialog";

export default function HospitalList() {
  const [page, setPage] = useUrlPage(DEFAULT_PAGE);
  const [search, setSearch] = useUrlState<string>("search", "");
  const [status, setStatus] = useUrlState<HospitalVerificationStatus | "">("status", "");
  const [rejecting, setRejecting] = useState<Hospital | null>(null);
  const review = useReviewHospital();
  const { data, isPending, isError, error } = useGetHospitals({
    page,
    limit: 10,
    searchTerm: search,
    verificationStatus: status,
  });
  const rows = data?.data ?? [];

  const act = (h: Hospital, payload: { status: "APPROVED" | "REJECTED"; rejectionReason?: string }) =>
    review.mutate(
      { id: h.id, payload },
      {
        onSuccess: () => {
          setRejecting(null);
          toast.add({ title: `Hospital ${payload.status.toLowerCase()}`, type: "success" });
        },
        onError: (err) =>
          toast.add({ title: "Could not update", description: getErrorMessage(err), type: "error" }),
      },
    );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Hospitals" description="Approve hospitals so their requests are verified automatically." />
      <FilterBar
        search={{ value: search, onChange: (v) => { setSearch(v); setPage(DEFAULT_PAGE); }, placeholder: "Search name, email, city or registration no." }}
        filters={[{ key: "status", label: "Status", value: status, onChange: (v) => { setStatus(v as HospitalVerificationStatus | ""); setPage(DEFAULT_PAGE); }, options: HOSPITAL_VERIFICATION_OPTIONS }]}
        onReset={() => { setSearch(""); setStatus(""); setPage(DEFAULT_PAGE); }}
      />
      {isPending ? (
        <Skeleton className="h-60 w-full rounded-xl" />
      ) : isError ? (
        <EmptyState title="Could not load hospitals" description={getErrorMessage(error)} />
      ) : rows.length === 0 ? (
        <EmptyState icon={HospitalIcon} title="No hospitals found" />
      ) : (
        <>
          <div className="rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Hospital</TableHead>
                  <TableHead className="hidden md:table-cell">Registration no.</TableHead>
                  <TableHead className="hidden md:table-cell">City</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden lg:table-cell">Registered</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((h) => (
                  <TableRow key={h.id}>
                    <TableCell>
                      <span className="block font-medium">{h.name}</span>
                      <span className="block text-xs text-muted-foreground">{h.email}</span>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{h.registrationNumber ?? "—"}</TableCell>
                    <TableCell className="hidden md:table-cell">{h.city ?? "—"}</TableCell>
                    <TableCell><StatusBadge kind="hospital" value={h.verificationStatus} /></TableCell>
                    <TableCell className="hidden lg:table-cell">{formatDate(h.createdAt)}</TableCell>
                    <TableCell className="space-x-2 text-right">
                      {h.verificationStatus !== "APPROVED" && (
                        <Button size="sm" disabled={review.isPending} onClick={() => act(h, { status: "APPROVED" })}>Approve</Button>
                      )}
                      {h.verificationStatus !== "REJECTED" && (
                        <Button size="sm" variant="outline" onClick={() => setRejecting(h)}>Reject</Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <TablePagination page={page} totalPages={data?.meta?.totalPages ?? 1} handlePageChange={setPage} />
        </>
      )}
      <ReasonDialog
        open={Boolean(rejecting)}
        onOpenChange={(o) => !o && setRejecting(null)}
        title={`Reject ${rejecting?.name ?? "hospital"}`}
        description="The hospital will see this reason."
        confirmText="Reject hospital"
        isLoading={review.isPending}
        onConfirm={(reason) => rejecting && act(rejecting, { status: "REJECTED", rejectionReason: reason })}
      />
    </div>
  );
}
