import { Router } from "express";
import { Role } from "../../../generated/prisma/enums";
import { auth } from "../../middleware/checkAuth";
import { AnalyticsController } from "./analytics.controller";

const router = Router();

router.get("/admin", auth(Role.ADMIN), AnalyticsController.adminOverview);
router.get("/admin/report.csv", auth(Role.ADMIN), AnalyticsController.exportCsv);
router.get("/donor", auth(Role.DONOR), AnalyticsController.donorDashboard);
router.get(
  "/requester",
  auth(Role.PATIENT, Role.HOSPITAL),
  AnalyticsController.requesterDashboard,
);
router.get(
  "/volunteer",
  auth(Role.VOLUNTEER),
  AnalyticsController.volunteerDashboard,
);

export const AnalyticsRoutes = router;
