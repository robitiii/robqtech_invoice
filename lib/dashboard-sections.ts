export type NavSection =
  | "dashboard"
  | "invoices"
  | "quotes"
  | "clients"
  | "reports"
  | "automation"
  | "payments"
  | "developer"
  | "account"
  | "admin";

export const VALID_DASHBOARD_SECTIONS: readonly NavSection[] = [
  "dashboard",
  "invoices",
  "quotes",
  "clients",
  "reports",
  "automation",
  "payments",
  "developer",
  "account",
  "admin",
];
