import httpStatus from "http-status";
import type { Prisma } from "../../../generated/prisma/client";
import {
  BloodGroup,
  BloodRequestStatus,
  Urgency,
} from "../../../generated/prisma/enums";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import { AuditLogServices } from "../audit-log/audit-log.service";
import type { IRequestUser } from "../auth/auth.interface";
import { closeOpenMatches, MatchingServices } from "../matching/matching.service";
import { NotificationEvents } from "../notification/notification.events";
import type {
  IBloodRequestQuery,
  ICreateBloodRequestPayload,
} from "./blood-request.interface";

const ACTIVE_STATUSES: BloodRequestStatus[] = ["PENDING", "VERIFIED", "MATCHING"];
const SORTABLE = ["createdAt", "neededBy", "urgency", "unitsRequired"];

const listInclude = {
  createdBy: { select: { id: true, name: true, email: true, role: true } },
  hospital: { select: { id: true, name: true, city: true } },
  _count: { select: { matches: true, donations: true } },
} satisfies Prisma.BloodRequestInclude;

const paginate = (query: IBloodRequestQuery) => {
  const page = Math.max(Number.parseInt(query.page ?? "1", 10) || 1, 1);
  const limit = Math.min(
    Math.max(Number.parseInt(query.limit ?? "10", 10) || 10, 1),
    100,
  );
  return { page, limit, skip: (page - 1) * limit };
};

const buildFilters = (query: IBloodRequestQuery) => {
  const and: Prisma.BloodRequestWhereInput[] = [{ isDeleted: false }];

  if (query.status) {
    if (!(Object.values(BloodRequestStatus) as string[]).includes(query.status))
      throw new AppError(httpStatus.BAD_REQUEST, "Invalid status");
    and.push({ status: query.status as BloodRequestStatus });
  }
  if (query.urgency) {
    if (!(Object.values(Urgency) as string[]).includes(query.urgency))
      throw new AppError(httpStatus.BAD_REQUEST, "Invalid urgency");
    and.push({ urgency: query.urgency as Urgency });
  }
  if (query.bloodGroup) {
    if (!(Object.values(BloodGroup) as string[]).includes(query.bloodGroup))
      throw new AppError(httpStatus.BAD_REQUEST, "Invalid blood group");
    and.push({ bloodGroup: query.bloodGroup as BloodGroup });
  }
  if (query.city) {
    and.push({ city: { equals: query.city, mode: "insensitive" } });
  }
  if (query.searchTerm) {
    and.push({
      OR: [
        { patientName: { contains: query.searchTerm, mode: "insensitive" } },
        { hospitalName: { contains: query.searchTerm, mode: "insensitive" } },
        { city: { contains: query.searchTerm, mode: "insensitive" } },
      ],
    });
  }
  return and;
};

const orderBy = (query: IBloodRequestQuery): Prisma.BloodRequestOrderByWithRelationInput[] => {
  const sortBy = SORTABLE.includes(query.sortBy ?? "") ? query.sortBy! : "createdAt";
  const dir = query.sortOrder === "asc" ? "asc" : "desc";
  // urgency is an enum ordered NORMAL < URGENT < CRITICAL, so desc => CRITICAL first
  return [{ [sortBy]: dir }, { createdAt: "desc" }];
};

