import httpStatus from "http-status";
import type { Prisma } from "../../../generated/prisma/client";
import type {
  BloodComponent,
  BloodGroup,
  Urgency,
} from "../../../generated/prisma/enums";
import config from "../../config";
import { getCompatibleDonorGroups } from "../../lib/bloodCompatibility";
import {
  ageInYears,
  checkDonorEligibility,
  ELIGIBILITY_RULES,
  gapCutoff,
} from "../../lib/donorEligibility";
import { boundingBox, haversineKm } from "../../lib/geo";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import { AuditLogServices } from "../audit-log/audit-log.service";
import type { IRequestUser } from "../auth/auth.interface";
import {
  NotificationEvents,
  type WaveRecipient,
} from "../notification/notification.events";
import { NotificationServices } from "../notification/notification.service";

const MINUTE = 60 * 1000;

/** Emergency prioritization: how often a new (wider) wave goes out. */
export const WAVE_INTERVAL_MIN: Record<Urgency, number> = {
  CRITICAL: 10,
  URGENT: 30,
  NORMAL: 120,
};

/** Emergency prioritization: how many donors we ask per missing unit. */
const FAN_OUT_PER_UNIT: Record<Urgency, number> = {
  CRITICAL: 10,
  URGENT: 6,
  NORMAL: 4,
};

const MIN_WAVE_SIZE = 5;
const MAX_WAVE_SIZE = 100;

/** Higher number => processed first (used by listings & jobs). */
export const URGENCY_WEIGHT: Record<Urgency, number> = {
  CRITICAL: 3,
  URGENT: 2,
  NORMAL: 1,
};

export const radiusForWave = (wave: number) => {
  const radii = config.match_wave_radii_km;
  return radii[Math.min(Math.max(wave, 1) - 1, radii.length - 1)] ?? 10;
};

type Tx = Prisma.TransactionClient;

// Row locks serialize concurrent waves / accepts for the same request & donor.
const lockRequest = (tx: Tx, requestId: string) =>
  tx.$queryRaw`SELECT id FROM blood_requests WHERE id = ${requestId} FOR UPDATE`;

const lockDonor = (tx: Tx, donorId: string) =>
  tx.$queryRaw`SELECT id FROM donors WHERE id = ${donorId} FOR UPDATE`;

interface MatchableRequest {
  id: string;
  bloodGroup: BloodGroup;
  component: BloodComponent;
  city: string;
  latitude: number | null;
  longitude: number | null;
  createdById: string;
}

interface Candidate {
  donorId: string;
  userId: string;
  distanceKm: number | null;
  score: number;
}

/**
 * Donors that are currently committed (ACCEPTED) to another still-open request.
 * A donor can only be assigned to one active request at a time.
 */
const getBusyDonorIds = async (tx: Tx, exceptRequestId: string) => {
  const rows = await tx.donorMatch.findMany({
    where: {
      status: "ACCEPTED",
      requestId: { not: exceptRequestId },
      request: { status: { in: ["VERIFIED", "MATCHING"] } },
    },
    select: { donorId: true },
  });
  return rows.map((r) => r.donorId);
};

