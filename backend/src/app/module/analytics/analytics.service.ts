import httpStatus from "http-status";
import { ALL_BLOOD_GROUPS } from "../../lib/bloodCompatibility";
import { ELIGIBILITY_RULES } from "../../lib/donorEligibility";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import type { IRequestUser } from "../auth/auth.interface";

const DAY_MS = 24 * 60 * 60 * 1000;

const parseRange = (query: { days?: string; from?: string; to?: string }) => {
  if (query.from || query.to) {
    const from = new Date(query.from ?? 0);
    const to = query.to ? new Date(query.to) : new Date();
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()))
      throw new AppError(httpStatus.BAD_REQUEST, "Invalid date range");
    return { from, to };
  }
  const days = Math.min(Math.max(Number.parseInt(query.days ?? "30", 10) || 30, 1), 365);
  const to = new Date();
  return { from: new Date(to.getTime() - days * DAY_MS), to };
};

const dayKey = (d: Date) => d.toISOString().slice(0, 10);

const buildDailySeries = (from: Date, to: Date, dates: Date[]) => {
  const buckets = new Map<string, number>();
  for (let t = new Date(from); t <= to; t = new Date(t.getTime() + DAY_MS)) {
    buckets.set(dayKey(t), 0);
  }
  for (const d of dates) {
    const k = dayKey(d);
    if (buckets.has(k)) buckets.set(k, (buckets.get(k) ?? 0) + 1);
  }
  return [...buckets.entries()].map(([date, count]) => ({ date, count }));
};

