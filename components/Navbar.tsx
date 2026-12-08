"use client";

import React, { Suspense } from "react";
import {
  Show,
  SignInButton,
  SignUpButton,
  UserButton,
} from "@clerk/nextjs";
import {
  Download,
  ExternalLink,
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
import { ProFeatureKey, UserEntitlements } from "@/types/invoice";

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
  lastSavedAt,
}: NavbarProps) {
  const isSignedIn = Boolean(entitlements?.authenticated);
  const plan = entitlements?.plan ?? "FREE";

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-2 px-4 sm:px-6">
        {/* Left: Brand & robqtech.co.za backlink */}
        <div className="flex items-center gap-3">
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                title="Save this invoice to your cloud account"
              >
                {savingCloud ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0284c7]" />
                ) : (
                  <CloudUpload className="h-3.5 w-3.5 text-[#0284c7]" />
                )}
                <span className="hidden sm:inline">Save</span>
              </button>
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
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-xs font-semibold text-[#065f46] transition hover:bg-emerald-100"
          >
            <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
            <span className="hidden sm:inline">
              {plan === "FREE" ? "Plans" : plan}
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
