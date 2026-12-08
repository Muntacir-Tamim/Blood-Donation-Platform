import type { BloodComponent } from "../../generated/prisma/enums";

export const ELIGIBILITY_RULES = {
  minAge: 18,
  maxAge: 60,
  minWeightKg: 50,
  // minimum gap between donations (days), depends on what is requested
  gapDays: {
    WHOLE_BLOOD: 90,
    RED_CELLS: 112,
    PLASMA: 28,
    PLATELETS: 14,
  } as Record<BloodComponent, number>,
} as const;

const DAY_MS = 24 * 60 * 60 * 1000;

export const ageInYears = (dob: Date, now = new Date()) => {
  let age = now.getFullYear() - dob.getFullYear();
  const m = now.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) age--;
  return age;
};

export const gapCutoff = (component: BloodComponent, now = new Date()) =>
  new Date(now.getTime() - ELIGIBILITY_RULES.gapDays[component] * DAY_MS);

export interface EligibilityInput {
  bloodGroup: string | null;
  dateOfBirth: Date | null;
  weightKg: number | null;
  lastDonationDate: Date | null;
  hasMedicalDeferral: boolean;
  medicalDeferralUntil: Date | null;
  isAvailable: boolean;
  isDeleted?: boolean;
}

export interface EligibilityResult {
  eligible: boolean;
  reasons: string[];
  nextEligibleDate: Date | null;
}

export const checkDonorEligibility = (
  donor: EligibilityInput,
  component: BloodComponent = "WHOLE_BLOOD",
  now = new Date(),
  { requireAvailability = true } = {},
): EligibilityResult => {
  const reasons: string[] = [];
  let nextEligibleDate: Date | null = null;

  if (donor.isDeleted) reasons.push("Donor account is deleted");
  if (!donor.bloodGroup) reasons.push("Blood group is not set");

  if (!donor.dateOfBirth) {
    reasons.push("Date of birth is not set");
  } else {
    const age = ageInYears(donor.dateOfBirth, now);
    if (age < ELIGIBILITY_RULES.minAge || age > ELIGIBILITY_RULES.maxAge) {
      reasons.push(
        `Age must be between ${ELIGIBILITY_RULES.minAge} and ${ELIGIBILITY_RULES.maxAge}`,
      );
    }
  }

  if (donor.weightKg == null) {
    reasons.push("Weight is not set");
  } else if (donor.weightKg < ELIGIBILITY_RULES.minWeightKg) {
    reasons.push(`Weight must be at least ${ELIGIBILITY_RULES.minWeightKg} kg`);
  }

  if (donor.lastDonationDate) {
    const next = new Date(
      donor.lastDonationDate.getTime() +
        ELIGIBILITY_RULES.gapDays[component] * DAY_MS,
    );
    if (next > now) {
      nextEligibleDate = next;
      reasons.push(
        `Last donation was too recent (next eligible on ${next.toISOString().slice(0, 10)})`,
      );
    }
  }

  if (
    donor.hasMedicalDeferral &&
    (!donor.medicalDeferralUntil || donor.medicalDeferralUntil > now)
  ) {
    reasons.push("Donor is under a medical deferral");
    if (
      donor.medicalDeferralUntil &&
      (!nextEligibleDate || donor.medicalDeferralUntil > nextEligibleDate)
    ) {
      nextEligibleDate = donor.medicalDeferralUntil;
    }
  }

  if (requireAvailability && !donor.isAvailable) {
    reasons.push("Donor marked themselves unavailable");
  }

  return { eligible: reasons.length === 0, reasons, nextEligibleDate };
};