const getAdminOverview = async (query: { days?: string; from?: string; to?: string }) => {
  const { from, to } = parseRange(query);
  const inRange = { gte: from, lte: to };

  const [
    usersByRole,
    requestsByStatus,
    requestsByUrgency,
    demandByGroup,
    donorsByGroup,
    availableDonorsByGroup,
    donationsInRange,
    requestsInRange,
    fulfilled,
    pendingVerification,
    pendingHospitals,
    activeCritical,
    unitsAgg,
  ] = await Promise.all([
    prisma.user.groupBy({
      by: ["role"],
      where: { isDeleted: false },
      _count: { _all: true },
    }),
    prisma.bloodRequest.groupBy({
      by: ["status"],
      where: { isDeleted: false, createdAt: inRange },
      _count: { _all: true },
    }),
    prisma.bloodRequest.groupBy({
      by: ["urgency"],
      where: { isDeleted: false, createdAt: inRange },
      _count: { _all: true },
    }),
    prisma.bloodRequest.groupBy({
      by: ["bloodGroup"],
      where: { isDeleted: false, createdAt: inRange },
      _sum: { unitsRequired: true, unitsFulfilled: true },
    }),
    prisma.donor.groupBy({
      by: ["bloodGroup"],
      where: { isDeleted: false, bloodGroup: { not: null } },
      _count: { _all: true },
    }),
    prisma.donor.groupBy({
      by: ["bloodGroup"],
      where: {
        isDeleted: false,
        isAvailable: true,
        bloodGroup: { not: null },
        OR: [
          { lastDonationDate: null },
          {
            lastDonationDate: {
              lte: new Date(Date.now() - ELIGIBILITY_RULES.gapDays.WHOLE_BLOOD * DAY_MS),
            },
          },
        ],
      },
      _count: { _all: true },
    }),
    prisma.donation.findMany({
      where: { donatedAt: inRange },
      select: { donatedAt: true },
    }),
    prisma.bloodRequest.findMany({
      where: { isDeleted: false, createdAt: inRange },
      select: { createdAt: true },
    }),
    prisma.bloodRequest.findMany({
      where: { isDeleted: false, status: "FULFILLED", createdAt: inRange },
      select: { createdAt: true, fulfilledAt: true },
      take: 1000,
    }),
    prisma.bloodRequest.count({ where: { isDeleted: false, status: "PENDING" } }),
    prisma.hospital.count({
      where: { isDeleted: false, verificationStatus: "PENDING" },
    }),
    prisma.bloodRequest.count({
      where: {
        isDeleted: false,
        urgency: "CRITICAL",
        status: { in: ["PENDING", "VERIFIED", "MATCHING"] },
      },
    }),
    prisma.bloodRequest.aggregate({
      where: { isDeleted: false, createdAt: inRange },
      _sum: { unitsRequired: true, unitsFulfilled: true },
      _count: { _all: true },
    }),
  ]);

  const statusMap = Object.fromEntries(
    requestsByStatus.map((r) => [r.status, r._count._all]),
  );
  const closed =
    (statusMap.FULFILLED ?? 0) +
    (statusMap.EXPIRED ?? 0) +
    (statusMap.CANCELLED ?? 0);

  const avgFulfillmentHours = fulfilled.length
    ? fulfilled.reduce(
        (sum, r) =>
          sum + ((r.fulfilledAt?.getTime() ?? r.createdAt.getTime()) - r.createdAt.getTime()),
        0,
      ) /
      fulfilled.length /
      (60 * 60 * 1000)
    : 0;

  const supplyMap = new Map(donorsByGroup.map((d) => [d.bloodGroup, d._count._all]));
  const availableMap = new Map(
    availableDonorsByGroup.map((d) => [d.bloodGroup, d._count._all]),
  );
  const demandMap = new Map(
    demandByGroup.map((d) => [
      d.bloodGroup,
      { required: d._sum.unitsRequired ?? 0, fulfilled: d._sum.unitsFulfilled ?? 0 },
    ]),
  );

  return {
    range: { from, to },
    users: Object.fromEntries(usersByRole.map((u) => [u.role, u._count._all])),
    requests: {
      total: unitsAgg._count._all,
      byStatus: statusMap,
      byUrgency: Object.fromEntries(
        requestsByUrgency.map((r) => [r.urgency, r._count._all]),
      ),
      pendingVerification,
      activeCritical,
      fulfillmentRate: closed ? Number(((statusMap.FULFILLED ?? 0) / closed).toFixed(3)) : 0,
      avgFulfillmentHours: Number(avgFulfillmentHours.toFixed(1)),
      unitsRequired: unitsAgg._sum.unitsRequired ?? 0,
      unitsFulfilled: unitsAgg._sum.unitsFulfilled ?? 0,
    },
    donations: {
      total: donationsInRange.length,
      series: buildDailySeries(from, to, donationsInRange.map((d) => d.donatedAt)),
    },
    requestSeries: buildDailySeries(from, to, requestsInRange.map((r) => r.createdAt)),
    pendingHospitals,
    bloodGroups: ALL_BLOOD_GROUPS.map((group) => ({
      bloodGroup: group,
      registeredDonors: supplyMap.get(group) ?? 0,
      availableDonors: availableMap.get(group) ?? 0,
      unitsRequired: demandMap.get(group)?.required ?? 0,
      unitsFulfilled: demandMap.get(group)?.fulfilled ?? 0,
    })),
  };
};