const findCandidates = async (
  tx: Tx,
  request: MatchableRequest,
  radiusKm: number,
  excludeDonorIds: string[],
): Promise<Candidate[]> => {
  const now = new Date();
  const groups = getCompatibleDonorGroups(request.bloodGroup, request.component);
  const hasCoords = request.latitude != null && request.longitude != null;

  const cityFilter: Prisma.DonorWhereInput = {
    city: { equals: request.city, mode: "insensitive" },
  };

  const geoFilter: Prisma.DonorWhereInput = hasCoords
    ? (() => {
        const box = boundingBox(
          request.latitude as number,
          request.longitude as number,
          radiusKm,
        );
        return {
          OR: [
            {
              latitude: { gte: box.minLat, lte: box.maxLat },
              longitude: { gte: box.minLon, lte: box.maxLon },
            },
            // donors without GPS fall back to a city match
            { latitude: null, ...cityFilter },
          ],
        };
      })()
    : cityFilter;

  const busyIds = await getBusyDonorIds(tx, request.id);

  const donors = await tx.donor.findMany({
    where: {
      isDeleted: false,
      isAvailable: true,
      bloodGroup: { in: groups },
      id: { notIn: [...excludeDonorIds, ...busyIds] },
      userId: { not: request.createdById },
      user: { status: "ACTIVE", isDeleted: false, emailVerified: true },
      AND: [
        {
          OR: [
            { lastDonationDate: null },
            { lastDonationDate: { lte: gapCutoff(request.component, now) } },
          ],
        },
        {
          OR: [
            { hasMedicalDeferral: false },
            { medicalDeferralUntil: { lt: now } },
          ],
        },
        geoFilter,
      ],
    },
    select: {
      id: true,
      userId: true,
      bloodGroup: true,
      dateOfBirth: true,
      weightKg: true,
      lastDonationDate: true,
      hasMedicalDeferral: true,
      medicalDeferralUntil: true,
      isAvailable: true,
      latitude: true,
      longitude: true,
      totalDonations: true,
    },
    take: 2000,
  });

  const candidates: Candidate[] = [];

  for (const d of donors) {
    const eligibility = checkDonorEligibility(d, request.component, now);
    if (!eligibility.eligible) continue;

    let distanceKm: number | null = null;
    if (
      hasCoords &&
      d.latitude != null &&
      d.longitude != null
    ) {
      distanceKm = haversineKm(
        request.latitude as number,
        request.longitude as number,
        d.latitude,
        d.longitude,
      );
      if (distanceKm > radiusKm) continue;
    }

    const exact = d.bloodGroup === request.bloodGroup;
    const proximity =
      distanceKm == null ? 10 : 40 * (1 - Math.min(distanceKm / radiusKm, 1));
    const rested = d.lastDonationDate
      ? Math.min(
          (now.getTime() - d.lastDonationDate.getTime()) /
            (365 * 24 * 60 * MINUTE),
          1,
        ) * 10
      : 10;
    const experience = Math.min(d.totalDonations, 10);

    candidates.push({
      donorId: d.id,
      userId: d.userId,
      distanceKm,
      score: Number(((exact ? 40 : 0) + proximity + rested + experience).toFixed(2)),
    });
  }

  return candidates.sort((a, b) => b.score - a.score);
};

export interface WaveResult {
  requestId: string;
  wave: number;
  radiusKm: number;
  candidates: number;
  notified: number;
}

/**
 * Sends the next notification wave for a request.
 *
 * - row-locks the request so two workers never send the same wave twice
 * - skips donors that were already asked (unique requestId+donorId)
 * - widens the search radius with every wave
 */
