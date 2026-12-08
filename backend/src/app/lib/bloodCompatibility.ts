import type {
  BloodComponent,
  BloodGroup,
} from "../../generated/prisma/enums";

export const ALL_BLOOD_GROUPS: BloodGroup[] = [
  "A_POSITIVE",
  "A_NEGATIVE",
  "B_POSITIVE",
  "B_NEGATIVE",
  "AB_POSITIVE",
  "AB_NEGATIVE",
  "O_POSITIVE",
  "O_NEGATIVE",
];

type Abo = "A" | "B" | "AB" | "O";
type Rh = "POS" | "NEG";

export const parseBloodGroup = (group: BloodGroup): { abo: Abo; rh: Rh } => {
  const [abo, rh] = group.split("_") as [Abo, "POSITIVE" | "NEGATIVE"];
  return { abo, rh: rh === "POSITIVE" ? "POS" : "NEG" };
};

export const formatBloodGroup = (group: BloodGroup) => {
  const { abo, rh } = parseBloodGroup(group);
  return `${abo}${rh === "POS" ? "+" : "-"}`;
};

// ABO: which donor ABO types a recipient can receive RED CELLS from
const RED_CELL_ABO: Record<Abo, Abo[]> = {
  O: ["O"],
  A: ["A", "O"],
  B: ["B", "O"],
  AB: ["AB", "A", "B", "O"],
};

// ABO: which donor ABO types a recipient can receive PLASMA from (reverse of RBC)
const PLASMA_ABO: Record<Abo, Abo[]> = {
  O: ["O", "A", "B", "AB"],
  A: ["A", "AB"],
  B: ["B", "AB"],
  AB: ["AB"],
};

/**
 * Donor blood groups that are medically compatible with the recipient
 * for the requested component.
 *
 * - RED_CELLS   : standard ABO/Rh red cell rules (Rh- recipients only get Rh-)
 * - WHOLE_BLOOD : same ABO as recipient (ABO-identical), Rh rule as red cells
 * - PLASMA      : reverse ABO rules, Rh does not matter
 * - PLATELETS   : any ABO can be used in an emergency; exact match is preferred
 *                 (handled by ranking), Rh- recipients only get Rh- donors
 */
export const getCompatibleDonorGroups = (
  recipient: BloodGroup,
  component: BloodComponent = "WHOLE_BLOOD",
): BloodGroup[] => {
  const { abo: rAbo, rh: rRh } = parseBloodGroup(recipient);

  return ALL_BLOOD_GROUPS.filter((donor) => {
    const { abo: dAbo, rh: dRh } = parseBloodGroup(donor);

    switch (component) {
      case "RED_CELLS":
        return RED_CELL_ABO[rAbo].includes(dAbo) && (rRh === "POS" || dRh === "NEG");
      case "WHOLE_BLOOD":
        return dAbo === rAbo && (rRh === "POS" || dRh === "NEG");
      case "PLASMA":
        return PLASMA_ABO[rAbo].includes(dAbo);
      case "PLATELETS":
        return rRh === "POS" || dRh === "NEG";
      default:
        return false;
    }
  });
};

export const isCompatible = (
  donor: BloodGroup,
  recipient: BloodGroup,
  component: BloodComponent = "WHOLE_BLOOD",
) => getCompatibleDonorGroups(recipient, component).includes(donor);

/** Recipients that can receive from this donor group (used for donor-side views). */
export const getCompatibleRecipientGroups = (
  donor: BloodGroup,
  component: BloodComponent = "WHOLE_BLOOD",
): BloodGroup[] =>
  ALL_BLOOD_GROUPS.filter((recipient) =>
    isCompatible(donor, recipient, component),
  );
