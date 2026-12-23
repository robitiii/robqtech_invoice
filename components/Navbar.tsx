"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import {
  Show,
  SignInButton,
  SignUpButton,
  UserButton,
} from "@clerk/nextjs";
import {
  Bell,
  CheckCircle2,
  CloudUpload,
  ExternalLink,
  FileDown,
  Files,
  LayoutDashboard,
  Loader2,
  LogIn,
  Printer,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { RobQTechLogo } from "./RobQTechLogo";
import {
  AppNotification,
  ProFeatureKey,
  UserEntitlements,
} from "@/types/invoice";

interface NavbarProps {
  onDownloadPdf: () => void;
  onPrint: () => void;
  onOpenProModal: (feature: ProFeatureKey) => void;
  onSaveToCloud: () => void;
  onOpenSavedDrawer: () => void;
  onSendToClient: () => void;
  savingCloud: boolean;
  sendingClient: boolean;
  entitlements: UserEntitlements | null;
  notifications: AppNotification[];
  onMarkNotificationsRead: () => void;
  onSelectNotificationClient: (clientId: string) => void;
  lastSavedAt: string | null;
}

export function Navbar({
  onDownloadPdf,
  onPrint,
  onOpenProModal,
  onSaveToCloud,
  onOpenSavedDrawer,
  onSendToClient,
  savingCloud,
  sendingClient,
  entitlements,
  notifications,
  onMarkNotificationsRead,
  onSelectNotificationClient,
  lastSavedAt,
}: NavbarProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const unreadCount = notifications.filter((n) => !n.read).length;
  const isSignedIn = Boolean(entitlements?.authenticated);
  const plan = entitlements?.plan ?? "FREE";

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-2 px-3 sm:h-16 sm:px-6">
        {/* Left: Compact mark on mobile (< sm), full lockup on tablet/desktop */}
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/"
            aria-label="RobQTech Billing Home"
            className="inline-flex shrink-0 items-center"
          >
            <RobQTechLogo compactMobile showSubtext={false} />
          </Link>
          <a
            href="https://robqtech.co.za"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden h-7 items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 text-[11px] font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 xl:inline-flex"
          >
            <span>robqtech.co.za</span>
            <ExternalLink className="h-3 w-3 text-slate-400" strokeWidth={1.75} />
          </a>
        </div>

        {/* Right: Uniform h-9 workspace controls + hairline divider + export actions */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {lastSavedAt && (
            <span
              className="hidden items-center gap-1 text-[11px] font-medium text-slate-500 2xl:inline-flex"
              title="Draft automatically saved"
            >
              <CheckCircle2
                className="h-3.5 w-3.5 text-emerald-600"
                strokeWidth={1.75}
              />
              <span>{isSignedIn ? "Synced" : "Saved locally"}</span>
            </span>
          )}

          {isSignedIn && (
            <>
              <Link
                href="/dashboard"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900 sm:w-auto sm:px-2.5"
                title="Dashboard"
                aria-label="Dashboard"
              >
                <LayoutDashboard
                  className="h-4 w-4 text-slate-600"
                  strokeWidth={1.75}
                />
                <span className="hidden md:inline">Dashboard</span>
              </Link>

              <button
                type="button"
                onClick={onOpenSavedDrawer}
                className="hidden h-9 shrink-0 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900 md:inline-flex"
                title="View cloud-saved invoices"
              >
                <Files className="h-4 w-4 text-slate-500" strokeWidth={1.75} />
                <span className="tabular-nums">
                  Saved (
                  {plan === "FREE"
                    ? `${entitlements?.savedInvoiceCount ?? 0}/${entitlements?.maxFreeInvoices ?? 5}`
                    : entitlements?.savedInvoiceCount ?? 0}
                  )
                </span>
              </button>

              <button
                type="button"
                onClick={onSaveToCloud}
                disabled={savingCloud}
                className="hidden h-9 shrink-0 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-60 sm:inline-flex"
                title="Save this invoice to your cloud account"
              >
                {savingCloud ? (
                  <Loader2
                    className="h-4 w-4 animate-spin text-[#0284c7]"
                    strokeWidth={1.75}
                  />
                ) : (
                  <CloudUpload
                    className="h-4 w-4 text-slate-600"
                    strokeWidth={1.75}
                  />
                )}
                <span>Save</span>
              </button>

              {/* Notification Bell + Viewport-safe Mobile Sheet / Desktop Popover */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    const next = !notifOpen;
                    setNotifOpen(next);
                    if (next && unreadCount > 0) {
                      onMarkNotificationsRead();
                    }
                  }}
                  aria-label="Notifications"
                  className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                >
                  <Bell className="h-4 w-4" strokeWidth={1.75} />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold tabular-nums text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <>
                    <div
                      onClick={() => setNotifOpen(false)}
                      className="fixed inset-0 z-40 bg-slate-900/15 sm:bg-transparent"
                      aria-hidden="true"
                    />
                    <div
                      role="dialog"
                      aria-label="Notifications"
                      className="fixed inset-x-3 top-[64px] z-50 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80"
                    >
                      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-2.5">
                        <p className="text-xs font-semibold text-slate-900">
                          Notifications
                        </p>
                        <button
                          type="button"
                          onClick={() => setNotifOpen(false)}
                          aria-label="Close notifications"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-slate-200/70 hover:text-slate-900"
                        >
                          <X className="h-4 w-4" strokeWidth={1.75} />
                        </button>
                      </div>
                      <div className="max-h-[65vh] divide-y divide-slate-100 overflow-y-auto sm:max-h-72">
                        {notifications.length === 0 ? (
                          <p className="px-4 py-8 text-center text-xs text-slate-500">
                            No notifications yet.
                          </p>
                        ) : (
                          notifications.map((n) => (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => {
                                if (n.clientId) {
                                  onSelectNotificationClient(n.clientId);
                                }
                                setNotifOpen(false);
                              }}
                              className={`w-full px-4 py-3 text-left transition hover:bg-slate-50 ${
                                !n.read ? "bg-sky-50/50" : ""
                              }`}
                            >
                              <p className="break-words text-xs font-semibold text-slate-900">
                                {n.title}
                              </p>
                              {n.body && (
                                <p className="mt-0.5 break-words text-[11px] leading-relaxed text-slate-600">
                                  {n.body}
                                </p>
                              )}
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </>
          )}

          <button
            type="button"
            onClick={onSendToClient}
            disabled={sendingClient}
            className="hidden h-9 shrink-0 items-center gap-1.5 rounded-md border border-sky-200 bg-sky-50 px-3 text-xs font-semibold text-[#0369a1] transition hover:bg-sky-100 disabled:opacity-60 lg:inline-flex"
            title="Send hosted invoice & Pay Now link to client (Pro)"
          >
            {sendingClient ? (
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
            ) : (
              <Send className="h-4 w-4" strokeWidth={1.75} />
            )}
            <span>Send to Client</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenProModal("UPGRADE_CTA")}
            className="hidden h-9 shrink-0 items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-semibold text-[#065f46] transition hover:bg-emerald-100 sm:inline-flex"
          >
            <Sparkles className="h-4 w-4 text-emerald-600" strokeWidth={1.75} />
            <span>
              {entitlements?.isTrialing
                ? `Pro Trial (${entitlements.trialDaysLeft}d)`
                : plan === "FREE"
                  ? entitlements?.hasUsedTrial
                    ? "Upgrade Plan"
                    : "7-Day Free Trial"
                  : plan}
            </span>
          </button>

          <Suspense fallback={null}>
            <Show when="signed-out">
              <SignInButton mode="modal">
                <button
                  type="button"
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                >
                  <LogIn className="h-4 w-4 text-slate-500" strokeWidth={1.75} />
                  <span>Sign In</span>
                </button>
              </SignInButton>
              <SignUpButton mode="modal">
                <button
                  type="button"
                  className="hidden h-9 shrink-0 items-center gap-1.5 rounded-md border border-sky-200 bg-sky-50 px-2.5 text-xs font-semibold text-[#0369a1] transition hover:bg-sky-100 sm:inline-flex"
                >
                  <span>Sign Up</span>
                </button>
              </SignUpButton>
            </Show>
            <Show when="signed-in">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center">
                <UserButton />
              </div>
            </Show>
          </Suspense>

          <span
            aria-hidden="true"
            className="mx-0.5 hidden h-5 w-px bg-slate-200 sm:block"
          />

          <button
            type="button"
            onClick={onPrint}
            className="hidden h-9 shrink-0 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 xl:inline-flex"
            title="Print or Save as PDF"
          >
            <Printer className="h-4 w-4 text-slate-500" strokeWidth={1.75} />
            <span>Print</span>
          </button>

          <button
            type="button"
            onClick={onDownloadPdf}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-[#0f172a] px-3 text-xs font-semibold text-white transition hover:bg-[#1a73e8] focus:outline-none focus:ring-2 focus:ring-[#1a73e8] focus:ring-offset-2"
          >
            <FileDown className="h-4 w-4" strokeWidth={1.75} />
            <span className="hidden sm:inline">Download PDF</span>
            <span className="sm:hidden">PDF</span>
          </button>
        </div>
      </div>
    </header>
  );
}
