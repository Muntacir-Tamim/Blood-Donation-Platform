// import bcrypt from "bcryptjs";
// import { Role } from "../../generated/prisma/enums";
// import config from "../config";
// import { prisma } from "../lib/prisma";

// export const seedTesterTechnician = async () => {
//   try {
//     const isTesterTechnicianExist = await prisma.user.findUnique({
//       where: {
//         email: config.tester_tecnician_email,
//       },
//     });

//     if (isTesterTechnicianExist) {
//       console.log("Tester Technician Already Exists!");
//       return;
//     }

//     const name = config.tester_tecnician_name;
//     const email = config.tester_tecnician_email;
//     const password = config.tester_tecnician_password;

//     if (!name || !email || !password) {
//       throw new Error(
//         "Tester Technician Name , Email, Password Missing In Env File!!!",
//       );
//     }

//     const hashedPassword = await bcrypt.hash(
//       password,
//       Number(config.bcrypt_salt_rounds),
//     );

//     const testerTechnician = await prisma.user.create({
//       data: {
//         name,
//         email,
//         password: hashedPassword,
//         role: Role.TECHNICIAN,
//         needPasswordChange: false,
//         emailVerified: true,
//       },
//     });

//     await prisma.technician.create({
//       data: {
//         userId: testerTechnician.id,
//         name: testerTechnician.name,
//         email: testerTechnician.email,
//       },
//     });

//     console.log("Tester Technician Created : ", testerTechnician);
//   } catch (error) {
//     console.log("Error Seeding Tester Technician : ", error);

//     if (config.tester_tecnician_email) {
//       await prisma.user.deleteMany({
//         where: { email: config.tester_tecnician_email },
//       });
//     }
//   }
// };

// export const seedTesterAdmin = async () => {
//   try {
//     const isTesterAdminrExist = await prisma.user.findUnique({
//       where: {
//         email: config.tester_admin_email,
//       },
//     });

//     if (isTesterAdminrExist) {
//       console.log("Tester Admin Already Exists!");
//       return;
//     }

//     const name = config.tester_admin_name;
//     const email = config.tester_admin_email;
//     const password = config.tester_admin_password;

//     if (!name || !email || !password) {
//       throw new Error(
//         "Tester Admin Name , Email, Password Missing In Env File!!!",
//       );
//     }

//     const hashedPassword = await bcrypt.hash(
//       password,
//       Number(config.bcrypt_salt_rounds),
//     );

//     const testerAdmin = await prisma.user.create({
//       data: {
//         name,
//         email,
//         password: hashedPassword,
//         role: Role.ADMIN,
//         needPasswordChange: false,
//         emailVerified: true,
//       },
//     });

//     await prisma.admin.create({
//       data: {
//         userId: testerAdmin.id,
//         department: "Operations",
//         name: testerAdmin.name,
//         email: testerAdmin.email,
//       },
//     });

//     console.log("Tester Admin Created : ", testerAdmin);
//   } catch (error) {
//     console.log("Error Seeding Tester Admin : ", error);

//     if (config.tester_admin_email) {
//       await prisma.user.deleteMany({
//         where: { email: config.tester_admin_email },
//       });
//     }
//   }
// };

import bcrypt from "bcryptjs";
import type { Prisma } from "../../generated/prisma/client";
import { type BloodGroup, Role } from "../../generated/prisma/enums";
import config from "../config";
import { prisma } from "../lib/prisma";

const hashPassword = (password: string) =>
  bcrypt.hash(password, Number(config.bcrypt_salt_rounds));

const syncExistingAdmin = async (userId: string) => {
  const {
    admin_name: name,
    admin_email: email,
    admin_password: password,
  } = config;
  if (!name || !email || !password) {
    throw new Error("TESTER_ADMIN_* must be set to sync the admin");
  }

  const other = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (other && other.id !== userId) {
    throw new Error(`Cannot sync admin: "${email}" belongs to another user.`);
  }

  const hashedPassword = await hashPassword(password);
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: {
        name,
        email,
        password: hashedPassword,
        emailVerified: true,
        needPasswordChange: false,
        status: "ACTIVE",
        isDeleted: false,
        deletedAt: null,
      },
    });
    await tx.admin.update({ where: { userId }, data: { name, email } });
  });
  console.log(`Existing admin synced from env: ${email}`);
};

export const seedAdmin = async () => {
  try {
    const existingAdmin = await prisma.user.findFirst({
      where: { role: Role.ADMIN },
      select: { id: true },
    });

    if (existingAdmin) {
      if (config.sync_admin_from_env) {
        await syncExistingAdmin(existingAdmin.id);
        return;
      }
      console.log("Admin already exists. Skipping admin seed.");
      return;
    }

    const name = config.admin_name;
    const email = config.admin_email;
    const password = config.admin_password;

    if (!name || !email || !password) {
      throw new Error(
        "ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD must be set in the env file",
      );
    }

    const emailOwner = await prisma.user.findUnique({
      where: { email },
      select: { role: true },
    });

    if (emailOwner) {
      throw new Error(
        `Cannot seed admin: "${email}" already belongs to a ${emailOwner.role} account. Use a different ADMIN_EMAIL.`,
      );
    }

    const hashedPassword = await hashPassword(password);

    const admin = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name,
          email,
          password: hashedPassword,
          role: Role.ADMIN,
          needPasswordChange: false,
          emailVerified: true,
        },
      });

      await tx.admin.create({
        data: {
          userId: user.id,
          name: user.name,
          email: user.email,
          department: "Operations",
        },
      });

      return user;
    });

    // never log the whole user object (it contains the password hash)
    console.log(`Admin created: ${admin.email}`);
  } catch (error) {
    console.error("Error seeding admin:", error);
  }
};

