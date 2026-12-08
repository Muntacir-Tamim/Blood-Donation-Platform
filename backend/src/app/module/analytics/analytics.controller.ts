import type { Request, Response } from "express";
import httpStatus from "http-status";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import type { IRequestUser } from "../auth/auth.interface";
import { AnalyticsServices } from "./analytics.service";

const ok = (res: Response, message: string, data: unknown) =>
  sendResponse(res, { statusCode: httpStatus.OK, success: true, message, data });

const adminOverview = catchAsync(async (req: Request, res: Response) => {
  ok(res, "Analytics retrieved successfully", await AnalyticsServices.getAdminOverview(req.query));
});

const exportCsv = catchAsync(async (req: Request, res: Response) => {
  const csv = await AnalyticsServices.exportRequestsCsv(req.query);
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="blood-requests-${new Date().toISOString().slice(0, 10)}.csv"`,
  );
  res.status(httpStatus.OK).send(csv);
});

const donorDashboard = catchAsync(async (req: Request, res: Response) => {
  ok(res, "Donor dashboard retrieved", await AnalyticsServices.getDonorDashboard(req.user as IRequestUser));
});

const requesterDashboard = catchAsync(async (req: Request, res: Response) => {
  ok(res, "Dashboard retrieved", await AnalyticsServices.getRequesterDashboard(req.user as IRequestUser));
});

const volunteerDashboard = catchAsync(async (req: Request, res: Response) => {
  ok(res, "Volunteer dashboard retrieved", await AnalyticsServices.getVolunteerDashboard(req.user as IRequestUser));
});

export const AnalyticsController = {
  adminOverview,
  exportCsv,
  donorDashboard,
  requesterDashboard,
  volunteerDashboard,
};
