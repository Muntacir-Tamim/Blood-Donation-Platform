import ejs from "ejs";
import httpStatus from "http-status";
import path from "path";
import type { Prisma } from "../../../generated/prisma/client";
import { NotificationType } from "../../../generated/prisma/enums";
import config from "../../config";
import { transporter } from "../../lib/nodemailer";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import type { IRequestUser } from "../auth/auth.interface";
import type {
  INotificationQuery,
  INotifyInput,
  INotifyPayload,
} from "./notification.interface";

const MANAGEMENT_ROLES = ["ADMIN"] as const;

// notification fan-out tuning
const FAN_OUT_BATCH_SIZE = 200;
const EMAIL_CONCURRENCY = 10;

const sendNotificationEmail = async (
  to: string,
  name: string,
  title: string,
  message: string,
) => {
  const templatePath = path.join(
    process.cwd(),
    "src/app/templates/notification.ejs",
  );
  const html = await ejs.renderFile(templatePath, {
    name,
    title,
    message,
    frontendUrl: config.frontend_url,
  });
  await transporter.sendMail({
    from: config.email_sender,
    to,
    subject: title,
    html,
  });
};

const notify = async (input: INotifyInput) => {
  try {
    if (input.dedupe && input.entityId) {
      const exists = await prisma.notification.findFirst({
        where: {
          userId: input.userId,
          type: input.type,
          entityId: input.entityId,
        },
        select: { id: true },
      });
      if (exists) return null;
    }

    const created = await prisma.notification.create({
      data: {
        userId: input.userId,
        type: input.type,
        title: input.title,
        message: input.message,
        entityType: input.entityType,
        entityId: input.entityId,
      },
      include: {
        user: { select: { email: true, name: true, status: true } },
      },
    });

    if (input.sendEmail && created.user.status === "ACTIVE") {
      try {
        await sendNotificationEmail(
          created.user.email,
          created.user.name,
          input.title,
          input.message,
        );
        await prisma.notification.update({
          where: { id: created.id },
          data: { emailSent: true },
        });
      } catch (error) {
        // email fail holeo in-app notification thakbe
        console.error("[notification] email failed:", error);
      }
    }

    return created;
  } catch (error) {
    console.error("[notification] create failed:", error);
    return null;
  }
};

const notifyUsers = async (userIds: string[], payload: INotifyPayload) => {
  const unique = [...new Set(userIds.filter(Boolean))];
  await Promise.all(unique.map((userId) => notify({ ...payload, userId })));
};

const getManagementUserIds = async () => {
  const users = await prisma.user.findMany({
    where: {
      role: { in: [...MANAGEMENT_ROLES] },
      status: "ACTIVE",
      isDeleted: false,
    },
    select: { id: true },
  });
  return users.map((u) => u.id);
};

const notifyManagement = async (payload: INotifyPayload) => {
  const ids = await getManagementUserIds();
  await notifyUsers(ids, payload);
};