const sendWave = async (
  requestId: string,
  options: { force?: boolean; actor?: IRequestUser | null } = {},
): Promise<WaveResult | null> => {
  const result = await prisma.$transaction(
    async (tx) => {
      await lockRequest(tx, requestId);

      const request = await tx.bloodRequest.findUnique({
        where: { id: requestId },
      });
      const now = new Date();

      if (
        !request ||
        request.isDeleted ||
        !["VERIFIED", "MATCHING"].includes(request.status) ||
        request.neededBy <= now
      ) {
        return null;
      }

      if (!options.force) {
        const interval = WAVE_INTERVAL_MIN[request.urgency] * MINUTE;
        if (
          request.lastWaveAt &&
          now.getTime() - request.lastWaveAt.getTime() < interval
        ) {
          return null;
        }
        if (request.currentWave >= config.match_max_waves) return null;
      }

      const acceptedOpen = await tx.donorMatch.count({
        where: { requestId, status: "ACCEPTED" },
      });
      const stillNeeded =
        request.unitsRequired - request.unitsFulfilled - acceptedOpen;
      if (stillNeeded <= 0) return null;

      const wave = request.currentWave + 1;
      const radiusKm = radiusForWave(wave);

      const asked = await tx.donorMatch.findMany({
        where: { requestId },
        select: { donorId: true },
      });

      const quota = Math.min(
        Math.max(stillNeeded * FAN_OUT_PER_UNIT[request.urgency], MIN_WAVE_SIZE),
        MAX_WAVE_SIZE,
      );

      const all = await findCandidates(
        tx,
        request,
        radiusKm,
        asked.map((a) => a.donorId),
      );
      const picked = all.slice(0, quota);

      const interval = WAVE_INTERVAL_MIN[request.urgency] * MINUTE;
      const expiresAt = new Date(
        Math.min(now.getTime() + interval * 2, request.neededBy.getTime()),
      );

      const created = picked.length
        ? await tx.donorMatch.createManyAndReturn({
            data: picked.map((c) => ({
              requestId,
              donorId: c.donorId,
              wave,
              distanceKm: c.distanceKm,
              score: c.score,
              expiresAt,
            })),
            skipDuplicates: true,
          })
        : [];

      await tx.bloodRequest.update({
        where: { id: requestId },
        data: {
          status: "MATCHING",
          currentWave: wave,
          lastWaveAt: now,
          searchRadiusKm: radiusKm,
        },
      });

      await AuditLogServices.record(
        {
          action: "MATCHING_WAVE_SENT",
          entityType: "BloodRequest",
          entityId: requestId,
          description: `Wave ${wave} (${radiusKm} km): notified ${created.length} of ${all.length} eligible donor(s)`,
          actor: options.actor ?? null,
          newValue: { wave, radiusKm },
          metadata: {
            eligibleCandidates: all.length,
            notified: created.length,
            forced: Boolean(options.force),
          },
        },
        tx,
      );

      const byDonor = new Map(picked.map((c) => [c.donorId, c]));
      const recipients: WaveRecipient[] = created.flatMap((m) => {
        const c = byDonor.get(m.donorId);
        return c
          ? [{ userId: c.userId, matchId: m.id, distanceKm: c.distanceKm }]
          : [];
      });

      return {
        summary: {
          requestId,
          wave,
          radiusKm,
          candidates: all.length,
          notified: created.length,
        } satisfies WaveResult,
        recipients,
        lastRadius: wave >= config.match_wave_radii_km.length,
      };
    },
    { timeout: 30_000, maxWait: 10_000 },
  );

  if (!result) return null;

  // notification fan-out happens after the transaction has committed
  await NotificationEvents.donorWaveSent(requestId, result.recipients);

  if (result.summary.notified === 0 && result.lastRadius) {
    await NotificationServices.notifyRoles(["ADMIN", "VOLUNTEER"], {
      type: "GENERAL",
      title: "No compatible donors found",
      message: `No eligible donor could be notified for request ${requestId.slice(0, 8)} within ${result.summary.radiusKm} km. Please reach out manually.`,
      entityType: "BloodRequest",
      entityId: requestId,
    });
  }

  return result.summary;
};

/** Cancels every still-open match of a request and returns the donor user ids. */
export const closeOpenMatches = async (
  tx: Tx,
  requestId: string,
  statuses: Array<"NOTIFIED" | "ACCEPTED">,
  newStatus: "CANCELLED" | "EXPIRED" = "CANCELLED",
) => {
  const open = await tx.donorMatch.findMany({
    where: { requestId, status: { in: statuses } },
    select: { id: true, donor: { select: { userId: true } } },
  });
  if (open.length === 0) return [] as string[];

  await tx.donorMatch.updateMany({
    where: { id: { in: open.map((m) => m.id) } },
    data: { status: newStatus, respondedAt: new Date() },
  });

  return open.map((m) => m.donor.userId);
};

