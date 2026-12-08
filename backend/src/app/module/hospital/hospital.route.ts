import { Router } from "express";
import { Role } from "../../../generated/prisma/enums";
import { auth } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { HospitalController } from "./hospital.controller";
import { ReviewHospitalZodSchema } from "./hospital.validation";

const router = Router();

router.get(
  "/approved",
  auth(Role.PATIENT, Role.HOSPITAL, Role.VOLUNTEER, Role.ADMIN),
  HospitalController.getApprovedHospitals,
);

router.get("/", auth(Role.ADMIN), HospitalController.getAllHospitals);
router.get("/:hospitalId", auth(Role.ADMIN), HospitalController.getHospitalById);

router.patch(
  "/:hospitalId/review",
  auth(Role.ADMIN),
  validateRequest(ReviewHospitalZodSchema),
  HospitalController.reviewHospital,
);

export const HospitalRoutes = router;
