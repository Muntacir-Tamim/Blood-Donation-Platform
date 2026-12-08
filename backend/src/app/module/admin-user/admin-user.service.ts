import httpStatus from "http-status";
import type { Prisma } from "../../../generated/prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import type { IRequestUser } from "../auth/auth.interface";
import { AuditLogServices } from "../audit-log/audit-log.service";
import type {
  IGetUsersQuery,
  IUpdateUserStatusPayload,
} from "./admin-user.interface";

// password / googleId kokhono response-e jabe na
const userListSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  status: true,
  emailVerified: true,
  authProvider: true,
  imageUrl: true,
  isDeleted: true,
  deletedAt: true,
  createdAt: true,
  updatedAt: true,
  donor: {
    select: {
      id: true,
      contactNumber: true,
      bloodGroup: true,
      city: true,
      isAvailable: true,
      lastDonationDate: true,
    },
  },
  patient: { select: { id: true, contactNumber: true, city: true } },
  hospital: {
    select: {
      id: true,
      contactNumber: true,
      city: true,
      verificationStatus: true,
    },
  },
  volunteer: { select: { id: true, contactNumber: true, city: true } },
} satisfies Prisma.UserSelect;

const getAllUsers = async (query: IGetUsersQuery) => {
  const { page, limit, searchTerm, role, status, sortBy, sortOrder } = query;

  const and: Prisma.UserWhereInput[] = [
    // status=DELETED dile shudhu soft-deleted user, nahole deleted user dekhabe na
    { isDeleted: status === "DELETED" },
  ];

  if (role) and.push({ role });
  if (status) and.push({ status });

  if (searchTerm) {
    and.push({
      OR: [
        { name: { contains: searchTerm, mode: "insensitive" } },
        { email: { contains: searchTerm, mode: "insensitive" } },
        ...(["donor", "patient", "hospital", "volunteer"] as const).map(
          (rel) => ({
            [rel]: {
              is: {
                contactNumber: { contains: searchTerm, mode: "insensitive" },
              },
            },
          }),
        ),
      ],
    });
  }

  const where: Prisma.UserWhereInput = { AND: and };

  const [data, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: userListSelect,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
    }),
    prisma.user.count({ where }),
  ]);

  return {
    data,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

// Block / Unblock
const updateUserStatus = async (
  targetUserId: string,
  payload: IUpdateUserStatusPayload,
  actor: IRequestUser,
) => {
  if (targetUserId === actor.userId) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "You cannot change your own account status",
    );
  }

  const target = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      isDeleted: true,
    },
  });

  if (!target || target.isDeleted || target.status === "DELETED") {
    throw new AppError(httpStatus.NOT_FOUND, "User not found");
  }

  if (target.role === "ADMIN") {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "Admin account cannot be modified",
    );
  }

  if (target.status === payload.status) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      `User is already ${payload.status.toLowerCase()}`,
    );
  }

  const isBlocking = payload.status === "BLOCKED";

  return prisma.$transaction(async (tx) => {
    const updated = await tx.user.update({
      where: { id: targetUserId },
      data: { status: payload.status },
      select: userListSelect,
    });

    // blocked donor jeno matching e na ashe
    if (isBlocking && target.role === "DONOR") {
      await tx.donor.updateMany({
        where: { userId: targetUserId },
        data: { isAvailable: false },
      });
    }

    await AuditLogServices.record(
      {
        action: isBlocking ? "USER_BLOCKED" : "USER_UNBLOCKED",
        entityType: "User",
        entityId: targetUserId,
        description: `${target.role} "${target.email}" ${
          isBlocking ? "blocked" : "unblocked"
        } by admin`,
        actor,
        oldValue: { status: target.status },
        newValue: { status: payload.status },
        metadata: { reason: payload.reason ?? null, targetRole: target.role },
      },
      tx,
    );

    return updated;
  });
};

// Soft delete
const deleteUser = async (targetUserId: string, actor: IRequestUser) => {
  if (targetUserId === actor.userId) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "You cannot delete your own account",
    );
  }

  const target = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: {
      id: true,
      email: true,
      role: true,
      status: true,
      isDeleted: true,
      donor: { select: { id: true } },
      patient: { select: { id: true } },
      hospital: { select: { id: true } },
      volunteer: { select: { id: true } },
    },
  });

  if (!target || target.isDeleted || target.status === "DELETED") {
    throw new AppError(httpStatus.NOT_FOUND, "User not found");
  }

  if (target.role === "ADMIN") {
    throw new AppError(httpStatus.FORBIDDEN, "Admin account cannot be deleted");
  }

  // Cholte thaka kaj thakle delete kora jabe na
  if (target.donor) {
    const activeMatches = await prisma.donorMatch.count({
      where: { donorId: target.donor.id, status: "ACCEPTED" },
    });
    if (activeMatches > 0) {
      throw new AppError(
        httpStatus.CONFLICT,
        `Donor has ${activeMatches} accepted donation(s) pending. Complete or cancel them first`,
      );
    }
  }

  const ownerProfileId = target.patient?.id ?? target.hospital?.id;
  if (ownerProfileId || target.role === "PATIENT" || target.role === "HOSPITAL") {
    const activeRequests = await prisma.bloodRequest.count({
      where: {
        createdById: targetUserId,
        isDeleted: false,
        status: { in: ["PENDING", "VERIFIED", "MATCHING"] },
      },
    });
    if (activeRequests > 0) {
      throw new AppError(
        httpStatus.CONFLICT,
        `User has ${activeRequests} active blood request(s). Cancel or complete them first`,
      );
    }
  }

  const now = new Date();

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: targetUserId },
      data: { isDeleted: true, deletedAt: now, status: "DELETED" },
    });

    if (target.donor) {
      await tx.donor.update({
        where: { id: target.donor.id },
        data: { isDeleted: true, deletedAt: now, isAvailable: false },
      });
    }
    if (target.patient) {
      await tx.patient.update({
        where: { id: target.patient.id },
        data: { isDeleted: true, deletedAt: now },
      });
    }
    if (target.hospital) {
      await tx.hospital.update({
        where: { id: target.hospital.id },
        data: { isDeleted: true, deletedAt: now },
      });
    }
    if (target.volunteer) {
      await tx.volunteer.update({
        where: { id: target.volunteer.id },
        data: { isDeleted: true, deletedAt: now, isAvailable: false },
      });
    }

    await AuditLogServices.record(
      {
        action: "USER_DELETED",
        entityType: "User",
        entityId: targetUserId,
        description: `${target.role} "${target.email}" soft deleted by admin`,
        actor,
        oldValue: { status: target.status, isDeleted: false },
        newValue: { status: "DELETED", isDeleted: true },
        metadata: { targetRole: target.role },
      },
      tx,
    );
  });

  return { id: targetUserId, deletedAt: now };
};

export const AdminUserServices = {
  getAllUsers,
  updateUserStatus,
  deleteUser,
};
