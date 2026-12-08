"use client";

import { DropletsIcon } from "lucide-react";
import EmptyState from "@/components/common/empty-state";
import FilterBar from "@/components/common/filter-bar";
import PageHeader from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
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
import { BLOOD_GROUP_OPTIONS, DEFAULT_PAGE } from "@/constants";
import { useGetDonors, useUrlPage, useUrlState } from "@/hooks";
import { formatDate, getErrorMessage } from "@/utils";
import BloodGroupBadge from "./blood-badge";

export default function DonorList() {
  const [page, setPage] = useUrlPage(DEFAULT_PAGE);
  const [search, setSearch] = useUrlState<string>("search", "");
  const [group, setGroup] = useUrlState<string>("group", "");
  const [available, setAvailable] = useUrlState<string>("available", "");
  const { data, isPending, isError, error } = useGetDonors({
    page,
    limit: 10,
    searchTerm: search,
    bloodGroup: group,
    isAvailable: available,
  });
  const rows = data?.data ?? [];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Donors" description="All registered donors." />
      <FilterBar
        search={{ value: search, onChange: (v) => { setSearch(v); setPage(DEFAULT_PAGE); }, placeholder: "Search name, email or phone" }}
        filters={[
          { key: "group", label: "Blood group", value: group, onChange: (v) => { setGroup(v); setPage(DEFAULT_PAGE); }, options: BLOOD_GROUP_OPTIONS },
          { key: "available", label: "Availability", value: available, onChange: (v) => { setAvailable(v); setPage(DEFAULT_PAGE); }, options: [{ value: "true", label: "Available" }, { value: "false", label: "Unavailable" }] },
        ]}
        onReset={() => { setSearch(""); setGroup(""); setAvailable(""); setPage(DEFAULT_PAGE); }}
      />
      {isPending ? (
        <Skeleton className="h-60 w-full rounded-xl" />
      ) : isError ? (
        <EmptyState title="Could not load donors" description={getErrorMessage(error)} />
      ) : rows.length === 0 ? (
        <EmptyState icon={DropletsIcon} title="No donors found" />
      ) : (
        <>
          <div className="rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Donor</TableHead>
                  <TableHead>Blood</TableHead>
                  <TableHead className="hidden md:table-cell">City</TableHead>
                  <TableHead>Availability</TableHead>
                  <TableHead className="hidden md:table-cell">Donations</TableHead>
                  <TableHead className="hidden lg:table-cell">Last donation</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell>
                      <span className="block font-medium">{d.name}</span>
                      <span className="block text-xs text-muted-foreground">{d.contactNumber ?? d.email}</span>
                    </TableCell>
                    <TableCell><BloodGroupBadge group={d.bloodGroup} /></TableCell>
                    <TableCell className="hidden md:table-cell">{d.city ?? "—"}</TableCell>
                    <TableCell>
                      <Badge variant={d.isAvailable ? "success" : "muted"}>{d.isAvailable ? "Available" : "Unavailable"}</Badge>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{d.totalDonations}</TableCell>
                    <TableCell className="hidden lg:table-cell">{d.lastDonationDate ? formatDate(d.lastDonationDate) : "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <TablePagination page={page} totalPages={data?.meta?.totalPages ?? 1} handlePageChange={setPage} />
        </>
      )}
    </div>
  );
}
