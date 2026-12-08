type Params = Record<string, unknown>;

function createKeys<S extends string>(scope: S) {
  return {
    all: [scope] as const,
    lists: () => [scope, "list"] as const,
    list: (params?: Params) => [scope, "list", params ?? {}] as const,
    details: () => [scope, "detail"] as const,
    detail: (id: string) => [scope, "detail", id] as const,
  };
}

export const authKeys = {
  me: ["auth", "me"] as const,
};

export const userKeys = {
  ...createKeys("users"),
  me: ["users", "me"] as const,
};

export const adminUserKeys = createKeys("admin-users");

export const bloodRequestKeys = {
  ...createKeys("blood-requests"),
  mine: (params?: Params) => ["blood-requests", "mine", params ?? {}] as const,
};

export const matchKeys = {
  all: ["matches"] as const,
  mine: (params?: Params) => ["matches", "mine", params ?? {}] as const,
};

export const donationKeys = {
  all: ["donations"] as const,
  mine: (params?: Params) => ["donations", "mine", params ?? {}] as const,
  list: (params?: Params) => ["donations", "list", params ?? {}] as const,
};

export const donorKeys = {
  ...createKeys("donors"),
  eligibility: ["donors", "me", "eligibility"] as const,
  nearby: (params?: Params) => ["donors", "nearby", params ?? {}] as const,
};

export const hospitalKeys = {
  ...createKeys("hospitals"),
  approved: ["hospitals", "approved"] as const,
};

export const notificationKeys = {
  ...createKeys("notifications"),
  unreadCount: ["notifications", "unread-count"] as const,
};

export const analyticsKeys = {
  all: ["analytics"] as const,
  admin: (params?: Params) => ["analytics", "admin", params ?? {}] as const,
  donor: ["analytics", "donor"] as const,
  requester: ["analytics", "requester"] as const,
  volunteer: ["analytics", "volunteer"] as const,
};

export const auditLogKeys = createKeys("audit-logs");
