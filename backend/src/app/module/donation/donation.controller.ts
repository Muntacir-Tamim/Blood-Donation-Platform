import type { Request, Response } from "express";
import httpStatus from "http-status";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import type { IRequestUser } from "../auth/auth.interface";
import { DonationServices } from "./donation.service";

const confirmDonation = catchAsync(async (req: Request, res: Response) => {
  const result = await DonationServices.confirmDonation(
    req.body,
    req.user as IRequestUser,
  );
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Donation confirmed",
    data: result,
  });
});

const markNoShow = catchAsync(async (req: Request, res: Response) => {
  const result = await DonationServices.markNoShow(
    req.params.matchId as string,
    req.body?.reason,
    req.user as IRequestUser,
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Donor marked as no-show. A replacement search has started",
    data: result,
  });
});

const getMyDonations = catchAsync(async (req: Request, res: Response) => {
  const { data, meta } = await DonationServices.getMyDonations(
    req.query,
    req.user as IRequestUser,
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Donation history retrieved successfully",
    data,
    meta,
  });
});

const getAllDonations = catchAsync(async (req: Request, res: Response) => {
  const { data, meta } = await DonationServices.getAllDonations(
    req.query,
    req.user as IRequestUser,
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Donations retrieved successfully",
    data,
    meta,
  });
});

export const DonationController = {
  confirmDonation,
  markNoShow,
  getMyDonations,
  getAllDonations,
};
