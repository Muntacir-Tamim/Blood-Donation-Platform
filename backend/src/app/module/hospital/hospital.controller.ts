import type { Request, Response } from "express";
import httpStatus from "http-status";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import type { IRequestUser } from "../auth/auth.interface";
import { HospitalServices } from "./hospital.service";

const getAllHospitals = catchAsync(async (req: Request, res: Response) => {
  const { data, meta } = await HospitalServices.getAllHospitals(req.query);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Hospitals retrieved successfully",
    data,
    meta,
  });
});

const getApprovedHospitals = catchAsync(async (req: Request, res: Response) => {
  const result = await HospitalServices.getApprovedHospitals(
    req.query.city as string | undefined,
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Approved hospitals retrieved successfully",
    data: result,
  });
});

const getHospitalById = catchAsync(async (req: Request, res: Response) => {
  const result = await HospitalServices.getHospitalById(
    req.params.hospitalId as string,
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Hospital retrieved successfully",
    data: result,
  });
});

const reviewHospital = catchAsync(async (req: Request, res: Response) => {
  const result = await HospitalServices.reviewHospital(
    req.params.hospitalId as string,
    req.body,
    req.user as IRequestUser,
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: `Hospital ${req.body.status.toLowerCase()} successfully`,
    data: result,
  });
});

export const HospitalController = {
  getAllHospitals,
  getApprovedHospitals,
  getHospitalById,
  reviewHospital,
};