const createBloodRequest = async (
  payload: ICreateBloodRequestPayload,
  user: IRequestUser,
) => {
  const neededBy = new Date(payload.neededBy);
  if (neededBy.getTime() <= Date.now()) {
    throw new AppError(httpStatus.BAD_REQUEST, "neededBy must be in the future");
  }

  let hospitalId: string | null = null;
  let patientId: string | null = null;
  let autoVerified = false;

  let hospitalName = payload.hospitalName;
  let address = payload.address;
  let city = payload.city;
  let latitude = payload.latitude;
  let longitude = payload.longitude;

  const linkedHospital = async (id: string) => {
    const h = await prisma.hospital.findFirst({
      where: { id, isDeleted: false, verificationStatus: "APPROVED" },
    });
    if (!h)
      throw new AppError(httpStatus.NOT_FOUND, "Approved hospital not found");
    return h;
  };

  if (user.role === "HOSPITAL") {
    const hospital = await prisma.hospital.findUnique({
      where: { userId: user.userId },
    });
    if (!hospital || hospital.isDeleted)
      throw new AppError(httpStatus.NOT_FOUND, "Hospital profile not found");
    if (hospital.verificationStatus !== "APPROVED")
      throw new AppError(
        httpStatus.FORBIDDEN,
        "Your hospital account must be approved by an admin before creating requests",
      );

    hospitalId = hospital.id;
    hospitalName = hospitalName ?? hospital.name;
    address = address ?? hospital.address ?? undefined;
    city = city ?? hospital.city ?? undefined;
    latitude = latitude ?? hospital.latitude ?? undefined;
    longitude = longitude ?? hospital.longitude ?? undefined;
    autoVerified = true; // approved hospitals are trusted => skip manual verification
  } else {
    const patient = await prisma.patient.findUnique({
      where: { userId: user.userId },
    });
    if (!patient || patient.isDeleted)
      throw new AppError(httpStatus.NOT_FOUND, "Patient profile not found");
    patientId = patient.id;

    if (payload.hospitalId) {
      const h = await linkedHospital(payload.hospitalId);
      hospitalId = h.id;
      hospitalName = hospitalName ?? h.name;
      address = address ?? h.address ?? undefined;
      city = city ?? h.city ?? undefined;
      latitude = latitude ?? h.latitude ?? undefined;
      longitude = longitude ?? h.longitude ?? undefined;
    }
  }

  if (!hospitalName || !address || !city) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Hospital name, address and city are required",
    );
  }
  if ((latitude == null) !== (longitude == null)) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Provide both latitude and longitude, or neither",
    );
  }

  // duplicate protection: same person, same group, same hospital, still open
  const duplicate = await prisma.bloodRequest.findFirst({
    where: {
      createdById: user.userId,
      isDeleted: false,
      bloodGroup: payload.bloodGroup,
      component: payload.component ?? "WHOLE_BLOOD",
      patientName: { equals: payload.patientName, mode: "insensitive" },
      hospitalName: { equals: hospitalName, mode: "insensitive" },
      status: { in: ACTIVE_STATUSES },
    },
    select: { id: true },
  });
  if (duplicate) {
    throw new AppError(
      httpStatus.CONFLICT,
      "An identical blood request is already active for this patient",
    );
  }

  const now = new Date();
  const created = await prisma.$transaction(async (tx) => {
    const request = await tx.bloodRequest.create({
      data: {
        patientName: payload.patientName,
        bloodGroup: payload.bloodGroup,
        component: payload.component ?? "WHOLE_BLOOD",
        unitsRequired: payload.unitsRequired,
        urgency: payload.urgency ?? "NORMAL",
        hospitalName,
        address,
        city,
        latitude,
        longitude,
        contactNumber: payload.contactNumber,
        note: payload.note,
        neededBy,
        status: autoVerified ? "VERIFIED" : "PENDING",
        verifiedAt: autoVerified ? now : null,
        verifiedById: autoVerified ? user.userId : null,
        createdById: user.userId,
        patientId,
        hospitalId,
      },
    });

    await AuditLogServices.record(
      {
        action: "BLOOD_REQUEST_CREATED",
        entityType: "BloodRequest",
        entityId: request.id,
        description: `Blood request created for ${request.patientName} (${request.bloodGroup}, ${request.unitsRequired} unit(s), ${request.urgency})`,
        actor: user,
        newValue: {
          status: request.status,
          urgency: request.urgency,
          bloodGroup: request.bloodGroup,
        },
      },
      tx,
    );

    return request;
  });

  void NotificationEvents.bloodRequestCreated(created.id);
  if (autoVerified) void MatchingServices.sendWave(created.id);

  return getRequestById(created.id);
};

const getRequestById = (id: string) =>
  prisma.bloodRequest.findUnique({
    where: { id },
    include: listInclude,
  });

const assertTransition = (
  current: BloodRequestStatus,
  allowed: BloodRequestStatus[],
  action: string,
) => {
  if (!allowed.includes(current)) {
    throw new AppError(
      httpStatus.CONFLICT,
      `Cannot ${action} a request that is ${current}`,
    );
  }
};