const csvEscape = (v: unknown) => {
  const s = v == null ? "" : v instanceof Date ? v.toISOString() : String(v);
  // neutralise spreadsheet formula injection
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

const exportRequestsCsv = async (query: { days?: string; from?: string; to?: string }) => {
  const { from, to } = parseRange(query);
  const rows = await prisma.bloodRequest.findMany({
    where: { isDeleted: false, createdAt: { gte: from, lte: to } },
    orderBy: { createdAt: "desc" },
    take: 5000,
    include: { _count: { select: { matches: true, donations: true } } },
  });

  const header = [
    "id","createdAt","patientName","bloodGroup","component","urgency","status",
    "unitsRequired","unitsFulfilled","hospitalName","city","neededBy",
    "fulfilledAt","donorsNotified","donations",
  ];
  const lines = rows.map((r) =>
    [
      r.id, r.createdAt, r.patientName, r.bloodGroup, r.component, r.urgency,
      r.status, r.unitsRequired, r.unitsFulfilled, r.hospitalName, r.city,
      r.neededBy, r.fulfilledAt, r._count.matches, r._count.donations,
    ]
      .map(csvEscape)
      .join(","),
  );
  return [header.join(","), ...lines].join("\n");
};

const getDonorDashboard = async (user: IRequestUser) => {
  const donor = await prisma.donor.findUnique({ where: { userId: user.userId } });
  if (!donor) throw new AppError(httpStatus.NOT_FOUND, "Donor profile not found");

  const [matchCounts, recent] = await Promise.all([
    prisma.donorMatch.groupBy({
      by: ["status"],
      where: { donorId: donor.id },
      _count: { _all: true },
    }),
    prisma.donation.findMany({
      where: { donorId: donor.id },
      orderBy: { donatedAt: "desc" },
      take: 5,
      include: { request: { select: { hospitalName: true, city: true } } },
    }),
  ]);

  const counts = Object.fromEntries(matchCounts.map((m) => [m.status, m._count._all]));
  const nextEligibleDate = donor.lastDonationDate
    ? new Date(
        donor.lastDonationDate.getTime() +
          ELIGIBILITY_RULES.gapDays.WHOLE_BLOOD * DAY_MS,
      )
    : null;

  return {
    bloodGroup: donor.bloodGroup,
    isAvailable: donor.isAvailable,
    totalDonations: donor.totalDonations,
    livesImpacted: donor.totalDonations * 3,
    lastDonationDate: donor.lastDonationDate,
    nextEligibleDate:
      nextEligibleDate && nextEligibleDate > new Date() ? nextEligibleDate : null,
    invitations: {
      pending: counts.NOTIFIED ?? 0,
      accepted: counts.ACCEPTED ?? 0,
      declined: counts.DECLINED ?? 0,
      expired: counts.EXPIRED ?? 0,
      donated: counts.DONATED ?? 0,
    },
    recentDonations: recent,
  };
};

const getRequesterDashboard = async (user: IRequestUser) => {
  const ownership =
    user.role === "HOSPITAL"
      ? { OR: [{ createdById: user.userId }, { hospital: { userId: user.userId } }] }
      : { createdById: user.userId };
  const where = { isDeleted: false, ...ownership };

  const [byStatus, units, active] = await Promise.all([
    prisma.bloodRequest.groupBy({ by: ["status"], where, _count: { _all: true } }),
    prisma.bloodRequest.aggregate({
      where,
      _sum: { unitsRequired: true, unitsFulfilled: true },
    }),
    prisma.bloodRequest.findMany({
      where: { ...where, status: { in: ["PENDING", "VERIFIED", "MATCHING"] } },
      orderBy: [{ urgency: "desc" }, { neededBy: "asc" }],
      take: 5,
      include: {
        _count: { select: { matches: true } },
      },
    }),
  ]);

  const acceptedByRequest = active.length
    ? await prisma.donorMatch.groupBy({
        by: ["requestId"],
        where: { requestId: { in: active.map((a) => a.id) }, status: "ACCEPTED" },
        _count: { _all: true },
      })
    : [];
  const acceptedMap = new Map(acceptedByRequest.map((a) => [a.requestId, a._count._all]));

  return {
    byStatus: Object.fromEntries(byStatus.map((s) => [s.status, s._count._all])),
    unitsRequired: units._sum.unitsRequired ?? 0,
    unitsFulfilled: units._sum.unitsFulfilled ?? 0,
    activeRequests: active.map((a) => ({
      ...a,
      acceptedDonors: acceptedMap.get(a.id) ?? 0,
    })),
  };
};

const getVolunteerDashboard = async (user: IRequestUser) => {
  const [pending, critical, verifiedByMe, openMatches] = await Promise.all([
    prisma.bloodRequest.count({ where: { isDeleted: false, status: "PENDING" } }),
    prisma.bloodRequest.count({
      where: {
        isDeleted: false,
        urgency: "CRITICAL",
        status: { in: ["PENDING", "VERIFIED", "MATCHING"] },
      },
    }),
    prisma.bloodRequest.count({ where: { verifiedById: user.userId } }),
    prisma.donorMatch.count({
      where: { status: "ACCEPTED", request: { status: "MATCHING" } },
    }),
  ]);
  return {
    pendingVerification: pending,
    activeCritical: critical,
    verifiedByMe,
    donorsAwaitingConfirmation: openMatches,
  };
};

export const AnalyticsServices = {
  getAdminOverview,
  exportRequestsCsv,
  getDonorDashboard,
  getRequesterDashboard,
  getVolunteerDashboard,
};
