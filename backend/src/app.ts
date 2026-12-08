import cookieParser from "cookie-parser";
import cors from "cors";
import crypto from "crypto";
import express, {
  type Application,
  NextFunction,
  type Request,
  type Response,
} from "express";
import httpStatus from "http-status";
import config from "./app/config";
import { globalErrorHandler } from "./app/middleware/globalErrorHandler";
import { notFound } from "./app/middleware/notFound";
import { AuthRoutes } from "./app/module/auth/auth.route";
import { UserRoutes } from "./app/module/user/user.route";

import { BloodRequestRoutes } from "./app/module/blood-request/blood-request.route";
import { DonorRoutes } from "./app/module/donor/donor.route";
import { HospitalRoutes } from "./app/module/hospital/hospital.route";
import { MatchingRoutes } from "./app/module/matching/matching.route";
import { DonationRoutes } from "./app/module/donation/donation.route";
import { NotificationRoutes } from "./app/module/notification/notification.route";
import { AnalyticsRoutes } from "./app/module/analytics/analytics.route";
import helmet from "helmet";
import { authLimiter, globalLimiter } from "./app/middleware/rateLimiter";
import { AuditLogRoutes } from "./app/module/audit-log/audit-log.route";
import { AdminUserRoutes } from "./app/module/admin-user/admin-user.route";

const app: Application = express();

app.set("trust proxy", 1);

app.use(helmet());

app.use(
  cors({
    origin: config.frontend_url,
    credentials: true,
  }),
);

// Enable URL-encoded form data parsing
app.use(express.urlencoded({ extended: true }));

// Middleware to parse JSON bodies
app.use(express.json());
app.use(cookieParser());

//app.use("/api/v1/auth", AuthRoutes);
app.use("/api/v1", globalLimiter);
app.use("/api/v1/auth", authLimiter, AuthRoutes);
app.use("/api/v1/user", UserRoutes);
app.use("/api/v1/blood-requests", BloodRequestRoutes);
app.use("/api/v1/donors", DonorRoutes);
app.use("/api/v1/hospitals", HospitalRoutes);
app.use("/api/v1/matches", MatchingRoutes);
app.use("/api/v1/donations", DonationRoutes);
app.use("/api/v1/notifications", NotificationRoutes);
app.use("/api/v1/analytics", AnalyticsRoutes);
app.use("/api/v1/admin/audit-logs", AuditLogRoutes);
app.use("/api/v1/admin/users", AdminUserRoutes);

app.get("/", async (req: Request, res: Response) => {
  res.status(httpStatus.OK).json({
    success: true,
    message: "Welcome to Blood Donation & Emergency Assistance Platform Backend",
  });
});

app.use(notFound);
app.use(globalErrorHandler);

export default app;
