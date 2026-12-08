import bcrypt from "bcryptjs";
import crypto from "crypto";
import ejs from "ejs";
import type { TokenPayload } from "google-auth-library";
import type { JwtPayload, SignOptions } from "jsonwebtoken";
import path from "path";
import httpStatus from "http-status";
import type { Prisma } from "../../../generated/prisma/client";
import {
  AuthProvider,
  Role,
  UserStatus,
} from "../../../generated/prisma/enums";
import config from "../../config";
import { googleClient } from "../../lib/googleAuth";
import { transporter } from "../../lib/nodemailer";
import { prisma } from "../../lib/prisma";
import { redisClient } from "../../lib/redis";
import { TokenBlacklist } from "../../lib/tokenBlacklist";
import { AppError } from "../../utils/AppError";
import { jwtUtils } from "../../utils/jwt";
import { NotificationEvents } from "../notification/notification.events";
import type {
  IForgotPasswordPayload,
  IGoogleLoginPayload,
  ILoginUserPayload,
  IRegistrationPayload,
  IRegistrationProfile,
  IRequestUser,
  IResetPasswordPayload,
  IVerifyEmailPayload,
} from "./auth.interface";

type RoleProfileData = Pick<
  Prisma.UserCreateInput,
  "donor" | "patient" | "hospital" | "volunteer"
>;

const SELF_REGISTER_ROLES = [
  Role.DONOR,
  Role.PATIENT,
  Role.VOLUNTEER,
] as const;

const buildRoleProfile = (
  role: Role,
  name: string,
  email: string,
  profile: IRegistrationProfile = {},
): RoleProfileData => {
  const contactNumber = profile.contactNumber || "";

  switch (role) {
    case Role.DONOR:
      return {
        donor: {
          create: {
            name,
            email,
            contactNumber,
            gender: profile.gender,
            bloodGroup: profile.bloodGroup,
            dateOfBirth: profile.dateOfBirth
              ? new Date(profile.dateOfBirth)
              : undefined,
            weightKg: profile.weightKg,
            address: profile.address,
            city: profile.city,
            area: profile.area,
            latitude: profile.latitude,
            longitude: profile.longitude,
            lastDonationDate: profile.lastDonationDate
              ? new Date(profile.lastDonationDate)
              : undefined,
          },
        },
      } as RoleProfileData;
    case Role.PATIENT:
      return {
        patient: {
          create: {
            name,
            email,
            contactNumber,
            gender: profile.gender,
            bloodGroup: profile.bloodGroup,
            address: profile.address,
            city: profile.city,
          },
        },
      } as RoleProfileData;
    case Role.HOSPITAL:
      return {
        hospital: {
          create: {
            name: profile.hospitalName || name,
            email,
            contactNumber,
            registrationNumber: profile.registrationNumber,
            address: profile.address,
            city: profile.city,
            latitude: profile.latitude,
            longitude: profile.longitude,
            verificationStatus: "PENDING",
          },
        },
      } as RoleProfileData;
    case Role.VOLUNTEER:
      return {
        volunteer: {
          create: {
            name,
            email,
            contactNumber,
            gender: profile.gender,
            address: profile.address,
            city: profile.city,
            latitude: profile.latitude,
            longitude: profile.longitude,
          },
        },
      } as RoleProfileData;
    default:
      throw new AppError(httpStatus.BAD_REQUEST, "Role is not allowed here");
  }
};

const roleProfileInclude = {
  donor: true,
  patient: true,
  hospital: true,
  volunteer: true,
  admin: true,
} as const;

const registerUser = async (payload: IRegistrationPayload) => {
  const { name, password, role, profile } = payload;

  const email = payload.email.trim().toLowerCase();

  const isUserExists = await prisma.user.findUnique({
    where: { email },
  });

  if (isUserExists) {
    throw new Error("User with this email already exists");
  }

  const hashedPassword = await bcrypt.hash(password, 8);

  const expirationSeconds = 5 * 60;

  const otpKey = `registration-otp:${email}`;
  const otpValue = crypto.randomInt(100000, 1000000).toString();

  await redisClient.set(otpKey, otpValue, {
    expiration: {
      type: "EX",
      value: expirationSeconds,
    },
  });

  const registrationKey = `registration-data:${email}`;
  const redisUserDataPayload = {
    name,
    email,
    password: hashedPassword,
    role,
    profile,
  };

  await redisClient.set(registrationKey, JSON.stringify(redisUserDataPayload), {
    expiration: {
      type: "EX",
      value: expirationSeconds,
    },
  });

  const tempatePath = path.join(
    process.cwd(),
    "src/app/templates/registration-user-otp.ejs",
  );

  const html = await ejs.renderFile(tempatePath, {
    name,
    email,
    otp: otpValue,
    expirationMinutes: expirationSeconds / 60,
  });

  await transporter.sendMail({
    from: config.email_sender,
    to: email,
    subject: "Email Verification",
    html,
  });
};

