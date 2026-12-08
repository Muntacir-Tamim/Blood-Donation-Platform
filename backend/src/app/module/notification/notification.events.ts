import { prisma } from "../../lib/prisma";
import { formatBloodGroup } from "../../lib/bloodCompatibility";
import { NotificationServices } from "./notification.service";
import type { INotifyInput } from "./notification.interface";

const { notify, notifyUsers, notifyManagement, notifyBulk, notifyRoles } =
  NotificationServices;

const fmtDate = (d: Date) =>
  d.toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Dhaka",
  });

const safe =
  <A extends unknown[]>(name: string, fn: (...args: A) => Promise<void>) =>
  async (...args: A): Promise<void> => {
    try {
      await fn(...args);
    } catch (error) {
      console.error(`[notification:${name}] failed:`, error);
    }
  };

const loadRequest = (id: string) =>
  prisma.bloodRequest.findUnique({
    where: { id },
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
      city: true,
      neededBy: true,
      rejectionReason: true,
      createdById: true,
      hospital: { select: { userId: true } },
    },
  });

const requestLabel = (r: {
  bloodGroup: Parameters<typeof formatBloodGroup>[0];
  unitsRequired: number;
  hospitalName: string;
}) => `${r.unitsRequired} unit(s) of ${formatBloodGroup(r.bloodGroup)} at ${r.hospitalName}`;

// ---------------------------------------------------------------- requests

const bloodRequestCreated = safe(
  "bloodRequestCreated",
  async (requestId: string) => {
    const r = await loadRequest(requestId);
    if (!r) return;

    await notify({
      userId: r.createdById,
      type: "BLOOD_REQUEST_CREATED",
      title: "Blood request received",
      message:
        r.status === "PENDING"
          ? `Your request for ${requestLabel(r)} is waiting for verification.`
          : `Your request for ${requestLabel(r)} is verified. We are notifying matching donors now.`,
      entityType: "BloodRequest",
      entityId: r.id,
    });

    if (r.status === "PENDING") {
      await notifyRoles(["ADMIN", "VOLUNTEER"], {
        type: "BLOOD_REQUEST_CREATED",
        title:
          r.urgency === "CRITICAL"
            ? "CRITICAL blood request needs verification"
            : "New blood request needs verification",
        message: `${r.patientName} needs ${requestLabel(r)} in ${r.city} (${r.urgency}).`,
        entityType: "BloodRequest",
        entityId: r.id,
        sendEmail: r.urgency !== "NORMAL",
      });
    }
  },
);

const bloodRequestVerified = safe(
  "bloodRequestVerified",
  async (requestId: string) => {
    const r = await loadRequest(requestId);
    if (!r) return;
    await notify({
      userId: r.createdById,
      type: "BLOOD_REQUEST_VERIFIED",
      title: "Blood request verified",
      message: `Your request for ${requestLabel(r)} has been verified. Compatible donors nearby are being notified.`,
      entityType: "BloodRequest",
      entityId: r.id,
      sendEmail: true,
    });
  },
);

const bloodRequestRejected = safe(
  "bloodRequestRejected",
  async (requestId: string) => {
    const r = await loadRequest(requestId);
    if (!r) return;
    await notify({
      userId: r.createdById,
      type: "BLOOD_REQUEST_REJECTED",
      title: "Blood request rejected",
      message: `Your request for ${requestLabel(r)} was rejected.${
        r.rejectionReason ? ` Reason: ${r.rejectionReason}` : ""
      }`,
      entityType: "BloodRequest",
      entityId: r.id,
      sendEmail: true,
    });
  },
);

