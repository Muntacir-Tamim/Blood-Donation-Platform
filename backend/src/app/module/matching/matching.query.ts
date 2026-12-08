import httpStatus from "http-status";
import type { Prisma } from "../../../generated/prisma/client";
import { MatchStatus } from "../../../generated/prisma/enums";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import type { IRequestUser } from "../auth/auth.interface";

const getMyMatches = async (
  query: { page?: string; limit?: string; status?: string },
  user: IRequestUser,
) => {
  const page = Math.max(Number.parseInt(query.page ?? "1", 10) || 1, 1);
  const limit = Math.min(
    Math.max(Number.parseInt(query.limit ?? "10", 10) || 10, 1),
    50,
  );

  const where: Prisma.DonorMatchWhereInput = {
    donor: { userId: user.userId },
  };
  if (query.status) {
    if (!(Object.values(MatchStatus) as string[]).includes(query.status))
      throw new AppError(httpStatus.BAD_REQUEST, "Invalid match status");
    where.status = query.status as MatchStatus;
  }

  const [rows, total] = await Promise.all([
    prisma.donorMatch.findMany({
      where,
      include: {
        request: {
          select: {
            id: true,
            patientName: true,
            bloodGroup: true,
            component: true,
            unitsRequired: true,
            unitsFulfilled: true,
            urgency: true,
            status: true,
            hospitalName: true,
            address: true,
            city: true,
            latitude: true,
            longitude: true,
            contactNumber: true,
            note: true,
            neededBy: true,
          },
        },
        donation: { select: { id: true, donatedAt: true } },
      },
      // open invitations first, most urgent deadline first
      orderBy: [{ status: "asc" }, { request: { neededBy: "asc" } }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.donorMatch.count({ where }),
  ]);

  return {
    data: rows,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

export const MatchQueryServices = { getMyMatches };