const verifyUserEmail = async (payload: IVerifyEmailPayload) => {
  const otp = payload.otp;
  const email = payload.email.trim().toLowerCase();

  const isUserExist = await prisma.user.findUnique({
    where: { email },
  });

  if (isUserExist?.status === "BLOCKED") {
    throw new Error("User is Blocked");
  }

  if (isUserExist?.emailVerified) {
    throw new Error("Email ALready Verified");
  }

  if (isUserExist?.isDeleted || isUserExist?.status === "DELETED") {
    throw new Error("User is Deleted");
  }

  const otpKey = `registration-otp:${email}`;

  const redisOtp = await redisClient.get(otpKey);

  if (!redisOtp) {
    throw new Error("Invalid OTP");
  }

  if (redisOtp !== otp) {
    throw new Error("OTP Does Not Match");
  }

  await redisClient.del(otpKey);

  const registrationKey = `registration-data:${email}`;

  const redisUserData = await redisClient.get(registrationKey);

  if (!redisUserData) {
    throw new Error("Registration data expired. Please register again.");
  }

  const userPayload: IRegistrationPayload = JSON.parse(redisUserData);

  const createdUser = await prisma.user.create({
    data: {
      name: userPayload.name,
      email: userPayload.email,
      password: userPayload.password,
      role: userPayload.role,
      status: UserStatus.ACTIVE,
      emailVerified: true,
      ...buildRoleProfile(
        userPayload.role,
        userPayload.name,
        userPayload.email,
        userPayload.profile,
      ),
    },
    omit: { password: true },
    include: roleProfileInclude,
  });

  await redisClient.del(registrationKey);

  if (createdUser.role === Role.HOSPITAL) {
    void NotificationEvents.hospitalApplicationSubmitted(
      createdUser.hospital?.id as string,
    );
  }

  try {
    const tempatePath = path.join(
      process.cwd(),
      "src/app/templates/welcome-email.ejs",
    );
    const html = await ejs.renderFile(tempatePath, {
      name: createdUser.name,
      role: createdUser.role,
    });
    await transporter.sendMail({
      from: config.email_sender,
      to: email,
      subject: "Welcome To Blood Donation & Emergency Assistance Platform",
      html,
    });
  } catch (error) {
    console.error("[auth] welcome email failed:", error);
  }

  const { donor, patient, hospital, volunteer, admin, ...user } = createdUser;
  const jwtPayload = {
    userId: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };

  const accessToken = jwtUtils.createToken(
    jwtPayload,
    config.jwt_access_secret,
    config.jwt_access_expires_in as SignOptions,
  );

  const refreshToken = jwtUtils.createToken(
    jwtPayload,
    config.jwt_refresh_secret,
    config.jwt_refresh_expires_in as SignOptions,
  );

  return {
    user,
    profile: donor ?? patient ?? hospital ?? volunteer ?? admin ?? null,
    accessToken,
    refreshToken,
  };
};

const loginUser = async (payload: ILoginUserPayload) => {
  const { password } = payload;
  const email = payload.email.trim().toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw new Error("User not found");
  }

  if (user.status === UserStatus.BLOCKED) {
    throw new Error("User is blocked");
  }

  if (user.isDeleted || user.status === UserStatus.DELETED) {
    throw new Error("User is deleted");
  }

  if (!user.emailVerified) {
    throw new Error("Please verify your email first");
  }

  if (user.password === null && user.googleId !== null) {
    throw new Error(
      "User Already Has Account Registered With Google. Try To Login With Google.",
    );
  }

  const isPasswordMatched = await bcrypt.compare(
    password,
    user.password as string,
  );

  if (!isPasswordMatched) {
    throw new Error("Invalid credentials");
  }

  const jwtPayload = {
    userId: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };

  const accessToken = jwtUtils.createToken(
    jwtPayload,
    config.jwt_access_secret,
    config.jwt_access_expires_in as SignOptions,
  );

  const refreshToken = jwtUtils.createToken(
    jwtPayload,
    config.jwt_refresh_secret,
    config.jwt_refresh_expires_in as SignOptions,
  );

  return {
    accessToken,
    refreshToken,
  };
};