const bloodRequestCancelled = safe(
  "bloodRequestCancelled",
  async (requestId: string, donorUserIds: string[] = [], byOwner = true) => {
    const r = await loadRequest(requestId);
    if (!r) return;

    if (!byOwner) {
      await notify({
        userId: r.createdById,
        type: "BLOOD_REQUEST_CANCELLED",
        title: "Blood request cancelled",
        message: `Your request for ${requestLabel(r)} was cancelled by an administrator.`,
        entityType: "BloodRequest",
        entityId: r.id,
      });
    }

    await notifyBulk(
      donorUserIds.map((userId) => ({
        userId,
        type: "MATCH_CLOSED",
        title: "Blood request cancelled",
        message: `The request for ${requestLabel(r)} was cancelled. Thank you for being ready to help.`,
        entityType: "BloodRequest",
        entityId: r.id,
      })),
    );
  },
);

const bloodRequestExpired = safe(
  "bloodRequestExpired",
  async (requestId: string) => {
    const r = await loadRequest(requestId);
    if (!r) return;
    await notify({
      userId: r.createdById,
      type: "BLOOD_REQUEST_EXPIRED",
      title: "Blood request expired",
      message: `Your request for ${requestLabel(r)} expired (${r.unitsFulfilled}/${r.unitsRequired} units received). You can create a new request if blood is still needed.`,
      entityType: "BloodRequest",
      entityId: r.id,
      sendEmail: true,
    });
  },
);

// ---------------------------------------------------------------- matching

export interface WaveRecipient {
  userId: string;
  matchId: string;
  distanceKm: number | null;
}

/** Emergency fan-out: one notification per matched donor. */
const donorWaveSent = safe(
  "donorWaveSent",
  async (requestId: string, recipients: WaveRecipient[]) => {
    const r = await loadRequest(requestId);
    if (!r || recipients.length === 0) return;

    const emergency = r.urgency !== "NORMAL";
    const items: INotifyInput[] = recipients.map((rec) => ({
      userId: rec.userId,
      type: "DONOR_MATCH_REQUEST",
      title:
        r.urgency === "CRITICAL"
          ? `CRITICAL: ${formatBloodGroup(r.bloodGroup)} blood needed`
          : `${formatBloodGroup(r.bloodGroup)} blood needed nearby`,
      message: `${r.hospitalName}, ${r.city} needs ${requestLabel(r)} by ${fmtDate(r.neededBy)}${
        rec.distanceKm != null ? ` (${rec.distanceKm.toFixed(1)} km from you)` : ""
      }. Open the app to accept or decline.`,
      entityType: "DonorMatch",
      entityId: rec.matchId,
      sendEmail: emergency,
    }));

    await notifyBulk(items);
  },
);

const donorAccepted = safe("donorAccepted", async (matchId: string) => {
  const m = await prisma.donorMatch.findUnique({
    where: { id: matchId },
    select: {
      id: true,
      requestId: true,
      donor: {
        select: {
          name: true,
          contactNumber: true,
          bloodGroup: true,
        },
      },
    },
  });
  if (!m) return;
  const r = await loadRequest(m.requestId);
  if (!r) return;

  const recipients = [r.createdById, r.hospital?.userId].filter(
    (v): v is string => Boolean(v),
  );

  await notifyUsers(recipients, {
    type: "DONOR_ACCEPTED",
    title: "A donor accepted your request",
    message: `${m.donor.name}${
      m.donor.bloodGroup ? ` (${formatBloodGroup(m.donor.bloodGroup)})` : ""
    } will donate for ${requestLabel(r)} (${r.unitsFulfilled}/${r.unitsRequired} done).${
      m.donor.contactNumber ? ` Contact: ${m.donor.contactNumber}.` : ""
    }`,
    entityType: "BloodRequest",
    entityId: r.id,
    sendEmail: true,
  });
});

const matchesClosed = safe(
  "matchesClosed",
  async (requestId: string, donorUserIds: string[], reason: string) => {
    const r = await loadRequest(requestId);
    if (!r) return;
    await notifyBulk(
      donorUserIds.map((userId) => ({
        userId,
        type: "MATCH_CLOSED" as const,
        title: "Request no longer needs donors",
        message: `The request for ${requestLabel(r)} ${reason} Thank you for being ready to help.`,
        entityType: "BloodRequest",
        entityId: r.id,
      })),
    );
  },
);