const respondToMatch = async (
  matchId: string,
  payload: { action: "ACCEPT" | "DECLINE"; reason?: string },
  user: IRequestUser,
) => {
  const donor = await prisma.donor.findUnique({
    where: { userId: user.userId },
    select: { id: true },
  });
  if (!donor) {
    throw new AppError(httpStatus.NOT_FOUND, "Donor profile not found");
  }

  const preview = await prisma.donorMatch.findUnique({
    where: { id: matchId },
    select: { donorId: true, requestId: true },
  });
  if (!preview || preview.donorId !== donor.id) {
    throw new AppError(httpStatus.NOT_FOUND, "Match not found");
  }

  const outcome = await prisma.$transaction(
    async (tx) => {
      // fixed lock order (request -> donor) prevents deadlocks
      await lockRequest(tx, preview.requestId);
      await lockDonor(tx, donor.id);

      const match = await tx.donorMatch.findUnique({
        where: { id: matchId },
        include: {
          request: true,
          donor: true,
        },
      });
      if (!match) throw new AppError(httpStatus.NOT_FOUND, "Match not found");

      if (match.status !== "NOTIFIED") {
        throw new AppError(
          httpStatus.CONFLICT,
          `This request was already ${match.status.toLowerCase()}`,
        );
      }

      const now = new Date();
      const { request } = match;

      if (
        request.status !== "MATCHING" ||
        request.neededBy <= now ||
        (match.expiresAt && match.expiresAt <= now)
      ) {
        await tx.donorMatch.update({
          where: { id: matchId },
          data: { status: "EXPIRED", respondedAt: now },
        });
        return { error: "This blood request is no longer open" as const };
      }

      if (payload.action === "DECLINE") {
        await tx.donorMatch.update({
          where: { id: matchId },
          data: {
            status: "DECLINED",
            respondedAt: now,
            declineReason: payload.reason,
          },
        });
        await AuditLogServices.record(
          {
            action: "DONOR_MATCH_DECLINED",
            entityType: "DonorMatch",
            entityId: matchId,
            description: `Donor declined request ${request.id}`,
            actor: user,
            metadata: { reason: payload.reason ?? null },
          },
          tx,
        );
        return { accepted: false as const, closedUserIds: [] as string[] };
      }

      // ---- ACCEPT ----
      const eligibility = checkDonorEligibility(
        match.donor,
        request.component,
        now,
        { requireAvailability: false },
      );
      if (!eligibility.eligible) {
        throw new AppError(
          httpStatus.BAD_REQUEST,
          `You are not eligible to donate right now: ${eligibility.reasons[0]}`,
        );
      }

      const busy = await tx.donorMatch.count({
        where: {
          donorId: donor.id,
          status: "ACCEPTED",
          id: { not: matchId },
          request: { status: { in: ["VERIFIED", "MATCHING"] } },
        },
      });
      if (busy > 0) {
        throw new AppError(
          httpStatus.CONFLICT,
          "You already accepted another blood request. Complete it first.",
        );
      }

      const accepted = await tx.donorMatch.count({
        where: { requestId: request.id, status: "ACCEPTED" },
      });
      const remaining = request.unitsRequired - request.unitsFulfilled - accepted;

      if (remaining <= 0) {
        await tx.donorMatch.update({
          where: { id: matchId },
          data: { status: "CANCELLED", respondedAt: now },
        });
        return {
          error: "Enough donors have already accepted this request" as const,
        };
      }

      await tx.donorMatch.update({
        where: { id: matchId },
        data: { status: "ACCEPTED", respondedAt: now, expiresAt: request.neededBy },
      });

      let closedUserIds: string[] = [];
      if (remaining - 1 <= 0) {
        // request is fully covered -> stop asking everybody else
        closedUserIds = await closeOpenMatches(tx, request.id, ["NOTIFIED"]);
      }

      await AuditLogServices.record(
        {
          action: "DONOR_MATCH_ACCEPTED",
          entityType: "DonorMatch",
          entityId: matchId,
          description: `Donor accepted request ${request.id}`,
          actor: user,
          metadata: { remainingAfter: remaining - 1 },
        },
        tx,
      );

      return { accepted: true as const, closedUserIds };
    },
    { timeout: 20_000 },
  );

  if ("error" in outcome && outcome.error) {
    throw new AppError(httpStatus.CONFLICT, outcome.error);
  }

  if (outcome.accepted) {
    void NotificationEvents.donorAccepted(matchId);
    if (outcome.closedUserIds.length) {
      void NotificationEvents.matchesClosed(
        preview.requestId,
        outcome.closedUserIds,
        "already has enough donors.",
      );
    }
  }

  return prisma.donorMatch.findUnique({
    where: { id: matchId },
    include: { request: true },
  });
};