const getMe = async (user: IRequestUser) => {
  const isUserExists = await prisma.user.findUnique({
    where: {
      id: user.userId,
    },
    include: roleProfileInclude,
    omit: {
      password: true,
    },
  });

  if (!isUserExists) {
    throw new Error("User not found");
  }

  return isUserExists;
};

const logout = async (tokens: {
  accessToken?: string;
  refreshToken?: string;
}) => {
  const jobs: Promise<void>[] = [];

  if (tokens.accessToken) {
    jobs.push(TokenBlacklist.blacklistToken(tokens.accessToken));
  }
  if (tokens.refreshToken) {
    jobs.push(TokenBlacklist.blacklistToken(tokens.refreshToken));
  }

  await Promise.all(jobs);
};

const refreshToken = async (token: string) => {
  if (await TokenBlacklist.isTokenBlacklisted(token)) {
    throw new Error("Refresh token has been revoked. Please log in again.");
  }

  const verifiedRefreshToken = jwtUtils.verifyToken(
    token,
    config.jwt_refresh_secret,
  );

  if (!verifiedRefreshToken.success || !verifiedRefreshToken.data) {
    throw new Error(
      config.node_env === "development"
        ? verifiedRefreshToken.error
        : "Invalid refresh token",
    );
  }

  const data = verifiedRefreshToken.data as JwtPayload;

  const user = await prisma.user.findUnique({
    where: { id: data.userId },
  });

  if (!user || user.isDeleted || user.status !== UserStatus.ACTIVE) {
    throw new Error("User is inactive or not found");
  }

  const jwtPayload = {
    userId: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };

  const accessToken = jwtUtils.createToken(
    jwtPayload,
    config.jwt_access_secret,
    config.jwt_access_expires_in as SignOptions,
  );

  const refreshToken = jwtUtils.createToken(
    jwtPayload,
    config.jwt_refresh_secret,
    config.jwt_refresh_expires_in as SignOptions,
  );

  return {
    accessToken,
    refreshToken,
  };
};

const googleLogin = async (payload: IGoogleLoginPayload) => {
  let googleIdTokenPayload: TokenPayload | null | undefined = null;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: payload.idToken,
      audience: config.google_client_id,
    });

    googleIdTokenPayload = ticket.getPayload();
  } catch (error) {
    console.log("Google ID Token Verification Failed", error);
    throw new Error("Invalid Or Expired Google Id Token");
  }

  if (!googleIdTokenPayload) {
    throw new Error("Invalid Or Expired Google Id Token");
  }

  if (!googleIdTokenPayload.email) {
    throw new Error("Google Email Not Found");
  }
  if (!googleIdTokenPayload.name) {
    throw new Error("Google Email User Name Not Found");
  }

  const ifcustomerExistWithGoogleAuth = await prisma.user.findUnique({
    where: {
      email: googleIdTokenPayload.email,
      googleId: googleIdTokenPayload.sub,
    },
  });

  const googleRole: Role =
    payload.role && SELF_REGISTER_ROLES.includes(payload.role as never)
      ? (payload.role as Role)
      : Role.DONOR;

  let user = ifcustomerExistWithGoogleAuth;

  if (!ifcustomerExistWithGoogleAuth) {
    const ifcustomerExistWithCredentials = await prisma.user.findUnique({
      where: {
        email: googleIdTokenPayload.email,
        authProvider: AuthProvider.CREDENTIAL,
      },
    });

    if (ifcustomerExistWithCredentials) {
      if (!ifcustomerExistWithCredentials.emailVerified) {
        throw new Error("Email Not Verified");
      }

      if (ifcustomerExistWithCredentials.status === UserStatus.BLOCKED) {
        throw new Error("User Is Blocked");
      }

      if (
        ifcustomerExistWithCredentials.isDeleted ||
        ifcustomerExistWithCredentials.status === UserStatus.DELETED
      ) {
        throw new Error("User Is Deleted");
      }

      user = await prisma.user.update({
        where: {
          id: ifcustomerExistWithCredentials.id,
        },

        data: {
          googleId: googleIdTokenPayload.sub,
        },
      });
    } else {
      // Google Register
      user = await prisma.user.create({
        data: {
          name: googleIdTokenPayload.name,
          email: googleIdTokenPayload.email,
          role: googleRole,
          googleId: googleIdTokenPayload.sub,
          authProvider: AuthProvider.GOOGLE,
          emailVerified: true,
          ...buildRoleProfile(
            googleRole,
            googleIdTokenPayload.name,
            googleIdTokenPayload.email,
          ),
        },
      });

      const tempatePath = path.join(
        process.cwd(),
        "src/app/templates/welcome-email.ejs",
      );

      const templateData = {
        name: user.name,
        role: user.role,
      };

      const html = await ejs.renderFile(tempatePath, templateData);

      await transporter.sendMail({
        from: config.email_sender,
        to: user.email,
        subject: "Welcome To Blood Donation & Emergency Assistance Platform",
        html,
      });
    }
  }

  if (!user) {
    throw new Error("User Not Found");
  }

  if (user.status === UserStatus.BLOCKED) {
    throw new Error("User Is Blocked");
  }

  if (user.isDeleted || user.status === UserStatus.DELETED) {
    throw new Error("User Is Deleted");
  }

  const jwtPayload = {
    userId: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };

  const accessToken = jwtUtils.createToken(
    jwtPayload,
    config.jwt_access_secret,
    config.jwt_access_expires_in as SignOptions,
  );

  const refreshToken = jwtUtils.createToken(
    jwtPayload,
    config.jwt_refresh_secret,
    config.jwt_refresh_expires_in as SignOptions,
  );

  return {
    accessToken,
    refreshToken,
  };
};