const getMyNotifications = async (
  query: INotificationQuery,
  user: IRequestUser,
) => {
  const page = Math.max(Number.parseInt(query.page ?? "1", 10) || 1, 1);
  const limit = Math.min(
    Math.max(Number.parseInt(query.limit ?? "20", 10) || 20, 1),
    100,
  );
  const skip = (page - 1) * limit;

  const where: Prisma.NotificationWhereInput = { userId: user.userId };

  if (query.isRead === "true") where.isRead = true;
  if (query.isRead === "false") where.isRead = false;

  if (query.type) {
    const valid = Object.values(NotificationType) as string[];
    if (!valid.includes(query.type)) {
      throw new AppError(httpStatus.BAD_REQUEST, "Invalid notification type");
    }
    where.type = query.type as NotificationType;
  }

  const [data, total] = await Promise.all([
    prisma.notification.findMany({
      where,
      take: limit,
      skip,
      orderBy: { createdAt: "desc" },
    }),
    prisma.notification.count({ where }),
  ]);

  return {
    data,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

const getUnreadCount = async (user: IRequestUser) => {
  const count = await prisma.notification.count({
    where: { userId: user.userId, isRead: false },
  });
  return { unreadCount: count };
};

const markAsRead = async (notificationId: string, user: IRequestUser) => {
  const owned = await prisma.notification.findFirst({
    where: { id: notificationId, userId: user.userId },
    select: { id: true },
  });
  if (!owned) {
    throw new AppError(httpStatus.NOT_FOUND, "Notification Not Found");
  }

  await prisma.notification.updateMany({
    where: { id: notificationId, userId: user.userId, isRead: false },
    data: { isRead: true, readAt: new Date() },
  });

  return prisma.notification.findUniqueOrThrow({
    where: { id: notificationId },
  });
};

const markAllAsRead = async (user: IRequestUser) => {
  const updated = await prisma.notification.updateMany({
    where: { userId: user.userId, isRead: false },
    data: { isRead: true, readAt: new Date() },
  });
  return { updatedCount: updated.count };
};

const deleteNotification = async (
  notificationId: string,
  user: IRequestUser,
) => {
  const deleted = await prisma.notification.deleteMany({
    where: { id: notificationId, userId: user.userId },
  });
  if (deleted.count === 0) {
    throw new AppError(httpStatus.NOT_FOUND, "Notification Not Found");
  }
  return { deleted: true };
};

const clearReadNotifications = async (user: IRequestUser) => {
  const deleted = await prisma.notification.deleteMany({
    where: { userId: user.userId, isRead: true },
  });
  return { deletedCount: deleted.count };
};

/**
 * Fan-out helper for emergency broadcasts (hundreds of donors at once).
 * - in-app notifications are inserted in batches with a single query per batch
 * - e-mails are sent with a small concurrency limit so SMTP is not flooded
 * - one failing recipient never blocks the others
 */
const notifyBulk = async (items: INotifyInput[]) => {
  if (items.length === 0) return { created: 0, emailed: 0 };

  let created = 0;
  for (let i = 0; i < items.length; i += FAN_OUT_BATCH_SIZE) {
    const batch = items.slice(i, i + FAN_OUT_BATCH_SIZE);
    try {
      const result = await prisma.notification.createMany({
        data: batch.map(
          ({ sendEmail: _sendEmail, dedupe: _dedupe, ...data }) => data,
        ),
      });
      created += result.count;
    } catch (error) {
      console.error("[notification] bulk insert failed:", error);
    }
  }

  const emailItems = items.filter((item) => item.sendEmail);
  let emailed = 0;

  if (emailItems.length > 0) {
    const users = await prisma.user.findMany({
      where: {
        id: { in: emailItems.map((item) => item.userId) },
        status: "ACTIVE",
        isDeleted: false,
      },
      select: { id: true, email: true, name: true },
    });
    const userMap = new Map(users.map((u) => [u.id, u]));

    for (let i = 0; i < emailItems.length; i += EMAIL_CONCURRENCY) {
      const chunk = emailItems.slice(i, i + EMAIL_CONCURRENCY);
      const results = await Promise.allSettled(
        chunk.map((item) => {
          const user = userMap.get(item.userId);
          if (!user) return Promise.resolve();
          return sendNotificationEmail(
            user.email,
            user.name,
            item.title,
            item.message,
          );
        }),
      );
      emailed += results.filter((r) => r.status === "fulfilled").length;
    }
  }

  return { created, emailed };
};

const getUserIdsByRoles = async (roles: Array<"ADMIN" | "VOLUNTEER">) => {
  const users = await prisma.user.findMany({
    where: { role: { in: roles }, status: "ACTIVE", isDeleted: false },
    select: { id: true },
  });
  return users.map((u) => u.id);
};

const notifyRoles = async (
  roles: Array<"ADMIN" | "VOLUNTEER">,
  payload: INotifyPayload,
) => {
  const ids = await getUserIdsByRoles(roles);
  await notifyBulk(ids.map((userId) => ({ ...payload, userId })));
};

export const NotificationServices = {
  notify,
  notifyBulk,
  notifyRoles,
  notifyUsers,
  notifyManagement,
  getMyNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  clearReadNotifications,
};