/** Housekeeping used by cron: stale matches + overdue requests. */
const expireStaleMatches = async () => {
  const result = await prisma.donorMatch.updateMany({
    where: { status: "NOTIFIED", expiresAt: { lt: new Date() } },
    data: { status: "EXPIRED", respondedAt: new Date() },
  });
  return result.count;
};

const expireOverdueRequests = async () => {
  const overdue = await prisma.bloodRequest.findMany({
    where: {
      isDeleted: false,
      status: { in: ["PENDING", "VERIFIED", "MATCHING"] },
      neededBy: { lt: new Date() },
    },
    select: { id: true },
  });

  for (const { id } of overdue) {
    const donorUserIds = await prisma.$transaction(async (tx) => {
      await lockRequest(tx, id);
      const fresh = await tx.bloodRequest.findUnique({
        where: { id },
        select: { status: true },
      });
      if (!fresh || !["PENDING", "VERIFIED", "MATCHING"].includes(fresh.status))
        return null;

      await tx.bloodRequest.update({
        where: { id },
        data: { status: "EXPIRED" },
      });
      const expired = await closeOpenMatches(tx, id, ["NOTIFIED"], "EXPIRED");
      const cancelled = await closeOpenMatches(tx, id, ["ACCEPTED"]);
      await AuditLogServices.record(
        {
          action: "BLOOD_REQUEST_EXPIRED",
          entityType: "BloodRequest",
          entityId: id,
          description: "Blood request expired (needed-by time passed)",
          actor: null,
        },
        tx,
      );
      return [...expired, ...cancelled];
    });

    if (donorUserIds) {
      void NotificationEvents.bloodRequestExpired(id);
      if (donorUserIds.length)
        void NotificationEvents.matchesClosed(
          id,
          donorUserIds,
          "has expired.",
        );
    }
  }

  return overdue.length;
};

/** Sends the next wave for every request whose wave interval has elapsed. */
const escalateOpenRequests = async () => {
  const open = await prisma.bloodRequest.findMany({
    where: {
      isDeleted: false,
      status: { in: ["VERIFIED", "MATCHING"] },
      neededBy: { gt: new Date() },
      currentWave: { lt: config.match_max_waves },
    },
    select: { id: true, urgency: true, lastWaveAt: true },
  });

  const now = Date.now();
  const due = open
    .filter(
      (r) =>
        !r.lastWaveAt ||
        now - r.lastWaveAt.getTime() >= WAVE_INTERVAL_MIN[r.urgency] * MINUTE,
    )
    // CRITICAL first
    .sort((a, b) => URGENCY_WEIGHT[b.urgency] - URGENCY_WEIGHT[a.urgency]);

  let sent = 0;
  for (const r of due) {
    const res = await sendWave(r.id);
    if (res) sent++;
  }
  return sent;
};

export const MatchingServices = {
  sendWave,
  respondToMatch,
  expireStaleMatches,
  expireOverdueRequests,
  escalateOpenRequests,
  findCandidatesForPreview: async (request: MatchableRequest, radiusKm: number) =>
    prisma.$transaction((tx) => findCandidates(tx, request, radiusKm, [])),
  ageInYears,
  ELIGIBILITY_RULES,
};
