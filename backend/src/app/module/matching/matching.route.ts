import { Router } from "express";
import { Role } from "../../../generated/prisma/enums";
import { auth } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { MatchingController } from "./matching.controller";
import { RespondMatchZodSchema } from "./matching.validation";

const router = Router();

router.get("/my", auth(Role.DONOR), MatchingController.getMyMatches);

router.patch(
  "/:matchId/respond",
  auth(Role.DONOR),
  validateRequest(RespondMatchZodSchema),
  MatchingController.respond,
);

export const MatchingRoutes = router;
