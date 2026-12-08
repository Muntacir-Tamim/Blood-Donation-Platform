"use client";

import { ClipboardListIcon, PlusIcon } from "lucide-react";
import Link from "next/link";
import EmptyState from "@/components/common/empty-state";
import FilterBar from "@/components/common/filter-bar";
import PageHeader from "@/components/common/page-header";
import StatusBadge from "@/components/common/status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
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
import {
  BLOOD_GROUP_OPTIONS,
  BLOOD_REQUEST_STATUS_OPTIONS,
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
  URGENCY_FILTER_OPTIONS,
} from "@/constants";
import {
  useGetAllBloodRequests,
  useGetMyBloodRequests,
  useUrlPage,
  useUrlState,
} from "@/hooks";
import { cn } from "@/lib/utils";
import type { BloodGroup, BloodRequestStatus, Urgency } from "@/types";
import { formatDateTime, getErrorMessage } from "@/utils";
import BloodGroupBadge from "./blood-badge";

interface Props {
  scope: "mine" | "all";
  basePath: string;
  title: string;
  description: string;
  canCreate?: boolean;
}

function Rows({
  scope,
  params,
  basePath,
  onPage,
  page,
}: {
  scope: "mine" | "all";
  params: Parameters<typeof useGetAllBloodRequests>[0];
  basePath: string;
  page: number;
  onPage: (p: number) => void;
}) {
  const mine = useGetMyBloodRequests(scope === "mine" ? params : undefined);
  const all = useGetAllBloodRequests(scope === "all" ? params : undefined);
  const q = scope === "mine" ? mine : all;
  const rows = q.data?.data ?? [];

  if (q.isError) {
    return (
      <EmptyState
        title="Could not load requests"
        description={getErrorMessage(q.error)}
        action={<Button variant="outline" onClick={() => q.refetch()}>Try again</Button>}
      />
    );
  }
  if (!q.isPending && rows.length === 0) {
    return <EmptyState icon={ClipboardListIcon} title="No blood requests found" />;
  }

  return (
    <>
      <div className="rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Patient</TableHead>
              <TableHead>Blood</TableHead>
              <TableHead>Urgency</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden md:table-cell">Progress</TableHead>
              <TableHead className="hidden lg:table-cell">Hospital</TableHead>
              <TableHead className="hidden lg:table-cell">Needed by</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {q.isPending
              ? Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={8}>
                      <Skeleton className="h-6 w-full" />
                    </TableCell>
                  </TableRow>
                ))
              : rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{r.patientName}</TableCell>
                    <TableCell>
                      <BloodGroupBadge group={r.bloodGroup} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge kind="urgency" value={r.urgency} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge kind="bloodRequest" value={r.status} />
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {r.unitsFulfilled}/{r.unitsRequired} units
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      {r.hospitalName}, {r.city}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      {formatDateTime(r.neededBy)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Link
                        href={`${basePath}/${r.id}`}
                        className={buttonVariants({ variant: "outline", size: "sm" })}
                      >
                        View
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
          </TableBody>
        </Table>
      </div>
      <TablePagination
        page={page}
        totalPages={q.data?.meta?.totalPages ?? 1}
        handlePageChange={onPage as never}
      />
    </>
  );
}

export default function BloodRequestList({
  scope,
  basePath,
  title,
  description,
  canCreate,
}: Props) {
  const [page, setPage] = useUrlPage(DEFAULT_PAGE);
  const [search, setSearch] = useUrlState<string>("search", "");
  const [status, setStatus] = useUrlState<BloodRequestStatus | "">("status", "");
  const [urgency, setUrgency] = useUrlState<Urgency | "">("urgency", "");
  const [group, setGroup] = useUrlState<BloodGroup | "">("group", "");

  const reset = () => {
    setSearch("");
    setStatus("");
    setUrgency("");
    setGroup("");
    setPage(DEFAULT_PAGE);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={title}
        description={description}
        actions={
          canCreate ? (
            <Link href={`${basePath}/new`} className={cn(buttonVariants())}>
              <PlusIcon />
              New request
            </Link>
          ) : undefined
        }
      />
      <FilterBar
        search={{
          value: search,
          onChange: (v) => {
            setSearch(v);
            setPage(DEFAULT_PAGE);
          },
          placeholder: "Search patient, hospital or city",
        }}
        filters={[
          {
            key: "status",
            label: "Status",
            value: status,
            onChange: (v) => {
              setStatus(v as BloodRequestStatus | "");
              setPage(DEFAULT_PAGE);
            },
            options: BLOOD_REQUEST_STATUS_OPTIONS,
          },
          {
            key: "urgency",
            label: "Urgency",
            value: urgency,
            onChange: (v) => {
              setUrgency(v as Urgency | "");
              setPage(DEFAULT_PAGE);
            },
            options: URGENCY_FILTER_OPTIONS,
          },
          {
            key: "group",
            label: "Blood group",
            value: group,
            onChange: (v) => {
              setGroup(v as BloodGroup | "");
              setPage(DEFAULT_PAGE);
            },
            options: BLOOD_GROUP_OPTIONS,
          },
        ]}
        onReset={reset}
      />
      <Rows
        scope={scope}
        basePath={basePath}
        page={page}
        onPage={setPage}
        params={{
          page,
          limit: DEFAULT_PAGE_SIZE,
          searchTerm: search,
          status,
          urgency,
          bloodGroup: group,
          sortBy: "createdAt",
          sortOrder: "desc",
        }}
      />
    </div>
  );
}