const verifyBloodRequest = async (requestId: string, user: IRequestUser) => {
  const request = await prisma.bloodRequest.findFirst({
    where: { id: requestId, isDeleted: false },
  });
  if (!request) throw new AppError(httpStatus.NOT_FOUND, "Blood request not found");
  assertTransition(request.status, ["PENDING"], "verify");

  if (request.neededBy.getTime() <= Date.now())
    throw new AppError(httpStatus.BAD_REQUEST, "This request is already overdue");

  // conditional update => two verifiers cannot both succeed
  const updated = await prisma.$transaction(async (tx) => {
    const res = await tx.bloodRequest.updateMany({
      where: { id: requestId, status: "PENDING" },
      data: { status: "VERIFIED", verifiedAt: new Date(), verifiedById: user.userId },
    });
    if (res.count === 0)
      throw new AppError(httpStatus.CONFLICT, "Request was already processed");

    await AuditLogServices.record(
      {
        action: "BLOOD_REQUEST_VERIFIED",
        entityType: "BloodRequest",
        entityId: requestId,
        description: `Blood request verified by ${user.role.toLowerCase()} ${user.email}`,
        actor: user,
        oldValue: { status: "PENDING" },
        newValue: { status: "VERIFIED" },
      },
      tx,
    );
    return tx.bloodRequest.findUnique({ where: { id: requestId }, include: listInclude });
  });

  void NotificationEvents.bloodRequestVerified(requestId);
  void MatchingServices.sendWave(requestId, { actor: user });

  return updated;
};

const rejectBloodRequest = async (
  requestId: string,
  rejectionReason: string,
  user: IRequestUser,
) => {
  const request = await prisma.bloodRequest.findFirst({
    where: { id: requestId, isDeleted: false },
  });
  if (!request) throw new AppError(httpStatus.NOT_FOUND, "Blood request not found");
  assertTransition(request.status, ["PENDING"], "reject");

  const updated = await prisma.$transaction(async (tx) => {
    const res = await tx.bloodRequest.updateMany({
      where: { id: requestId, status: "PENDING" },
      data: { status: "REJECTED", rejectionReason, verifiedById: user.userId },
    });
    if (res.count === 0)
      throw new AppError(httpStatus.CONFLICT, "Request was already processed");

    await AuditLogServices.record(
      {
        action: "BLOOD_REQUEST_REJECTED",
        entityType: "BloodRequest",
        entityId: requestId,
        description: `Blood request rejected: ${rejectionReason}`,
        actor: user,
        oldValue: { status: "PENDING" },
        newValue: { status: "REJECTED" },
      },
      tx,
    );
    return tx.bloodRequest.findUnique({ where: { id: requestId }, include: listInclude });
  });

  void NotificationEvents.bloodRequestRejected(requestId);
  return updated;
};

const cancelBloodRequest = async (
  requestId: string,
  reason: string | undefined,
  user: IRequestUser,
) => {
  const request = await prisma.bloodRequest.findFirst({
    where: { id: requestId, isDeleted: false },
    include: { hospital: { select: { userId: true } } },
  });
  if (!request) throw new AppError(httpStatus.NOT_FOUND, "Blood request not found");

  const isOwner =
    request.createdById === user.userId || request.hospital?.userId === user.userId;
  if (!isOwner && user.role !== "ADMIN") {
    throw new AppError(httpStatus.FORBIDDEN, "You cannot cancel this request");
  }
  assertTransition(request.status, ACTIVE_STATUSES, "cancel");

  const donorUserIds = await prisma.$transaction(async (tx) => {
    await tx.bloodRequest.update({
      where: { id: requestId },
      data: { status: "CANCELLED", cancelledAt: new Date() },
    });
    const notified = await closeOpenMatches(tx, requestId, ["NOTIFIED"]);
    const accepted = await closeOpenMatches(tx, requestId, ["ACCEPTED"]);

    await AuditLogServices.record(
      {
        action: "BLOOD_REQUEST_CANCELLED",
        entityType: "BloodRequest",
        entityId: requestId,
        description: `Blood request cancelled${reason ? `: ${reason}` : ""}`,
        actor: user,
        oldValue: { status: request.status },
        newValue: { status: "CANCELLED" },
      },
      tx,
    );
    return [...notified, ...accepted];
  });

  void NotificationEvents.bloodRequestCancelled(
    requestId,
    donorUserIds,
    isOwner,
  );

  return getRequestById(requestId);
};

