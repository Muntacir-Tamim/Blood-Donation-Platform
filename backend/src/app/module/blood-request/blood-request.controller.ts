import type { Request, Response } from "express";
import httpStatus from "http-status";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import type { IRequestUser } from "../auth/auth.interface";
import { BloodRequestServices } from "./blood-request.service";

const idParam = (req: Request) => req.params.requestId as string;

const createBloodRequest = catchAsync(async (req: Request, res: Response) => {
  const result = await BloodRequestServices.createBloodRequest(
    req.body,
    req.user as IRequestUser,
  );
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Blood request created successfully",
    data: result,
  });
});

const getMyRequests = catchAsync(async (req: Request, res: Response) => {
  const { data, meta } = await BloodRequestServices.getMyRequests(
    req.query,
    req.user as IRequestUser,
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Blood requests retrieved successfully",
    data,
    meta,
  });
});

const getAllBloodRequests = catchAsync(async (req: Request, res: Response) => {
  const { data, meta } = await BloodRequestServices.getAllBloodRequests(req.query);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "All blood requests retrieved successfully",
    data,
    meta,
  });
});

const getSingleBloodRequest = catchAsync(async (req: Request, res: Response) => {
  const result = await BloodRequestServices.getSingleBloodRequest(
    idParam(req),
    req.user as IRequestUser,
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Blood request retrieved successfully",
    data: result,
  });
});

const verifyBloodRequest = catchAsync(async (req: Request, res: Response) => {
  const result = await BloodRequestServices.verifyBloodRequest(
    idParam(req),
    req.user as IRequestUser,
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Blood request verified. Matching donors are being notified",
    data: result,
  });
});

const rejectBloodRequest = catchAsync(async (req: Request, res: Response) => {
  const result = await BloodRequestServices.rejectBloodRequest(
    idParam(req),
    req.body.rejectionReason,
    req.user as IRequestUser,
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Blood request rejected",
    data: result,
  });
});

const cancelBloodRequest = catchAsync(async (req: Request, res: Response) => {
  const result = await BloodRequestServices.cancelBloodRequest(
    idParam(req),
    req.body?.reason,
    req.user as IRequestUser,
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Blood request cancelled",
    data: result,
  });
});

const rematch = catchAsync(async (req: Request, res: Response) => {
  const result = await BloodRequestServices.rematch(
    idParam(req),
    req.user as IRequestUser,
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Another donor wave was sent",
    data: result,
  });
});

export const BloodRequestController = {
  createBloodRequest,
  getMyRequests,
  getAllBloodRequests,
  getSingleBloodRequest,
  verifyBloodRequest,
  rejectBloodRequest,
  cancelBloodRequest,
  rematch,
};
