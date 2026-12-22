export const APPLICATION_STATUS_PENDING = "pending" as const;

export const APPLICATION_ACTION_STATUSES = [
  "reviewed",
  "accepted",
  "rejected",
] as const;

export const APPLICATION_STATUSES = [
  APPLICATION_STATUS_PENDING,
  ...APPLICATION_ACTION_STATUSES,
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];
export type ApplicationActionStatus = (typeof APPLICATION_ACTION_STATUSES)[number];

export const APPLICATION_STATUS_META: Record<
  ApplicationStatus,
  { label: string; badgeColor: string; lightBg: string; lightColor: string }
> = {
  pending: {
    label: "Pending",
    badgeColor: "gray",
    lightBg: "#f1f5f9",
    lightColor: "#475569",
  },
  reviewed: {
    label: "Reviewed",
    badgeColor: "blue",
    lightBg: "var(--mantine-color-blue-light, #e7f5ff)",
    lightColor: "var(--mantine-color-blue-light-color, #1971c2)",
  },
  accepted: {
    label: "Accepted",
    badgeColor: "green",
    lightBg: "var(--color-primary-light-bg, #dcfce7)",
    lightColor: "var(--color-primary-hover, #15803d)",
  },
  rejected: {
    label: "Rejected",
    badgeColor: "red",
    lightBg: "var(--mantine-color-red-light, #ffe3e3)",
    lightColor: "#ff0000",
  },
};
