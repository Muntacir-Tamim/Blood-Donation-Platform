import type { Request, Response } from "express";
import httpStatus from "http-status";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import type { IRequestUser } from "../auth/auth.interface";
import { NearbyDonorsQueryZodSchema } from "./donor.validation";
import { DonorServices } from "./donor.service";

const getMyEligibility = catchAsync(async (req: Request, res: Response) => {
  const result = await DonorServices.getMyEligibility(
    req.user as IRequestUser,
    req.query.component as string | undefined,
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Eligibility retrieved successfully",
    data: result,
  });
});

const setAvailability = catchAsync(async (req: Request, res: Response) => {
  const result = await DonorServices.setAvailability(
    req.body.isAvailable,
    req.user as IRequestUser,
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: `You are now ${result.isAvailable ? "available" : "unavailable"}`,
    data: result,
  });
});

const findNearbyDonors = catchAsync(async (req: Request, res: Response) => {
  const query = NearbyDonorsQueryZodSchema.parse(req.query);
  const result = await DonorServices.findNearbyDonors(query);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Nearby donors retrieved successfully",
    data: result,
  });
});

const getAllDonors = catchAsync(async (req: Request, res: Response) => {
  const { data, meta } = await DonorServices.getAllDonors(req.query);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Donors retrieved successfully",
    data,
    meta,
  });
});

const getDonorById = catchAsync(async (req: Request, res: Response) => {
  const result = await DonorServices.getDonorById(req.params.donorId as string);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Donor retrieved successfully",
    data: result,
  });
});

export const DonorController = {
  getMyEligibility,
  setAvailability,
  findNearbyDonors,
  getAllDonors,
  getDonorById,
};
