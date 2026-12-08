import cron from "node-cron";
import { ELIGIBILITY_RULES } from "../lib/donorEligibility";
import { prisma } from "../lib/prisma";
import { NotificationEvents } from "../module/notification/notification.events";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Daily reminder for donors whose recovery period ended in the last 24h. */
const run = async () => {
  try {
    const now = Date.now();
    const gap = ELIGIBILITY_RULES.gapDays.WHOLE_BLOOD * DAY_MS;
    const donors = await prisma.donor.findMany({
      where: {
        isDeleted: false,
        lastDonationDate: { gt: new Date(now - gap - DAY_MS), lte: new Date(now - gap) },
        user: { status: "ACTIVE", isDeleted: false },
      },
      select: { userId: true },
    });
    for (const d of donors) await NotificationEvents.donorEligibleAgain(d.userId);
    if (donors.length) console.log(`[eligibility] reminded ${donors.length} donor(s)`);
  } catch (error) {
    console.error("[eligibility] job failed:", error);
  }
};

export const startDonorEligibilityJob = () => {
  cron.schedule("0 9 * * *", run, { timezone: "Asia/Dhaka" });
  console.log("Donor eligibility reminder job started (daily 09:00 Asia/Dhaka).");
};
