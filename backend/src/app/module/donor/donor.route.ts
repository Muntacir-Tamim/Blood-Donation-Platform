import { Router } from "express";
import { Role } from "../../../generated/prisma/enums";
import { auth } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { DonorController } from "./donor.controller";
import { AvailabilityZodSchema } from "./donor.validation";

const router = Router();

router.get("/me/eligibility", auth(Role.DONOR), DonorController.getMyEligibility);

router.patch(
  "/me/availability",
  auth(Role.DONOR),
  validateRequest(AvailabilityZodSchema),
  DonorController.setAvailability,
);

// Nearby donor discovery (hospital staff & coordinators)
router.get(
  "/nearby",
  auth(Role.HOSPITAL, Role.VOLUNTEER, Role.ADMIN),
  DonorController.findNearbyDonors,
);

router.get("/", auth(Role.ADMIN), DonorController.getAllDonors);
router.get("/:donorId", auth(Role.ADMIN), DonorController.getDonorById);

export const DonorRoutes = router;
