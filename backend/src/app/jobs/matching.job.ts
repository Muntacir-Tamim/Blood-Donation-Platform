import cron from "node-cron";
import { MatchingServices } from "../module/matching/matching.service";

let running = false;

const run = async () => {
  if (running) return;
  running = true;
  try {
    const staleMatches = await MatchingServices.expireStaleMatches();
    const expiredRequests = await MatchingServices.expireOverdueRequests();
    const waves = await MatchingServices.escalateOpenRequests();
    if (staleMatches || expiredRequests || waves) {
      console.log(
        `[matching] expired matches: ${staleMatches}, expired requests: ${expiredRequests}, waves sent: ${waves}`,
      );
    }
  } catch (error) {
    console.error("[matching] job failed:", error);
  } finally {
    running = false;
  }
};

export const startMatchingJob = () => {
  cron.schedule("* * * * *", run); // every minute: emergencies cannot wait
  console.log("Matching job started (every minute).");
};
