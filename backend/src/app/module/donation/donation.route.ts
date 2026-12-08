import { Router } from "express";
import { Role } from "../../../generated/prisma/enums";
import { auth } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { DonationController } from "./donation.controller";
import {
  ConfirmDonationZodSchema,
  NoShowZodSchema,
} from "./donation.validation";

const router = Router();

router.post(
  "/confirm",
  auth(Role.HOSPITAL, Role.VOLUNTEER, Role.ADMIN),
  validateRequest(ConfirmDonationZodSchema),
  DonationController.confirmDonation,
);

router.patch(
  "/matches/:matchId/no-show",
  auth(Role.HOSPITAL, Role.VOLUNTEER, Role.ADMIN),
  validateRequest(NoShowZodSchema),
  DonationController.markNoShow,
);

router.get("/my", auth(Role.DONOR), DonationController.getMyDonations);

router.get(
  "/",
  auth(Role.HOSPITAL, Role.VOLUNTEER, Role.ADMIN),
  DonationController.getAllDonations,
);

export const DonationRoutes = router;