/** Admin / volunteer can force an extra wider wave when donors are scarce. */
const rematch = async (requestId: string, user: IRequestUser) => {
  const request = await prisma.bloodRequest.findFirst({
    where: { id: requestId, isDeleted: false },
    select: { status: true },
  });
  if (!request) throw new AppError(httpStatus.NOT_FOUND, "Blood request not found");
  assertTransition(request.status, ["VERIFIED", "MATCHING"], "re-match");

  const result = await MatchingServices.sendWave(requestId, {
    force: true,
    actor: user,
  });
  if (!result) {
    throw new AppError(
      httpStatus.CONFLICT,
      "No additional wave is needed (units already covered or request closed)",
    );
  }
  return result;
};

const getMyRequests = async (query: IBloodRequestQuery, user: IRequestUser) => {
  const { page, limit, skip } = paginate(query);
  const ownership: Prisma.BloodRequestWhereInput =
    user.role === "HOSPITAL"
      ? { OR: [{ createdById: user.userId }, { hospital: { userId: user.userId } }] }
      : { createdById: user.userId };

  const where: Prisma.BloodRequestWhereInput = {
    AND: [ownership, ...buildFilters(query)],
  };

  const [data, total] = await Promise.all([
    prisma.bloodRequest.findMany({
      where,
      include: listInclude,
      skip,
      take: limit,
      orderBy: orderBy(query),
    }),
    prisma.bloodRequest.count({ where }),
  ]);

  return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
};

const getAllBloodRequests = async (query: IBloodRequestQuery) => {
  const { page, limit, skip } = paginate(query);
  const where: Prisma.BloodRequestWhereInput = { AND: buildFilters(query) };

  const [data, total] = await Promise.all([
    prisma.bloodRequest.findMany({
      where,
      include: listInclude,
      skip,
      take: limit,
      orderBy: orderBy(query),
    }),
    prisma.bloodRequest.count({ where }),
  ]);

  return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
};

const getSingleBloodRequest = async (requestId: string, user: IRequestUser) => {
  const request = await prisma.bloodRequest.findFirst({
    where: { id: requestId, isDeleted: false },
    include: {
      ...listInclude,
      hospital: { select: { id: true, name: true, city: true, userId: true, contactNumber: true } },
    },
  });
  if (!request) throw new AppError(httpStatus.NOT_FOUND, "Blood request not found");

  const isStaff = user.role === "ADMIN" || user.role === "VOLUNTEER";
  const isOwner =
    request.createdById === user.userId || request.hospital?.userId === user.userId;

  let myMatch = null;
  if (user.role === "DONOR") {
    myMatch = await prisma.donorMatch.findFirst({
      where: { requestId, donor: { userId: user.userId } },
      select: { id: true, status: true, wave: true, distanceKm: true, expiresAt: true },
    });
  }

  if (!isStaff && !isOwner && !myMatch) {
    throw new AppError(httpStatus.FORBIDDEN, "You cannot view this request");
  }

  let matches: unknown[] | undefined;
  if (isStaff || isOwner) {
    const rows = await prisma.donorMatch.findMany({
      where: { requestId },
      include: {
        donor: {
          select: {
            id: true,
            name: true,
            bloodGroup: true,
            contactNumber: true,
            city: true,
          },
        },
        donation: { select: { id: true, donatedAt: true, units: true } },
      },
      orderBy: [{ status: "asc" }, { score: "desc" }],
    });
    // owners only see donor contact after the donor accepted
    matches = rows.map((m) =>
      isStaff || ["ACCEPTED", "DONATED"].includes(m.status)
        ? m
        : { ...m, donor: { ...m.donor, contactNumber: null, name: "Donor" } },
    );
  }

  const { hospital, ...rest } = request;
  return {
    ...rest,
    hospital: hospital
      ? { id: hospital.id, name: hospital.name, city: hospital.city }
      : null,
    // donors only get contact details for requests they were matched to
    contactNumber: isStaff || isOwner || myMatch ? request.contactNumber : null,
    myMatch,
    matches,
  };
};

export const BloodRequestServices = {
  createBloodRequest,
  verifyBloodRequest,
  rejectBloodRequest,
  cancelBloodRequest,
  rematch,
  getMyRequests,
  getAllBloodRequests,
  getSingleBloodRequest,
};