const forgotPassword = async (payload: IForgotPasswordPayload) => {
  const { email } = payload;

  const isUserExist = await prisma.user.findUnique({
    where: {
      email,
    },
  });

  if (!isUserExist) {
    throw new Error("User Does Not Exist!");
  }

  if (isUserExist.status === "BLOCKED") {
    throw new Error("User is Blocked");
  }

  if (!isUserExist.emailVerified) {
    throw new Error("User Not Verified");
  }

  if (isUserExist.isDeleted || isUserExist.status === "DELETED") {
    throw new Error("User is Deleted");
  }

  if (isUserExist.googleId && isUserExist.authProvider === "GOOGLE") {
    throw new Error("User Has Account With Google");
  }

  const otp = crypto.randomInt(100000, 1000000).toString();

  const key = `forgor-password-otp:${isUserExist.email}`;

  const expirationSeconds = 5 * 60;

  await redisClient.set(key, otp, {
    expiration: {
      type: "EX",
      value: expirationSeconds,
    },
  });

  const tempatePath = path.join(
    process.cwd(),
    "src/app/templates/forgot-password.ejs",
  );

  const templateData = {
    name: isUserExist.name,
    otp,
    expirationMinutes: expirationSeconds / 60,
  };

  const html = await ejs.renderFile(tempatePath, templateData);

  await transporter.sendMail({
    from: config.email_sender,
    to: isUserExist.email,
    subject: "Forgot Password",
    //text: `Your OTP is ${otp}`,
    // html: `<h1>Your OTP is ${otp}</h1>`
    html,
  });
};

const resetPassword = async (payload: IResetPasswordPayload) => {
  const { email, otp, newPassword } = payload;

  const isUserExist = await prisma.user.findUnique({
    where: {
      email,
    },
  });

  if (!isUserExist) {
    throw new Error("User Does Not Exist!");
  }

  if (isUserExist.status === "BLOCKED") {
    throw new Error("User is Blocked");
  }

  if (!isUserExist.emailVerified) {
    throw new Error("User Not Verified");
  }

  if (isUserExist.isDeleted || isUserExist.status === "DELETED") {
    throw new Error("User is Deleted");
  }

  if (isUserExist.googleId && isUserExist.authProvider === "GOOGLE") {
    throw new Error("User Has Account With Google");
  }

  const key = `forgor-password-otp:${isUserExist.email}`;

  const redisOtp = await redisClient.get(key);

  if (!redisOtp) {
    throw new Error("Invalid OTP");
  }

  if (redisOtp !== otp) {
    throw new Error("OTP Does Not Match");
  }

  const hashedNewPassword = await bcrypt.hash(
    newPassword,
    Number(config.bcrypt_salt_rounds),
  );

  await prisma.user.update({
    where: {
      email: isUserExist.email,
    },
    data: {
      password: hashedNewPassword,
    },
  });

  await redisClient.del([key]);

  const tempatePath = path.join(
    process.cwd(),
    "src/app/templates/reset-password-success.ejs",
  );

  const templateData = {
    name: isUserExist.name,
  };

  const html = await ejs.renderFile(tempatePath, templateData);

  await transporter.sendMail({
    from: config.email_sender,
    to: isUserExist.email,
    subject: "Password Changed",
    // text : `Your OTP is ${otp}`
    // html: `<h1>Your Password Is Changed</h1>`
    html,
  });
};

export const AuthService = {
  registerUser,
  verifyUserEmail,
  loginUser,
  getMe,
  refreshToken,
  googleLogin,
  forgotPassword,
  resetPassword,
  logout,
};
