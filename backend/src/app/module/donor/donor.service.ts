import httpStatus from "http-status";
import type { Prisma } from "../../../generated/prisma/client";
import type { BloodComponent } from "../../../generated/prisma/enums";
import { BloodGroup, BloodComponent as BC } from "../../../generated/prisma/enums";
import {
  getCompatibleRecipientGroups,
} from "../../lib/bloodCompatibility";
import { checkDonorEligibility, ELIGIBILITY_RULES } from "../../lib/donorEligibility";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import { AuditLogServices } from "../audit-log/audit-log.service";
import type { IRequestUser } from "../auth/auth.interface";
import { MatchingServices } from "../matching/matching.service";

const getDonorOrThrow = async (userId: string) => {
  const donor = await prisma.donor.findUnique({ where: { userId } });
  if (!donor || donor.isDeleted)
    throw new AppError(httpStatus.NOT_FOUND, "Donor profile not found");
  return donor;
};

const getMyEligibility = async (
  user: IRequestUser,
  componentInput?: string,
) => {
  const component: BloodComponent = (Object.values(BC) as string[]).includes(
    componentInput ?? "",
  )
    ? (componentInput as BloodComponent)
    : "WHOLE_BLOOD";

  const donor = await getDonorOrThrow(user.userId);
  const result = checkDonorEligibility(donor, component, new Date(), {
    requireAvailability: false,
  });

  const openInvitations = await prisma.donorMatch.count({
    where: { donorId: donor.id, status: "NOTIFIED" },
  });

  return {
    ...result,
    component,
    isAvailable: donor.isAvailable,
    lastDonationDate: donor.lastDonationDate,
    totalDonations: donor.totalDonations,
    profileComplete: Boolean(
      donor.bloodGroup &&
        donor.dateOfBirth &&
        donor.weightKg &&
        donor.city,
    ),
    canDonateTo: donor.bloodGroup
      ? getCompatibleRecipientGroups(donor.bloodGroup, component)
      : [],
    openInvitations,
    rules: ELIGIBILITY_RULES,
  };
};

const setAvailability = async (isAvailable: boolean, user: IRequestUser) => {
  const donor = await getDonorOrThrow(user.userId);

  if (donor.isAvailable === isAvailable) return donor;

  return prisma.$transaction(async (tx) => {
    const updated = await tx.donor.update({
      where: { id: donor.id },
      data: { isAvailable },
    });

    // going offline => withdraw pending invitations so nobody waits for them
    if (!isAvailable) {
      await tx.donorMatch.updateMany({
        where: { donorId: donor.id, status: "NOTIFIED" },
        data: { status: "CANCELLED", respondedAt: new Date() },
      });
    }

    await AuditLogServices.record(
      {
        action: "DONOR_AVAILABILITY_CHANGED",
        entityType: "Donor",
        entityId: donor.id,
        description: `Donor marked themselves ${isAvailable ? "available" : "unavailable"}`,
        actor: user,
        oldValue: { isAvailable: donor.isAvailable },
        newValue: { isAvailable },
      },
      tx,
    );
    return updated;
  });
};

/** Nearby donor discovery for hospitals / volunteers / admins. */
const findNearbyDonors = async (query: {
  bloodGroup: BloodGroup;
  component: BloodComponent;
  lat?: number;
  lng?: number;
  city?: string;
  radiusKm: number;
  limit: number;
}) => {
  if ((query.lat == null) !== (query.lng == null)) {
    throw new AppError(httpStatus.BAD_REQUEST, "Provide both lat and lng");
  }
  if (query.lat == null && !query.city) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Provide lat & lng, or a city to search in",
    );
  }

  const candidates = await MatchingServices.findCandidatesForPreview(
    {
      id: "preview",
      bloodGroup: query.bloodGroup,
      component: query.component,
      city: query.city ?? "",
      latitude: query.lat ?? null,
      longitude: query.lng ?? null,
      createdById: "",
    },
    query.radiusKm,
  );

  const top = candidates.slice(0, query.limit);
  const donors = await prisma.donor.findMany({
    where: { id: { in: top.map((c) => c.donorId) } },
    select: {
      id: true,
      name: true,
      bloodGroup: true,
      contactNumber: true,
      city: true,
      area: true,
      lastDonationDate: true,
      totalDonations: true,
    },
  });
  const byId = new Map(donors.map((d) => [d.id, d]));

  return {
    total: candidates.length,
    donors: top.flatMap((c) => {
      const d = byId.get(c.donorId);
      return d ? [{ ...d, distanceKm: c.distanceKm, score: c.score }] : [];
    }),
  };
};

const getAllDonors = async (query: {
  page?: string;
  limit?: string;
  searchTerm?: string;
  bloodGroup?: string;
  city?: string;
  isAvailable?: string;
}) => {
  const page = Math.max(Number.parseInt(query.page ?? "1", 10) || 1, 1);
  const limit = Math.min(
    Math.max(Number.parseInt(query.limit ?? "10", 10) || 10, 1),
    100,
  );

  const and: Prisma.DonorWhereInput[] = [{ isDeleted: false }];
  if (query.bloodGroup) {
    if (!(Object.values(BloodGroup) as string[]).includes(query.bloodGroup))
      throw new AppError(httpStatus.BAD_REQUEST, "Invalid blood group");
    and.push({ bloodGroup: query.bloodGroup as BloodGroup });
  }
  if (query.city) and.push({ city: { equals: query.city, mode: "insensitive" } });
  if (query.isAvailable === "true") and.push({ isAvailable: true });
  if (query.isAvailable === "false") and.push({ isAvailable: false });
  if (query.searchTerm) {
    and.push({
      OR: [
        { name: { contains: query.searchTerm, mode: "insensitive" } },
        { email: { contains: query.searchTerm, mode: "insensitive" } },
        { contactNumber: { contains: query.searchTerm, mode: "insensitive" } },
      ],
    });
  }
  const where: Prisma.DonorWhereInput = { AND: and };

  const [data, total] = await Promise.all([
    prisma.donor.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: { user: { select: { status: true, imageUrl: true } } },
    }),
    prisma.donor.count({ where }),
  ]);

  return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
};

const getDonorById = async (donorId: string) => {
  const donor = await prisma.donor.findFirst({
    where: { id: donorId, isDeleted: false },
    include: {
      user: { select: { status: true, imageUrl: true, createdAt: true } },
      donations: {
        orderBy: { donatedAt: "desc" },
        take: 20,
        include: { request: { select: { id: true, hospitalName: true, city: true } } },
      },
    },
  });
  if (!donor) throw new AppError(httpStatus.NOT_FOUND, "Donor not found");
  return {
    ...donor,
    eligibility: checkDonorEligibility(donor, "WHOLE_BLOOD", new Date(), {
      requireAvailability: false,
    }),
  };
};

export const DonorServices = {
  getMyEligibility,
  setAvailability,
  findNearbyDonors,
  getAllDonors,
  getDonorById,
};