// ---------------------------------------------------------------- donation

const donationConfirmed = safe(
  "donationConfirmed",
  async (donationId: string) => {
    const d = await prisma.donation.findUnique({
      where: { id: donationId },
      select: {
        requestId: true,
        donor: { select: { userId: true, name: true } },
      },
    });
    if (!d) return;
    const r = await loadRequest(d.requestId);
    if (!r) return;

    await notify({
      userId: d.donor.userId,
      type: "DONATION_CONFIRMED",
      title: "Thank you for donating!",
      message: `Your donation for ${requestLabel(r)} was confirmed. You can donate again after the recovery period - we will remind you.`,
      entityType: "BloodRequest",
      entityId: r.id,
      sendEmail: true,
    });

    const fulfilled = r.status === "FULFILLED";
    await notifyUsers(
      [r.createdById, r.hospital?.userId].filter((v): v is string => Boolean(v)),
      {
        type: fulfilled ? "BLOOD_REQUEST_FULFILLED" : "DONATION_CONFIRMED",
        title: fulfilled
          ? "Blood request fulfilled"
          : "A donation was completed",
        message: fulfilled
          ? `All ${r.unitsRequired} unit(s) for ${r.patientName} have been donated. Thank you to everyone involved.`
          : `${d.donor.name} donated for ${r.patientName} (${r.unitsFulfilled}/${r.unitsRequired} units).`,
        entityType: "BloodRequest",
        entityId: r.id,
        sendEmail: fulfilled,
      },
    );
  },
);

const donorEligibleAgain = safe(
  "donorEligibleAgain",
  async (donorUserId: string) => {
    await notify({
      userId: donorUserId,
      type: "DONOR_ELIGIBLE_AGAIN",
      title: "You can donate again",
      message:
        "Your recovery period is over and you are eligible to donate again. Keep your availability on so nearby patients can reach you.",
      entityType: "Donor",
      entityId: donorUserId,
      dedupe: false,
      sendEmail: true,
    });
  },
);

// ---------------------------------------------------------------- hospital

const hospitalApplicationSubmitted = safe(
  "hospitalApplicationSubmitted",
  async (hospitalId: string) => {
    const h = await prisma.hospital.findUnique({
      where: { id: hospitalId },
      select: { id: true, name: true, city: true },
    });
    if (!h) return;
    await notifyManagement({
      type: "HOSPITAL_APPLICATION_SUBMITTED",
      title: "New hospital account awaiting approval",
      message: `${h.name}${h.city ? ` (${h.city})` : ""} registered and needs verification.`,
      entityType: "Hospital",
      entityId: h.id,
    });
  },
);

const hospitalReviewed = safe(
  "hospitalReviewed",
  async (hospitalId: string) => {
    const h = await prisma.hospital.findUnique({
      where: { id: hospitalId },
      select: {
        id: true,
        name: true,
        userId: true,
        verificationStatus: true,
        rejectionReason: true,
      },
    });
    if (!h) return;
    const approved = h.verificationStatus === "APPROVED";
    await notify({
      userId: h.userId,
      type: "HOSPITAL_APPLICATION_REVIEWED",
      title: approved ? "Hospital account approved" : "Hospital account rejected",
      message: approved
        ? `${h.name} is verified. You can now create blood requests that are verified automatically.`
        : `${h.name} was not approved.${h.rejectionReason ? ` Reason: ${h.rejectionReason}` : ""}`,
      entityType: "Hospital",
      entityId: h.id,
      sendEmail: true,
    });
  },
);

export const NotificationEvents = {
  bloodRequestCreated,
  bloodRequestVerified,
  bloodRequestRejected,
  bloodRequestCancelled,
  bloodRequestExpired,
  donorWaveSent,
  donorAccepted,
  matchesClosed,
  donationConfirmed,
  donorEligibleAgain,
  hospitalApplicationSubmitted,
  hospitalReviewed,
};
