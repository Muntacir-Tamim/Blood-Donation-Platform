import httpStatus from "http-status";
import type { Prisma } from "../../../generated/prisma/client";
import { HospitalVerificationStatus } from "../../../generated/prisma/enums";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import { AuditLogServices } from "../audit-log/audit-log.service";
import type { IRequestUser } from "../auth/auth.interface";
import { NotificationEvents } from "../notification/notification.events";

const getAllHospitals = async (query: {
  page?: string;
  limit?: string;
  searchTerm?: string;
  verificationStatus?: string;
}) => {
  const page = Math.max(Number.parseInt(query.page ?? "1", 10) || 1, 1);
  const limit = Math.min(
    Math.max(Number.parseInt(query.limit ?? "10", 10) || 10, 1),
    100,
  );

  const and: Prisma.HospitalWhereInput[] = [{ isDeleted: false }];
  if (query.verificationStatus) {
    if (
      !(Object.values(HospitalVerificationStatus) as string[]).includes(
        query.verificationStatus,
      )
    )
      throw new AppError(httpStatus.BAD_REQUEST, "Invalid verification status");
    and.push({
      verificationStatus: query.verificationStatus as HospitalVerificationStatus,
    });
  }
  if (query.searchTerm) {
    and.push({
      OR: [
        { name: { contains: query.searchTerm, mode: "insensitive" } },
        { email: { contains: query.searchTerm, mode: "insensitive" } },
        { city: { contains: query.searchTerm, mode: "insensitive" } },
        { registrationNumber: { contains: query.searchTerm, mode: "insensitive" } },
      ],
    });
  }
  const where: Prisma.HospitalWhereInput = { AND: and };

  const [data, total] = await Promise.all([
    prisma.hospital.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: { user: { select: { status: true, imageUrl: true } } },
    }),
    prisma.hospital.count({ where }),
  ]);

  return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
};

/** Lightweight list used by patients to pick a hospital when creating a request. */
const getApprovedHospitals = (city?: string) =>
  prisma.hospital.findMany({
    where: {
      isDeleted: false,
      verificationStatus: "APPROVED",
      ...(city && { city: { equals: city, mode: "insensitive" } }),
    },
    select: {
      id: true,
      name: true,
      address: true,
      city: true,
      latitude: true,
      longitude: true,
      contactNumber: true,
    },
    orderBy: { name: "asc" },
    take: 200,
  });

const getHospitalById = async (hospitalId: string) => {
  const hospital = await prisma.hospital.findFirst({
    where: { id: hospitalId, isDeleted: false },
    include: {
      user: { select: { status: true, imageUrl: true, createdAt: true } },
      _count: { select: { requests: true } },
    },
  });
  if (!hospital) throw new AppError(httpStatus.NOT_FOUND, "Hospital not found");
  return hospital;
};

const reviewHospital = async (
  hospitalId: string,
  payload: { status: "APPROVED" | "REJECTED"; rejectionReason?: string },
  admin: IRequestUser,
) => {
  const hospital = await prisma.hospital.findFirst({
    where: { id: hospitalId, isDeleted: false },
  });
  if (!hospital) throw new AppError(httpStatus.NOT_FOUND, "Hospital not found");
  if (hospital.verificationStatus === payload.status) {
    throw new AppError(
      httpStatus.CONFLICT,
      `Hospital is already ${payload.status.toLowerCase()}`,
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.hospital.update({
      where: { id: hospitalId },
      data: {
        verificationStatus: payload.status,
        rejectionReason:
          payload.status === "REJECTED" ? payload.rejectionReason : null,
        reviewedBy: admin.userId,
        reviewedAt: new Date(),
      },
    });
    await AuditLogServices.record(
      {
        action: "HOSPITAL_REVIEWED",
        entityType: "Hospital",
        entityId: hospitalId,
        description: `Hospital "${hospital.name}" ${payload.status.toLowerCase()}`,
        actor: admin,
        oldValue: { verificationStatus: hospital.verificationStatus },
        newValue: { verificationStatus: payload.status },
      },
      tx,
    );
    return result;
  });

  void NotificationEvents.hospitalReviewed(hospitalId);
  return updated;
};

export const HospitalServices = {
  getAllHospitals,
  getApprovedHospitals,
  getHospitalById,
  reviewHospital,
};
