import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(process.cwd(), ".env") });

export default {
  node_env: process.env.NODE_ENV,
  port: process.env.PORT,
  database_url: process.env.DATABASE_URL,
  bak_url: process.env.APP_URL,
  frontend_url: process.env.FRONTEND_URL,
  bcrypt_salt_rounds: process.env.BCRYPT_SALT_ROUNDS,
  jwt_access_secret: process.env.JWT_ACCESS_SECRET!,
  jwt_refresh_secret: process.env.JWT_REFRESH_SECRET!,
  jwt_access_expires_in: process.env.JWT_ACCESS_EXPIRES_IN!,
  jwt_refresh_expires_in: process.env.JWT_REFRESH_EXPIRES_IN!,
  google_client_id: process.env.GOOGLE_CLIENT_ID!,
  admin_name: process.env.TESTER_ADMIN_NAME!,
  admin_email: process.env.TESTER_ADMIN_EMAIL!,
  admin_password: process.env.TESTER_ADMIN_PASSWORD!,
  donor_name: process.env.TESTER_DONOR_NAME!,
  donor_email: process.env.TESTER_DONOR_EMAIL!,
  donor_password: process.env.TESTER_DONOR_PASSWORD!,
  patient_name: process.env.TESTER_PATIENT_NAME!,
  patient_email: process.env.TESTER_PATIENT_EMAIL!,
  patient_password: process.env.TESTER_PATIENT_PASSWORD!,
  hospital_name: process.env.TESTER_HOSPITAL_NAME!,
  hospital_email: process.env.TESTER_HOSPITAL_EMAIL!,
  hospital_password: process.env.TESTER_HOSPITAL_PASSWORD!,
  volunteer_name: process.env.TESTER_VOLUNTEER_NAME!,
  volunteer_email: process.env.TESTER_VOLUNTEER_EMAIL!,
  volunteer_password: process.env.TESTER_VOLUNTEER_PASSWORD!,
  sync_admin_from_env: process.env.SYNC_ADMIN_FROM_ENV === "true",
  redis_user: process.env.REDIS_USER!,
  redis_password: process.env.REDIS_PASSWORD!,
  redis_host: process.env.REDIS_HOST!,
  redis_port: process.env.REDIS_PORT!,
  smtp_user: process.env.SMTP_USER!,
  smtp_password: process.env.SMTP_PASSWORD!,
  email_sender: process.env.EMAIL_SENDER!,
  cloudinary_cloud_name: process.env.CLOUDINARY_CLOUD_NAME!,
  cloudinary_api_key: process.env.CLOUDINARY_API_KEY!,
  cloudinary_api_secret: process.env.CLOUDINARY_API_SECRET!,
  // Matching engine
  match_wave_radii_km: (process.env.MATCH_WAVE_RADII_KM ?? "5,10,25,50")
    .split(",")
    .map((v) => Number(v.trim()))
    .filter((v) => Number.isFinite(v) && v > 0),
  match_max_waves: Number(process.env.MATCH_MAX_WAVES ?? 6),
};
