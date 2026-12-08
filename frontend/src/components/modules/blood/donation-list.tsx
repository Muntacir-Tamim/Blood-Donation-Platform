"use client";

import { HandHeartIcon } from "lucide-react";
import { useState } from "react";
import EmptyState from "@/components/common/empty-state";
import PageHeader from "@/components/common/page-header";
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
import { useGetDonations, useGetMyDonations } from "@/hooks";
import { formatDateTime, getErrorMessage } from "@/utils";
import BloodGroupBadge from "./blood-badge";

export default function DonationList({ scope }: { scope: "mine" | "all" }) {
  const [page, setPage] = useState(1);
  const mine = useGetMyDonations(scope === "mine" ? { page, limit: 10 } : undefined);
  const all = useGetDonations(scope === "all" ? { page, limit: 10 } : undefined);
  const q = scope === "mine" ? mine : all;
  const rows = q.data?.data ?? [];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={scope === "mine" ? "My donations" : "Donations"}
        description={
          scope === "mine"
            ? "Every donation confirmed by a hospital or coordinator."
            : "Confirmed donations."
        }
      />
      {q.isPending ? (
        <Skeleton className="h-60 w-full rounded-xl" />
      ) : q.isError ? (
        <EmptyState title="Could not load donations" description={getErrorMessage(q.error)} />
      ) : rows.length === 0 ? (
        <EmptyState icon={HandHeartIcon} title="No donations yet" />
      ) : (
        <>
          <div className="rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  {scope === "all" && <TableHead>Donor</TableHead>}
                  <TableHead>Blood</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Hospital</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell>{formatDateTime(d.donatedAt)}</TableCell>
                    {scope === "all" && <TableCell>{d.donor?.name ?? "—"}</TableCell>}
                    <TableCell>
                      <BloodGroupBadge group={d.donor?.bloodGroup ?? d.request.bloodGroup} />
                    </TableCell>
                    <TableCell>{d.request.patientName}</TableCell>
                    <TableCell>
                      {d.request.hospitalName}, {d.request.city}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <TablePagination
            page={page}
            totalPages={q.data?.meta?.totalPages ?? 1}
            handlePageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
