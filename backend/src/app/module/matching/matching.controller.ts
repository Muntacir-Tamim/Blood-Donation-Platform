import type { Request, Response } from "express";
import httpStatus from "http-status";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import type { IRequestUser } from "../auth/auth.interface";
import { MatchingServices } from "./matching.service";
import { MatchQueryServices } from "./matching.query";

const respond = catchAsync(async (req: Request, res: Response) => {
  const result = await MatchingServices.respondToMatch(
    req.params.matchId as string,
    req.body,
    req.user as IRequestUser,
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message:
      req.body.action === "ACCEPT"
        ? "Thank you! You accepted the request"
        : "Request declined",
    data: result,
  });
});

const getMyMatches = catchAsync(async (req: Request, res: Response) => {
  const { data, meta } = await MatchQueryServices.getMyMatches(
    req.query,
    req.user as IRequestUser,
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Matches retrieved successfully",
    data,
    meta,
  });
});

export const MatchingController = { respond, getMyMatches };