type RoleProfileData = Pick<
  Prisma.UserCreateInput,
  "donor" | "patient" | "hospital" | "volunteer"
>;

type DemoUser = {
  name: string;
  email: string;
  password: string;
};

const createDemoUser = async (
  role: Role,
  creds: DemoUser,
  buildProfile: (user: { id: string; name: string; email: string }) => RoleProfileData,
) => {
  const { name, email, password } = creds;
  if (!name || !email || !password) return null;

  const exists = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (exists) return null;

  const hashedPassword = await hashPassword(password);
  return prisma.user.create({
    data: {
      name,
      email,
      password: hashedPassword,
      role,
      needPasswordChange: false,
      emailVerified: true,
      ...buildProfile({ id: "", name, email }),
    },
  });
};

/** Dev/demo accounts + a few donors around Chattogram so matching can be tried immediately. */
export const seedDemoData = async () => {
  if (config.node_env === "production") return;

  try {
    const donor = await createDemoUser(
      Role.DONOR,
      {
        name: config.donor_name,
        email: config.donor_email,
        password: config.donor_password,
      },
      ({ name, email }) =>
        ({
          donor: {
            create: {
              name,
              email,
              contactNumber: "+8801700000001",
              gender: "MALE",
              bloodGroup: "O_POSITIVE",
              dateOfBirth: new Date("1998-05-12"),
              weightKg: 68,
              city: "Chattogram",
              area: "Agrabad",
              address: "Agrabad, Chattogram",
              latitude: 22.3256,
              longitude: 91.8123,
            },
          },
        }) as RoleProfileData,
    );
    if (donor) console.log(`Demo Donor created: ${donor.email}`);

    const patient = await createDemoUser(
      Role.PATIENT,
      {
        name: config.patient_name,
        email: config.patient_email,
        password: config.patient_password,
      },
      ({ name, email }) =>
        ({
          patient: {
            create: {
              name,
              email,
              contactNumber: "+8801700000002",
              bloodGroup: "A_POSITIVE",
              city: "Chattogram",
            },
          },
        }) as RoleProfileData,
    );
    if (patient) console.log(`Demo Patient created: ${patient.email}`);

    const hospital = await createDemoUser(
      Role.HOSPITAL,
      {
        name: config.hospital_name,
        email: config.hospital_email,
        password: config.hospital_password,
      },
      ({ name, email }) =>
        ({
          hospital: {
            create: {
              name,
              email,
              contactNumber: "+8801700000003",
              registrationNumber: "DGHS-CTG-0001",
              address: "Panchlaish, Chattogram",
              city: "Chattogram",
              latitude: 22.3569,
              longitude: 91.8317,
              verificationStatus: "APPROVED",
              reviewedAt: new Date(),
            },
          },
        }) as RoleProfileData,
    );
    if (hospital) console.log(`Demo Hospital created: ${hospital.email}`);

    const volunteer = await createDemoUser(
      Role.VOLUNTEER,
      {
        name: config.volunteer_name,
        email: config.volunteer_email,
        password: config.volunteer_password,
      },
      ({ name, email }) =>
        ({
          volunteer: {
            create: {
              name,
              email,
              contactNumber: "+8801700000004",
              city: "Chattogram",
            },
          },
        }) as RoleProfileData,
    );
    if (volunteer) console.log(`Demo Volunteer created: ${volunteer.email}`);

    // extra sample donors so a fresh database can show matching results
    if (config.donor_password) {
      const groups: BloodGroup[] = [
        "A_POSITIVE",
        "A_NEGATIVE",
        "B_POSITIVE",
        "O_NEGATIVE",
        "AB_POSITIVE",
        "O_POSITIVE",
        "B_NEGATIVE",
        "A_POSITIVE",
      ];
      const spots = [
        ["Halishahar", 22.3317, 91.7747],
        ["GEC Circle", 22.3592, 91.8219],
        ["Chawkbazar", 22.3475, 91.8363],
        ["Khulshi", 22.3559, 91.8021],
        ["Patenga", 22.2352, 91.8004],
        ["Nasirabad", 22.3638, 91.8284],
        ["Kotwali", 22.3384, 91.8393],
        ["Bayezid", 22.3922, 91.8232],
      ] as const;

      for (let i = 0; i < groups.length; i++) {
        await createDemoUser(
          Role.DONOR,
          {
            name: `Sample Donor ${i + 1}`,
            email: `sample.donor${i + 1}@example.com`,
            password: config.donor_password,
          },
          ({ name, email }) =>
            ({
              donor: {
                create: {
                  name,
                  email,
                  contactNumber: `+88017000010${String(i).padStart(2, "0")}`,
                  gender: i % 2 ? "FEMALE" : "MALE",
                  bloodGroup: groups[i],
                  dateOfBirth: new Date(`199${i % 10}-03-15`),
                  weightKg: 55 + i * 3,
                  city: "Chattogram",
                  area: spots[i][0],
                  latitude: spots[i][1],
                  longitude: spots[i][2],
                },
              },
            }) as RoleProfileData,
        );
      }
    }
  } catch (error) {
    console.error("Error seeding demo data:", error);
  }
};
