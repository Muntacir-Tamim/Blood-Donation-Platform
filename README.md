# LifeLink – Blood Donation & Emergency Assistance Platform

Full-stack project built on the same architecture as the Field Service Management (FSM) project:
**Express 5 + Prisma 7 + PostgreSQL + Redis** backend and a **Next.js 16** frontend.

```
Patient / Hospital → Create Blood Request → Verify → Find Compatible Donors
 → Filter by Availability / Location → Notify Donors → Donor Accepts → Donation → Completed
```

## Roles
| Role | What they do |
|------|--------------|
| DONOR | Registers with blood group/location, toggles availability, accepts or declines invitations, sees donation history |
| PATIENT | Creates blood requests, tracks donors who accepted |
| HOSPITAL | Needs admin approval; approved hospitals' requests are auto-verified; can search nearby donors and confirm donations |
| VOLUNTEER | Verifies/rejects requests, escalates matching, confirms donations / no-shows |
| ADMIN | Moderation, hospital approval, users, audit logs, analytics + CSV report |

## Backend challenges and where they are solved
| Challenge | Implementation |
|-----------|----------------|
| Blood compatibility rules | `backend/src/app/lib/bloodCompatibility.ts` (red cells, whole blood, plasma, platelets) |
| Donor eligibility | `lib/donorEligibility.ts` (age 18-60, ≥50 kg, per-component recovery gap, medical deferral, availability) |
| Location-based matching | `lib/geo.ts` (bounding box pre-filter + haversine), city fallback for donors without GPS |
| Emergency prioritization | `matching.service.ts`: CRITICAL/URGENT get shorter wave intervals, larger fan-out, processed first |
| Notification fan-out | `NotificationServices.notifyBulk`: batched inserts, e-mail with concurrency limit, failure isolation |
| Preventing duplicate donor assignments | `@@unique([requestId, donorId])` + `createMany skipDuplicates`; row locks (`SELECT … FOR UPDATE`) on request and donor while accepting; a donor can hold only one ACCEPTED request; capacity check stops over-subscription |

Matching runs in **waves** (radius 5 → 10 → 25 → 50 km, configurable by `MATCH_WAVE_RADII_KM`). A cron job
(`jobs/matching.job.ts`, every minute) sends the next wave when the interval has passed, expires stale
invitations and overdue requests. `jobs/donorEligibility.job.ts` reminds donors when they can donate again.

## Run it
```bash
# backend
cd backend
cp .env.example .env            # fill DATABASE_URL, secrets, Redis, SMTP
npm install                     # or bun install
npx prisma migrate dev --name init   # creates the tables (no migration is shipped)
npm run dev                     # seeds admin + demo accounts + sample donors (non-production)

# frontend
cd ../frontend
# .env.local: NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api/v1, SESSION_SECRET, NEXT_PUBLIC_GOOGLE_CLIENT_ID
npm install && npm run dev
```
Demo logins are on the login page (Admin, Donor, Patient, Hospital, Volunteer). Password defaults to `ChangeMe@123`.

## API summary (`/api/v1`)
- `auth/*`, `user/me` – registration with `role`, OTP verify, login, Google login, profile
- `blood-requests` – `POST /`, `GET /my-requests`, `GET /` (staff), `GET /:id`, `PATCH /:id/verify|reject|cancel`, `POST /:id/rematch`
- `matches` – `GET /my`, `PATCH /:matchId/respond` `{action: ACCEPT|DECLINE}`
- `donations` – `POST /confirm`, `PATCH /matches/:matchId/no-show`, `GET /my`, `GET /`
- `donors` – `GET /me/eligibility`, `PATCH /me/availability`, `GET /nearby`, `GET /` (admin)
- `hospitals` – `GET /approved`, `GET /` (admin), `PATCH /:id/review`
- `analytics` – `/admin`, `/admin/report.csv`, `/donor`, `/requester`, `/volunteer`
- `notifications`, `admin/users`, `admin/audit-logs` – same as FSM

## Kept from FSM unchanged
Auth/JWT/refresh/Redis blacklist, middleware, error handler, cloudinary upload, mail, audit-log service,
notification infrastructure (SSE), UI kit, dashboard shell, filters/tables/pagination, API client, query-key pattern.
