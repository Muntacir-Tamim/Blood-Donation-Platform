import { Router } from "express";
import { Role } from "../../../generated/prisma/enums";
import { auth } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { BloodRequestController } from "./blood-request.controller";
import {
  CancelBloodRequestZodSchema,
  CreateBloodRequestZodSchema,
  RejectBloodRequestZodSchema,
} from "./blood-request.validation";

const router = Router();

router.post(
  "/",
  auth(Role.PATIENT, Role.HOSPITAL),
  validateRequest(CreateBloodRequestZodSchema),
  BloodRequestController.createBloodRequest,
);

router.get(
  "/my-requests",
  auth(Role.PATIENT, Role.HOSPITAL),
  BloodRequestController.getMyRequests,
);

router.get(
  "/",
  auth(Role.ADMIN, Role.VOLUNTEER),
  BloodRequestController.getAllBloodRequests,
);

router.patch(
  "/:requestId/verify",
  auth(Role.ADMIN, Role.VOLUNTEER),
  BloodRequestController.verifyBloodRequest,
);

router.patch(
  "/:requestId/reject",
  auth(Role.ADMIN, Role.VOLUNTEER),
  validateRequest(RejectBloodRequestZodSchema),
  BloodRequestController.rejectBloodRequest,
);

router.patch(
  "/:requestId/cancel",
  auth(Role.PATIENT, Role.HOSPITAL, Role.ADMIN),
  validateRequest(CancelBloodRequestZodSchema),
  BloodRequestController.cancelBloodRequest,
);

router.post(
  "/:requestId/rematch",
  auth(Role.ADMIN, Role.VOLUNTEER),
  BloodRequestController.rematch,
);

router.get(
  "/:requestId",
  auth(Role.PATIENT, Role.HOSPITAL, Role.DONOR, Role.VOLUNTEER, Role.ADMIN),
  BloodRequestController.getSingleBloodRequest,
);

export const BloodRequestRoutes = router;
