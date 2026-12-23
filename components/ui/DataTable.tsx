"use client";

import React from "react";
import { Loader2 } from "lucide-react";

type StatusTone = {
  bg: string;
  text: string;
  dot: string;
  label?: string;
};

const STATUS_MAP: Record<string, StatusTone> = {
  DRAFT: {
    bg: "bg-slate-500/10",
    text: "text-[var(--text-secondary)]",
    dot: "bg-slate-400",
    label: "Draft",
  },
  SENT: {
    bg: "bg-sky-500/12",
    text: "text-sky-700 dark:text-sky-300",
    dot: "bg-sky-500",
    label: "Sent",
  },
  APPROVED: {
    bg: "bg-emerald-500/12",
    text: "text-emerald-700 dark:text-emerald-300",
    dot: "bg-emerald-500",
    label: "Approved",
  },
  DEPOSIT_DUE: {
    bg: "bg-amber-500/12",
    text: "text-amber-700 dark:text-amber-300",
    dot: "bg-amber-500",
    label: "Deposit Due",
  },
  PENDING_VERIFICATION: {
    bg: "bg-amber-500/12",
    text: "text-amber-700 dark:text-amber-300",
    dot: "bg-amber-500",
    label: "Pending",
  },
  PARTIALLY_PAID: {
    bg: "bg-blue-500/12",
    text: "text-blue-700 dark:text-blue-300",
    dot: "bg-blue-500",
    label: "Part Paid",
  },
  PAID: {
    bg: "bg-emerald-500/12",
    text: "text-emerald-700 dark:text-emerald-300",
    dot: "bg-emerald-500",
    label: "Paid",
  },
  OVERDUE: {
    bg: "bg-rose-500/12",
    text: "text-rose-700 dark:text-rose-300",
    dot: "bg-rose-500",
    label: "Overdue",
  },
  CREDITED: {
    bg: "bg-slate-500/12",
    text: "text-[var(--text-secondary)]",
    dot: "bg-slate-500",
    label: "Credited",
  },
  OWNER: {
    bg: "bg-slate-900 dark:bg-slate-100",
    text: "text-white dark:text-slate-900",
    dot: "bg-sky-400",
    label: "Owner",
  },
  PRO: {
    bg: "bg-emerald-500/12",
    text: "text-emerald-700 dark:text-emerald-300",
    dot: "bg-emerald-500",
    label: "Pro",
  },
  STANDARD: {
    bg: "bg-sky-500/12",
    text: "text-sky-700 dark:text-sky-300",
    dot: "bg-sky-500",
    label: "Standard",
  },
  "PRO TRIAL": {
    bg: "bg-blue-500/12",
    text: "text-blue-700 dark:text-blue-300",
    dot: "bg-blue-500",
    label: "Pro Trial",
  },
  EXPIRED: {
    bg: "bg-amber-500/12",
    text: "text-amber-700 dark:text-amber-300",
    dot: "bg-amber-500",
    label: "Expired",
  },
  CANCELED: {
    bg: "bg-rose-500/12",
    text: "text-rose-700 dark:text-rose-300",
    dot: "bg-rose-500",
    label: "Canceled",
  },
  FREE: {
    bg: "bg-slate-500/10",
    text: "text-[var(--text-muted)]",
    dot: "bg-slate-400",
    label: "Free",
  },
};

export function StatusPill({
  status,
  label,
}: {
  status: string;
  label?: string;
}) {
  const key = status.toUpperCase().trim();
  const tone = STATUS_MAP[key] ?? {
    bg: "bg-slate-500/10",
    text: "text-[var(--text-secondary)]",
    dot: "bg-slate-400",
    label: status,
  };
  return (
    <span
      className={`status-pill status-pill-${key.toLowerCase().replace(/[^a-z0-9]+/g, "-")} inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-medium whitespace-nowrap ${tone.bg} ${tone.text}`}
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${tone.dot}`} />
      <span>{label ?? tone.label ?? status}</span>
    </span>
  );
}

export interface DataTableColumn<T> {
  key: string;
  header: string;
  widthClass?: string;
  align?: "left" | "right" | "center";
  render: (row: T) => React.ReactNode;
}

export interface DataTableProps<T> {
  data: T[];
  columns: DataTableColumn<T>[];
  keyExtractor: (row: T) => string;
  emptyMessage: string;
  loading?: boolean;
  toolbar?: React.ReactNode;
  mobileCard: (row: T) => React.ReactNode;
  onRowClick?: (row: T) => void;
}

export function DataTable<T>({
  data,
  columns,
  keyExtractor,
  emptyMessage,
  loading = false,
  toolbar,
  mobileCard,
  onRowClick,
}: DataTableProps<T>) {
  return (
    <div className="overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)]">
      {toolbar && (
        <div className="border-b border-[var(--border-hairline)] px-4 py-3">
          {toolbar}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12 text-xs text-[var(--text-muted)]">
          <Loader2
            className="mr-2 h-4 w-4 animate-spin"
            strokeWidth={1.75}
          />
          <span>Loading records...</span>
        </div>
      ) : data.length === 0 ? (
        <div className="px-4 py-12 text-center text-xs text-[var(--text-muted)]">
          {emptyMessage}
        </div>
      ) : (
        <>
          {/* Desktop fixed-layout hairline table */}
          <div className="hidden md:block">
            <table className="w-full table-fixed border-collapse text-left text-xs">
              <thead className="sticky top-0 z-10 border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]">
                <tr>
                  {columns.map((col) => (
                    <th
                      key={col.key}
                      className={`px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] ${
                        col.widthClass ?? ""
                      } ${
                        col.align === "right"
                          ? "text-right"
                          : col.align === "center"
                            ? "text-center"
                            : "text-left"
                      }`}
                    >
                      {col.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {data.map((row) => {
                  const key = keyExtractor(row);
                  return (
                    <tr
                      key={key}
                      onClick={onRowClick ? () => onRowClick(row) : undefined}
                      className={`h-[54px] hover:bg-[var(--surface-hover)] ${
                        onRowClick ? "cursor-pointer" : ""
                      }`}
                    >
                      {columns.map((col) => (
                        <td
                          key={col.key}
                          className={`px-4 py-3 align-middle ${
                            col.align === "right"
                              ? "text-right tabular-nums"
                              : col.align === "center"
                                ? "text-center"
                                : "text-left"
                          }`}
                        >
                          {col.render(row)}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile stacked document cards (zero horizontal overflow) */}
          <div className="divide-y divide-[var(--border-subtle)] md:hidden">
            {data.map((row) => {
              const key = keyExtractor(row);
              return (
                <div
                  key={key}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`p-4 ${onRowClick ? "cursor-pointer active:bg-[var(--surface-hover)]" : ""}`}
                >
                  {mobileCard(row)}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
