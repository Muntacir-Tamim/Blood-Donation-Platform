import httpStatus from "http-status";
import type { Prisma } from "../../../generated/prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import { AuditLogServices } from "../audit-log/audit-log.service";
import type { IRequestUser } from "../auth/auth.interface";
import { closeOpenMatches, MatchingServices } from "../matching/matching.service";
import { NotificationEvents } from "../notification/notification.events";

const lockRequest = (tx: Prisma.TransactionClient, id: string) =>
  tx.$queryRaw`SELECT id FROM blood_requests WHERE id = ${id} FOR UPDATE`;

const lockDonor = (tx: Prisma.TransactionClient, id: string) =>
  tx.$queryRaw`SELECT id FROM donors WHERE id = ${id} FOR UPDATE`;

const assertCanManage = async (
  matchId: string,
  user: IRequestUser,
): Promise<{ requestId: string; donorId: string }> => {
  const match = await prisma.donorMatch.findUnique({
    where: { id: matchId },
    select: {
      requestId: true,
      donorId: true,
      request: {
        select: { createdById: true, hospital: { select: { userId: true } } },
      },
    },
  });
  if (!match) throw new AppError(httpStatus.NOT_FOUND, "Match not found");

  const staff = user.role === "ADMIN" || user.role === "VOLUNTEER";
  const hospitalOwner =
    user.role === "HOSPITAL" &&
    (match.request.createdById === user.userId ||
      match.request.hospital?.userId === user.userId);

  if (!staff && !hospitalOwner) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "You are not allowed to manage this donation",
    );
  }
  return { requestId: match.requestId, donorId: match.donorId };
};

/** Donor physically donated -> update match, donor history & request progress atomically. */
const confirmDonation = async (
  payload: { matchId: string; notes?: string },
  user: IRequestUser,
) => {
  const { requestId, donorId } = await assertCanManage(payload.matchId, user);

  const { donation, closedUserIds } = await prisma.$transaction(
    async (tx) => {
      await lockRequest(tx, requestId);
      await lockDonor(tx, donorId);

      const match = await tx.donorMatch.findUnique({
        where: { id: payload.matchId },
        include: { request: true },
      });
      if (!match) throw new AppError(httpStatus.NOT_FOUND, "Match not found");
      if (match.status !== "ACCEPTED") {
        throw new AppError(
          httpStatus.CONFLICT,
          `Only accepted matches can be confirmed (current: ${match.status})`,
        );
      }
      if (!["MATCHING", "VERIFIED"].includes(match.request.status)) {
        throw new AppError(
          httpStatus.CONFLICT,
          `Request is ${match.request.status}`,
        );
      }

      const now = new Date();
      const created = await tx.donation.create({
        data: {
          matchId: match.id,
          requestId,
          donorId,
          units: 1,
          donatedAt: now,
          notes: payload.notes,
          confirmedById: user.userId,
        },
      });

      await tx.donorMatch.update({
        where: { id: match.id },
        data: { status: "DONATED" },
      });

      await tx.donor.update({
        where: { id: donorId },
        data: {
          lastDonationDate: now,
          totalDonations: { increment: 1 },
        },
      });

      const unitsFulfilled = match.request.unitsFulfilled + 1;
      const complete = unitsFulfilled >= match.request.unitsRequired;

      await tx.bloodRequest.update({
        where: { id: requestId },
        data: {
          unitsFulfilled,
          ...(complete && { status: "FULFILLED", fulfilledAt: now }),
        },
      });

      let closed: string[] = [];
      if (complete) {
        closed = [
          ...(await closeOpenMatches(tx, requestId, ["NOTIFIED"])),
          ...(await closeOpenMatches(tx, requestId, ["ACCEPTED"])),
        ];
      }

      await AuditLogServices.record(
        {
          action: "DONATION_CONFIRMED",
          entityType: "Donation",
          entityId: created.id,
          description: `Donation confirmed for request ${requestId} (${unitsFulfilled}/${match.request.unitsRequired})`,
          actor: user,
          newValue: { unitsFulfilled, requestFulfilled: complete },
        },
        tx,
      );

      return { donation: created, closedUserIds: closed };
    },
    { timeout: 20_000 },
  );

  void NotificationEvents.donationConfirmed(donation.id);
  if (closedUserIds.length) {
    void NotificationEvents.matchesClosed(
      requestId,
      closedUserIds,
      "has been fulfilled.",
    );
  }

  return donation;
};

/** Accepted donor never showed up -> free the slot and send a replacement wave. */
const markNoShow = async (
  matchId: string,
  reason: string | undefined,
  user: IRequestUser,
) => {
  const { requestId } = await assertCanManage(matchId, user);

  const updated = await prisma.$transaction(async (tx) => {
    await lockRequest(tx, requestId);
    const res = await tx.donorMatch.updateMany({
      where: { id: matchId, status: "ACCEPTED" },
      data: { status: "NO_SHOW", respondedAt: new Date(), declineReason: reason },
    });
    if (res.count === 0) {
      throw new AppError(
        httpStatus.CONFLICT,
        "Only accepted matches can be marked as no-show",
      );
    }
    return tx.donorMatch.findUnique({ where: { id: matchId } });
  });

  void MatchingServices.sendWave(requestId, { force: true, actor: user });
  return updated;
};

const getMyDonations = async (
  query: { page?: string; limit?: string },
  user: IRequestUser,
) => {
  const page = Math.max(Number.parseInt(query.page ?? "1", 10) || 1, 1);
  const limit = Math.min(
    Math.max(Number.parseInt(query.limit ?? "10", 10) || 10, 1),
    50,
  );
  const where: Prisma.DonationWhereInput = { donor: { userId: user.userId } };

  const [data, total] = await Promise.all([
    prisma.donation.findMany({
      where,
      include: {
        request: {
          select: {
            id: true,
            patientName: true,
            hospitalName: true,
            city: true,
            bloodGroup: true,
            component: true,
          },
        },
      },
      orderBy: { donatedAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.donation.count({ where }),
  ]);

  return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
};

const getAllDonations = async (
  query: { page?: string; limit?: string },
  user: IRequestUser,
) => {
  const page = Math.max(Number.parseInt(query.page ?? "1", 10) || 1, 1);
  const limit = Math.min(
    Math.max(Number.parseInt(query.limit ?? "10", 10) || 10, 1),
    100,
  );
  const where: Prisma.DonationWhereInput =
    user.role === "HOSPITAL"
      ? {
          request: {
            OR: [
              { createdById: user.userId },
              { hospital: { userId: user.userId } },
            ],
          },
        }
      : {};

  const [data, total] = await Promise.all([
    prisma.donation.findMany({
      where,
      include: {
        donor: { select: { id: true, name: true, bloodGroup: true } },
        request: {
          select: {
            id: true,
            patientName: true,
            hospitalName: true,
            bloodGroup: true,
            city: true,
          },
        },
      },
      orderBy: { donatedAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.donation.count({ where }),
  ]);

  return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
};

export const DonationServices = {
  confirmDonation,
  markNoShow,
  getMyDonations,
  getAllDonations,
};
