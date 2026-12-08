import type { BloodComponent, BloodGroup, Urgency } from "@/types";

export const BLOOD_GROUPS: BloodGroup[] = [
  "A_POSITIVE",
  "A_NEGATIVE",
  "B_POSITIVE",
  "B_NEGATIVE",
  "AB_POSITIVE",
  "AB_NEGATIVE",
  "O_POSITIVE",
  "O_NEGATIVE",
];

export const BLOOD_GROUP_LABEL: Record<BloodGroup, string> = {
  A_POSITIVE: "A+",
  A_NEGATIVE: "A-",
  B_POSITIVE: "B+",
  B_NEGATIVE: "B-",
  AB_POSITIVE: "AB+",
  AB_NEGATIVE: "AB-",
  O_POSITIVE: "O+",
  O_NEGATIVE: "O-",
};

export const BLOOD_GROUP_OPTIONS = BLOOD_GROUPS.map((value) => ({
  value,
  label: BLOOD_GROUP_LABEL[value],
}));

export const BLOOD_COMPONENT_OPTIONS: { value: BloodComponent; label: string }[] = [
  { value: "WHOLE_BLOOD", label: "Whole blood" },
  { value: "RED_CELLS", label: "Red cells" },
  { value: "PLASMA", label: "Plasma" },
  { value: "PLATELETS", label: "Platelets" },
];

export const URGENCY_OPTIONS: { value: Urgency; label: string }[] = [
  { value: "NORMAL", label: "Normal" },
  { value: "URGENT", label: "Urgent (within hours)" },
  { value: "CRITICAL", label: "Critical (emergency)" },
];

export const GENDER_OPTIONS = [
  { value: "MALE", label: "Male" },
  { value: "FEMALE", label: "Female" },
  { value: "OTHER", label: "Other" },
];

export const formatBloodGroup = (group: BloodGroup | null | undefined) =>
  group ? BLOOD_GROUP_LABEL[group] : "—";
