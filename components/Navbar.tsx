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
  Download,
  ExternalLink,
  LayoutDashboard,
  Printer,
  Sparkles,
  CheckCircle2,
  LogIn,
  CloudUpload,
  FolderOpen,
  Send,
  Loader2,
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
      <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-2 px-3 sm:px-6">
        {/* Left: Brand & robqtech.co.za backlink */}
        <div className="flex min-w-0 items-center gap-3">
          <RobQTechLogo />
          <a
            href="https://robqtech.co.za"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 xl:inline-flex"
          >
            <span>robqtech.co.za</span>
            <ExternalLink className="h-3 w-3 text-slate-400" />
          </a>
        </div>

        {/* Center/Right: Cloud Save, Send, Auth, Export */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {lastSavedAt && (
            <span
              className="hidden items-center gap-1 text-[11px] font-medium text-slate-500 2xl:inline-flex"
              title="Draft automatically saved"
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              <span>{isSignedIn ? "Synced" : "Saved locally"}</span>
            </span>
          )}

          {isSignedIn && (
            <>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                title="Receivables & Overdue Dashboard"
              >
                <LayoutDashboard className="h-3.5 w-3.5 text-[#0284c7]" />
                <span className="hidden md:inline">Dashboard</span>
              </Link>

              <button
                type="button"
                onClick={onOpenSavedDrawer}
                className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 md:inline-flex"
                title="View cloud-saved invoices"
              >
                <FolderOpen className="h-3.5 w-3.5 text-slate-500" />
                <span>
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
                className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 sm:inline-flex"
                title="Save this invoice to your cloud account"
              >
                {savingCloud ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0284c7]" />
                ) : (
                  <CloudUpload className="h-3.5 w-3.5 text-[#0284c7]" />
                )}
                <span className="hidden sm:inline">Save</span>
              </button>

              {/* Notification Bell */}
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
                  className="relative inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-72 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl z-50">
                    <div className="border-b border-slate-100 bg-slate-50 px-3.5 py-2.5">
                      <p className="text-xs font-bold text-slate-900">
                        Client Intake &amp; Alerts
                      </p>
                    </div>
                    <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="px-3.5 py-6 text-center text-xs text-slate-500">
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
                            className={`w-full px-3.5 py-2.5 text-left transition hover:bg-sky-50/60 ${
                              !n.read ? "bg-sky-50/40" : ""
                            }`}
                          >
                            <p className="text-xs font-semibold text-slate-900">
                              {n.title}
                            </p>
                            {n.body && (
                              <p className="mt-0.5 text-[11px] text-slate-500">
                                {n.body}
                              </p>
                            )}
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          <button
            type="button"
            onClick={onSendToClient}
            disabled={sendingClient}
            className="hidden items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-[#0369a1] transition hover:bg-sky-100 disabled:opacity-60 lg:inline-flex"
            title="Send hosted invoice & Pay Now link to client (Pro)"
          >
            {sendingClient ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            <span>Send to Client</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenProModal("UPGRADE_CTA")}
            className="hidden items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-xs font-semibold text-[#065f46] transition hover:bg-emerald-100 sm:inline-flex"
          >
            <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
            <span className="hidden sm:inline">
              {entitlements?.isTrialing
                ? `Pro Trial (${entitlements.trialDaysLeft}d)`
                : plan === "FREE"
                  ? "7-Day Free Trial"
                  : plan}
            </span>
          </button>

          <Suspense fallback={null}>
            <Show when="signed-out">
              <SignInButton mode="modal">
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                >
                  <LogIn className="h-3.5 w-3.5 text-slate-500" />
                  <span>Sign In</span>
                </button>
              </SignInButton>
              <SignUpButton mode="modal">
                <button
                  type="button"
                  className="hidden items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-2 text-xs font-semibold text-[#0369a1] transition hover:bg-sky-100 sm:inline-flex"
                >
                  <span>Sign Up</span>
                </button>
              </SignUpButton>
            </Show>
            <Show when="signed-in">
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-1.5 py-1">
                <UserButton />
              </div>
            </Show>
          </Suspense>

          <button
            type="button"
            onClick={onPrint}
            className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 xl:inline-flex"
            title="Print or Save as PDF"
          >
            <Printer className="h-3.5 w-3.5 text-slate-500" />
            <span>Print</span>
          </button>

          <button
            type="button"
            onClick={onDownloadPdf}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f172a] px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#0284c7] focus:outline-none focus:ring-2 focus:ring-[#0284c7] focus:ring-offset-2"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Download PDF</span>
            <span className="sm:hidden">PDF</span>
          </button>
        </div>
      </div>
    </header>
  );
}
