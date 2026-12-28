"use client";

import React, { useCallback, useDeferredValue, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  PenLine,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { GuidedWizard } from "@/components/GuidedWizard";
import { InvoicePreview } from "@/components/InvoicePreview";

const InvoiceEditor = dynamic(
  () => import("@/components/InvoiceEditor").then((m) => m.InvoiceEditor),
  {
    loading: () => (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-xs text-slate-500">
        Loading Full Editor...
      </div>
    ),
  }
);
const Phase4EditorPanel = dynamic(
  () => import("@/components/Phase4EditorPanel").then((m) => m.Phase4EditorPanel),
  { ssr: false }
);
const ProModal = dynamic(
  () => import("@/components/ProModal").then((m) => m.ProModal),
  { ssr: false }
);
import {
  createBlankInvoice,
  createDefaultInvoice,
  formatCurrency,
  getDocumentHeading,
  todayISO,
} from "@/lib/invoice-utils";
import {
  dismissBanner,
  isBannerDismissed,
  localStorageAdapter,
} from "@/lib/storage";
import {
  buildPdfFilename,
  generateA4PdfFile,
  triggerPdfDownload,
} from "@/lib/pdf-export";
import {
  buildWhatsAppPlainText,
  buildWhatsAppShareUrl,
} from "@/lib/smart-parse";
import {
  AppNotification,
  BusinessProfile,
  Invoice,
  ProFeatureKey,
  SavedClient,
  SavedInvoiceSummary,
  UserEntitlements,
} from "@/types/invoice";

export default function WorkspacePage() {
  const { isSignedIn, isLoaded: userLoaded, user } = useUser();
  const draftScope = isSignedIn ? user?.id ?? null : null;

  const [invoice, setInvoice] = useState<Invoice>(() =>
    createBlankInvoice("2026-01-15")
  );
  const [hydrated, setHydrated] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<"edit" | "preview">("edit");
  const [editorMode, setEditorMode] = useState<"guided" | "full">("guided");
  const [previewZoomMode, setPreviewZoomMode] = useState<"fit" | "100">("fit");
  const [proModalFeature, setProModalFeature] =
    useState<ProFeatureKey | null>(null);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const [entitlements, setEntitlements] = useState<UserEntitlements | null>(
    null
  );
  const [savedClients, setSavedClients] = useState<SavedClient[]>([]);
  const [savedInvoices, setSavedInvoices] = useState<SavedInvoiceSummary[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [savingCloud, setSavingCloud] = useState(false);
  const [sendingClient, setSendingClient] = useState(false);
  const [sharingWhatsApp, setSharingWhatsApp] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    shareUrl?: string;
  } | null>(null);
  const [showExpiredModal, setShowExpiredModal] = useState(false);
  const [expiredBannerDismissed, setExpiredBannerDismissed] = useState(false);

  const deferredInvoice = useDeferredValue(invoice);
  const draftSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const profileSyncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSyncedSenderRef = useRef<string>("");
  const loadedScopeRef = useRef<string | undefined>(undefined);

  // Load persisted local draft scoped per signed-in account (or guest)
  useEffect(() => {
    if (!userLoaded) return;
    const scopeKey = draftScope ?? "guest";
    let active = true;
    async function init() {
      const saved = await localStorageAdapter.loadDraft(draftScope);
      if (!active) return;
      loadedScopeRef.current = scopeKey;
      setInvoice(saved);
      setBannerDismissed(isBannerDismissed());
      setHydrated(true);
    }
    init();
    return () => {
      active = false;
    };
  }, [userLoaded, draftScope]);

  const refreshEntitlements = useCallback(async () => {
    try {
      const res = await fetch("/api/entitlements");
      if (!res.ok) return null;
      const data = (await res.json()) as UserEntitlements;
      setEntitlements(data);
      return data;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    if (entitlements?.subscriptionStatus === "expired") {
      try {
        const seen = window.sessionStorage.getItem(
          "robqtech_trial_expired_modal_seen"
        );
        if (seen !== "1") {
          setShowExpiredModal(true);
          window.sessionStorage.setItem(
            "robqtech_trial_expired_modal_seen",
            "1"
          );
        }
        const dismissed = window.localStorage.getItem(
          "robqtech_trial_expired_banner_dismissed"
        );
        if (dismissed === "1") {
          setExpiredBannerDismissed(true);
        }
      } catch {
        setShowExpiredModal(true);
      }
    }
  }, [entitlements?.subscriptionStatus]);

  // Load cloud profile, entitlements, and client directory when signed in
  useEffect(() => {
    if (!userLoaded || !hydrated) return;
    if (!isSignedIn) {
      setEntitlements(null);
      setSavedClients([]);
      return;
    }

    let active = true;
    async function syncOnSignIn() {
      const ent = await refreshEntitlements();
      if (!active) return;

      if (ent) {
        setInvoice((prev) => ({
          ...prev,
          removeBranding: Boolean(ent.canRemoveBranding),
        }));
      }

      // Sync Business Profile for all signed-in users (Free, Standard, Pro)
      try {
        const profRes = await fetch("/api/profile");
        if (profRes.ok) {
          const data = (await profRes.json()) as {
            profile: BusinessProfile | null;
          };
          if (active && data.profile && data.profile.name) {
            lastSyncedSenderRef.current = JSON.stringify(data.profile);
            setInvoice((prev) => ({
              ...prev,
              sender: { ...prev.sender, ...data.profile },
            }));
          }
        }
      } catch {
        // Non-fatal
      }

      if (ent?.canUseClientDirectory) {
        try {
          const cliRes = await fetch("/api/clients");
          if (cliRes.ok) {
            const data = (await cliRes.json()) as { clients: SavedClient[] };
            if (active) setSavedClients(data.clients ?? []);
          }
        } catch {
          // Non-fatal
        }
      }

      try {
        const tplRes = await fetch("/api/templates?docType=INVOICE");
        if (tplRes.ok) {
          const tplData = (await tplRes.json()) as {
            resolvedDefault?: { presetKey?: Invoice["templateKey"]; accentColor?: string } | null;
          };
          if (active && tplData.resolvedDefault) {
            setInvoice((prev) =>
              prev.id === "draft-default"
                ? {
                    ...prev,
                    templateKey: tplData.resolvedDefault!.presetKey ?? prev.templateKey,
                    accentColor: tplData.resolvedDefault!.accentColor ?? prev.accentColor,
                  }
                : prev
            );
          }
        }
      } catch {
        // Non-fatal
      }

      try {
        const notifRes = await fetch("/api/notifications");
        if (notifRes.ok) {
          const data = (await notifRes.json()) as {
            notifications: AppNotification[];
          };
          if (active) setNotifications(data.notifications ?? []);
        }
      } catch {
        // Non-fatal
      }
    }

    syncOnSignIn();
    return () => {
      active = false;
    };
  }, [isSignedIn, userLoaded, hydrated, refreshEntitlements]);

  // Refresh entitlements & show confirmation when returning from PayFast checkout
  useEffect(() => {
    if (!hydrated || !userLoaded) return;
    const params = new URLSearchParams(window.location.search);
    const checkoutStatus = params.get("checkout");
    if (!checkoutStatus) return;

    const checkoutRef = params.get("ref");
    const checkoutPlan = params.get("plan");

    // Clean query params so reloads don't re-trigger the banner
    params.delete("checkout");
    params.delete("ref");
    params.delete("plan");
    const cleanUrl =
      window.location.pathname +
      (params.toString() ? `?${params.toString()}` : "");
    window.history.replaceState({}, "", cleanUrl);

    if (checkoutStatus === "cancelled") {
      showToast("PayFast checkout was cancelled. Your current plan is unchanged.");
      return;
    }

    if (checkoutStatus === "success") {
      let cancelled = false;
      let timer1: ReturnType<typeof setTimeout> | null = null;
      let timer2: ReturnType<typeof setTimeout> | null = null;

      const isPaidActive = (ent: UserEntitlements | null) =>
        Boolean(ent && ent.plan !== "FREE" && !ent.isTrialing);

      const activeMsg = (ent: UserEntitlements) =>
        `Payment received! Your ${
          ent.plan === "PRO" ? "Pro" : "Standard"
        } plan is now active.`;

      (async () => {
        showToast("Payment received! Confirming your subscription...");
        const first = await refreshEntitlements();
        if (cancelled) return;
        if (first && isPaidActive(first)) {
          showToast(activeMsg(first));
          return;
        }
        // Retry at 2s in case the PayFast ITN webhook is still completing
        timer1 = setTimeout(async () => {
          if (cancelled) return;
          const retry = await refreshEntitlements();
          if (cancelled) return;
          if (retry && isPaidActive(retry)) {
            showToast(activeMsg(retry));
            return;
          }
          // Final check at 5s total; if still not active, queue Admin fallback confirmation
          timer2 = setTimeout(async () => {
            if (cancelled) return;
            const finalCheck = await refreshEntitlements();
            if (cancelled) return;
            if (finalCheck && isPaidActive(finalCheck)) {
              showToast(activeMsg(finalCheck));
              return;
            }
            if (checkoutRef) {
              try {
                await fetch("/api/checkout/confirm-request", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ ref: checkoutRef, plan: checkoutPlan }),
                });
              } catch {
                // Non-fatal
              }
            }
            showToast(
              "Payment submitted! Your confirmation is queued — if your plan doesn't activate within a minute, Admin will confirm it from your PayFast receipt."
            );
          }, 3000);
        }, 2000);
      })();

      return () => {
        cancelled = true;
        if (timer1) clearTimeout(timer1);
        if (timer2) clearTimeout(timer2);
      };
    }
  }, [hydrated, userLoaded, refreshEntitlements]);

  // Debounced auto-save of local draft so typing stays 60fps
  useEffect(() => {
    const scopeKey = draftScope ?? "guest";
    if (!hydrated || !userLoaded || loadedScopeRef.current !== scopeKey) return;
    if (draftSaveTimer.current) {
      clearTimeout(draftSaveTimer.current);
    }
    draftSaveTimer.current = setTimeout(() => {
      localStorageAdapter.saveDraft(invoice, draftScope).then(() => {
        setLastSavedAt(new Date().toISOString());
      });
    }, 400);

    return () => {
      if (draftSaveTimer.current) {
        clearTimeout(draftSaveTimer.current);
      }
    };
  }, [invoice, hydrated, userLoaded, draftScope]);

  // Debounced auto-sync of Business Profile to Postgres for signed-in users
  useEffect(() => {
    if (!hydrated || !isSignedIn) return;
    const serialized = JSON.stringify(invoice.sender);
    if (serialized === lastSyncedSenderRef.current) return;

    if (profileSyncTimer.current) {
      clearTimeout(profileSyncTimer.current);
    }
    profileSyncTimer.current = setTimeout(async () => {
      try {
        const res = await fetch("/api/profile", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ profile: invoice.sender }),
        });
        if (res.ok) {
          lastSyncedSenderRef.current = serialized;
        }
      } catch {
        // Ignore transient offline errors
      }
    }, 1200);

    return () => {
      if (profileSyncTimer.current) clearTimeout(profileSyncTimer.current);
    };
  }, [invoice.sender, hydrated, isSignedIn]);

  function showToast(message: string, shareUrl?: string) {
    setToast({ message, shareUrl });
  }

  function handlePrintOrDownload() {
    const prevTitle = document.title;
    const heading = getDocumentHeading(
      invoice.documentType,
      invoice.vatRegistered
    );
    const clientPart = invoice.client.name ? ` - ${invoice.client.name}` : "";
    document.title = `${heading} ${invoice.documentNumber || "INV-001"}${clientPart}`;
    window.print();
    setTimeout(() => {
      document.title = prevTitle;
    }, 500);
  }

  async function handleDownloadPdf() {
    try {
      const filename = buildPdfFilename(invoice);
      const pdfFile = await generateA4PdfFile(filename);
      triggerPdfDownload(pdfFile);
      showToast(`Downloaded ${filename}`);
    } catch {
      handlePrintOrDownload();
    }
  }

  async function handleShareWhatsApp() {
    setSharingWhatsApp(true);
    const isPro = entitlements?.plan === "PRO";
    let hostedUrl: string | null = null;
    try {
      if (isPro) {
        let docId = invoice.id;
        if (!docId || docId === "draft-default") {
          const saveRes = await fetch("/api/invoices", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ invoice }),
          });
          if (saveRes.ok) {
            const saved = (await saveRes.json()) as { id?: string };
            if (saved.id) {
              docId = saved.id;
              setInvoice((prev) => ({ ...prev, id: saved.id! }));
            }
          }
        }
        if (docId && docId !== "draft-default") {
          hostedUrl = `${window.location.origin}/i/${docId}`;
        }
      }

      const filename = buildPdfFilename(invoice);
      const pdfFile = await generateA4PdfFile(filename);
      const text = buildWhatsAppPlainText(invoice, hostedUrl);

      if (
        typeof navigator !== "undefined" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [pdfFile] })
      ) {
        await navigator.share({
          files: [pdfFile],
          title: filename.replace(/\.pdf$/i, ""),
          text,
        });
        return;
      }

      // Desktop fallback: download A4 PDF + open WhatsApp with message
      triggerPdfDownload(pdfFile);
      const waUrl = buildWhatsAppShareUrl(invoice, hostedUrl);
      window.open(waUrl, "_blank", "noopener,noreferrer");
      showToast(
        `Downloaded ${filename} — attach it in the WhatsApp chat that just opened.`
      );
    } catch {
      window.open(
        buildWhatsAppShareUrl(invoice, hostedUrl),
        "_blank",
        "noopener,noreferrer"
      );
    } finally {
      setSharingWhatsApp(false);
    }
  }

  async function handleSaveToCloud() {
    if (!isSignedIn) {
      setProModalFeature("CLOUD_SYNC");
      return;
    }
    setSavingCloud(true);
    try {
      const postSave = async (payloadInvoice: Invoice) => {
        const res = await fetch("/api/invoices", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ invoice: payloadInvoice }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          code?: string;
          error?: string;
          invoice?: Invoice;
        };
        return { res, data };
      };

      let { res, data } = await postSave(invoice);
      if (res.status === 403 && data.code === "INVOICE_OWNERSHIP_CONFLICT") {
        const cloned: Invoice = {
          ...invoice,
          id: "draft-default",
          issuedAt: null,
          snapshotHash: null,
        };
        ({ res, data } = await postSave(cloned));
      }
      if (res.status === 403 && data.code === "INVOICE_LIMIT_REACHED") {
        setProModalFeature("INVOICE_LIMIT");
        return;
      }
      if (!res.ok || !data.invoice) {
        showToast(data.error ?? "Failed to save invoice to cloud.");
        return;
      }
      setInvoice(data.invoice);
      await refreshEntitlements();
      showToast(
        `Saved ${data.invoice.documentNumber} to your cloud account.`,
        `/i/${data.invoice.id}`
      );
    } catch {
      showToast("Unable to save invoice right now.");
    } finally {
      setSavingCloud(false);
    }
  }

  async function handleOpenSavedDrawer() {
    setDrawerOpen(true);
    try {
      const res = await fetch("/api/invoices");
      if (res.ok) {
        const data = (await res.json()) as {
          invoices: SavedInvoiceSummary[];
        };
        setSavedInvoices(data.invoices ?? []);
      }
    } catch {
      // Non-fatal
    }
  }

  async function handleLoadSavedInvoice(id: string) {
    try {
      const res = await fetch(`/api/invoices/${id}`);
      if (!res.ok) return;
      const data = (await res.json()) as { invoice: Invoice };
      if (data.invoice) {
        setInvoice(data.invoice);
        setDrawerOpen(false);
        showToast(`Loaded ${data.invoice.documentNumber}`);
      }
    } catch {
      showToast("Failed to load invoice.");
    }
  }

  async function handleDeleteSavedInvoice(id: string) {
    try {
      const res = await fetch(`/api/invoices/${id}`, { method: "DELETE" });
      if (res.ok) {
        setSavedInvoices((prev) => prev.filter((item) => item.id !== id));
        await refreshEntitlements();
      }
    } catch {
      // Non-fatal
    }
  }

  async function handleSaveCurrentClient() {
    if (!invoice.client.name.trim()) {
      showToast("Enter a Client Name before saving to your directory.");
      return;
    }
    try {
      const res = await fetch("/api/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ client: invoice.client }),
      });
      if (res.status === 403) {
        setProModalFeature("CLIENT_DIRECTORY");
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as { client: SavedClient };
        setSavedClients((prev) => {
          const exists = prev.some((c) => c.id === data.client.id);
          return exists
            ? prev.map((c) => (c.id === data.client.id ? data.client : c))
            : [...prev, data.client];
        });
        showToast(`Saved "${data.client.name}" to Client Directory.`);
      }
    } catch {
      showToast("Failed to save client.");
    }
  }

  async function handleSendToClient() {
    if (!isSignedIn) {
      setProModalFeature("SEND_TO_CLIENT");
      return;
    }
    const effectiveEnt = entitlements ?? (await refreshEntitlements());
    if (!effectiveEnt?.canSendToClient && !effectiveEnt?.isAdmin) {
      setProModalFeature("SEND_TO_CLIENT");
      return;
    }
    setSendingClient(true);
    try {
      const postSend = async (payloadInvoice: Invoice) => {
        const res = await fetch("/api/invoices/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ invoice: payloadInvoice }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          code?: string;
          error?: string;
          invoice?: Invoice;
          shareUrl?: string;
          emailSent?: boolean;
          emailError?: string | null;
        };
        return { res, data };
      };

      let { res, data } = await postSend(invoice);
      if (res.status === 403 && data.code === "INVOICE_OWNERSHIP_CONFLICT") {
        const cloned: Invoice = {
          ...invoice,
          id: "draft-default",
          issuedAt: null,
          snapshotHash: null,
        };
        ({ res, data } = await postSend(cloned));
      }
      if (res.status === 403 && data.code === "PRO_REQUIRED") {
        setProModalFeature("SEND_TO_CLIENT");
        return;
      }
      if (!res.ok || !data.invoice) {
        showToast(data.error ?? "Failed to send invoice.");
        return;
      }
      setInvoice(data.invoice);
      await refreshEntitlements();
      showToast(
        data.emailError
          ? data.emailError
          : data.emailSent
            ? `Sent to ${data.invoice.client.email} & hosted link ready!`
            : "Hosted invoice link created & marked SENT!",
        data.shareUrl
      );
    } catch {
      showToast("Unable to send invoice right now.");
    } finally {
      setSendingClient(false);
    }
  }

  function handleClearSample() {
    setInvoice(createBlankInvoice());
  }

  function handleRestoreSample() {
    setInvoice(createDefaultInvoice(todayISO()));
  }

  function handleDismissBanner() {
    dismissBanner();
    setBannerDismissed(true);
  }

  async function handleMarkNotificationsRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await fetch("/api/notifications", { method: "PATCH" });
    } catch {
      // Non-fatal
    }
  }

  function handleSelectNotificationClient(clientId: string) {
    const picked = savedClients.find((c) => c.id === clientId);
    if (!picked) {
      showToast("Client saved in your directory.");
      return;
    }
    setInvoice((prev) => ({
      ...prev,
      client: {
        name: picked.name,
        email: picked.email,
        phone: picked.phone,
        address: picked.address,
        vatNumber: picked.vatNumber,
      },
    }));
    showToast(`Loaded ${picked.name} into this invoice.`);
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-slate-50">
      <Navbar
        onDownloadPdf={handleDownloadPdf}
        onPrint={handlePrintOrDownload}
        onOpenProModal={(feature) => setProModalFeature(feature)}
        onSaveToCloud={handleSaveToCloud}
        onOpenSavedDrawer={handleOpenSavedDrawer}
        onSendToClient={handleSendToClient}
        savingCloud={savingCloud}
        sendingClient={sendingClient}
        entitlements={entitlements}
        notifications={notifications}
        onMarkNotificationsRead={handleMarkNotificationsRead}
        onSelectNotificationClient={handleSelectNotificationClient}
        lastSavedAt={lastSavedAt}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="no-print fixed bottom-5 right-5 z-50 flex max-w-sm items-start gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xl">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <div className="flex-1 text-xs text-slate-800">
            <p className="font-semibold">{toast.message}</p>
            {toast.shareUrl && (
              <a
                href={toast.shareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex items-center gap-1 font-semibold text-[#0284c7] hover:underline"
              >
                <span>Open Hosted Invoice</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {entitlements?.subscriptionStatus === "expired" &&
        !expiredBannerDismissed && (
          <div className="no-print border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-950">
            <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-amber-700" />
                <span>
                  <strong>Your 7-day Pro trial ended.</strong> Saved docs are
                  safe; automated emails, intake links &amp; Pay Now links are
                  paused.
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href="/dashboard/account"
                  className="rounded-lg bg-[#065f46] px-3 py-1 font-bold text-white hover:bg-[#047857]"
                >
                  Upgrade via PayFast
                </Link>
                <button
                  type="button"
                  aria-label="Dismiss trial ended banner"
                  onClick={() => {
                    setExpiredBannerDismissed(true);
                    try {
                      window.localStorage.setItem(
                        "robqtech_trial_expired_banner_dismissed",
                        "1"
                      );
                    } catch {
                      // ignore storage issues
                    }
                  }}
                  className="rounded p-1 text-amber-800 hover:bg-amber-200/60"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

      {/* Mobile Tabbed Toggle */}
      <div className="no-print sticky top-14 z-20 border-b border-slate-200 bg-white px-3 py-2 sm:top-16 lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-2 gap-1 rounded-md bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setMobileTab("edit")}
            className={`inline-flex items-center justify-center gap-1.5 rounded py-2 text-xs font-semibold transition ${mobileTab === "edit"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-600"
              }`}
          >
            <PenLine className="h-4 w-4" strokeWidth={1.75} />
            <span>Edit Invoice</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("preview")}
            className={`inline-flex items-center justify-center gap-1.5 rounded py-2 text-xs font-semibold transition ${mobileTab === "preview"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-600"
              }`}
          >
            <Eye className="h-4 w-4" strokeWidth={1.75} />
            <span>Live A4 Preview</span>
          </button>
        </div>
      </div>

      {/* Main Split-Screen Workspace */}
      <main className="mx-auto w-full max-w-[1600px] flex-1 overflow-x-hidden lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] print:block print:max-w-none">
        {/* Left Panel: Editor */}
        <div
          className={`no-print min-w-0 border-r border-slate-200 bg-slate-50/70 px-3 py-4 sm:px-6 sm:py-5 ${mobileTab === "edit" ? "block" : "hidden lg:block"
            }`}
        >
          <Phase4EditorPanel
            invoice={invoice}
            onChange={setInvoice}
            isSignedIn={Boolean(isSignedIn)}
            onNotify={(msg) => showToast(msg)}
          />
          {editorMode === "guided" ? (
            <GuidedWizard
              invoice={invoice}
              onChange={setInvoice}
              onSwitchToFullEditor={() => setEditorMode("full")}
              onDownloadPdf={handleDownloadPdf}
              onShareWhatsApp={handleShareWhatsApp}
              onSendToClient={handleSendToClient}
              onSaveToCloud={handleSaveToCloud}
              onSaveCurrentClient={handleSaveCurrentClient}
              onOpenProModal={(feature) => setProModalFeature(feature)}
              entitlements={entitlements}
              savedClients={savedClients}
              sendingClient={sendingClient}
              savingCloud={savingCloud}
              sharingWhatsApp={sharingWhatsApp}
            />
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2 shadow-xs">
                <span className="text-xs font-semibold text-slate-600">
                  Full Editor Mode
                </span>
                <button
                  type="button"
                  onClick={() => setEditorMode("guided")}
                  className="rounded-lg bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-[#0369a1] ring-1 ring-sky-200 hover:bg-sky-100"
                >
                  Switch to Quick 4-Step Mode
                </button>
              </div>
              <InvoiceEditor
                invoice={invoice}
                onChange={setInvoice}
                onClearSample={handleClearSample}
                onRestoreSample={handleRestoreSample}
                onOpenProModal={(feature) => setProModalFeature(feature)}
                entitlements={entitlements}
                savedClients={savedClients}
                onSaveCurrentClient={handleSaveCurrentClient}
                bannerDismissed={bannerDismissed}
                onDismissBanner={handleDismissBanner}
              />
            </div>
          )}
        </div>

        {/* Right Panel: Live A4 Preview */}
        <div
          className={`print-only-container preview-stage-bg px-4 py-6 sm:px-6 overflow-x-auto ${mobileTab === "preview"
              ? "block"
              : "fixed -left-[9999px] top-0 pointer-events-none opacity-0 lg:static lg:pointer-events-auto lg:opacity-100 lg:block"
            }`}
        >
          <div className="lg:sticky lg:top-20">
            <div className="no-print mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Live A4 Preview (210mm &times; 297mm)
              </span>
              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5 text-[11px] font-medium">
                  <button
                    type="button"
                    onClick={() => setPreviewZoomMode("fit")}
                    className={`rounded px-2 py-0.5 ${
                      previewZoomMode === "fit"
                        ? "bg-slate-900 text-white"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Fit
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewZoomMode("100")}
                    className={`rounded px-2 py-0.5 tabular-nums ${
                      previewZoomMode === "100"
                        ? "bg-slate-900 text-white"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    100%
                  </button>
                </div>
                <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200">
                  {invoice.vatRegistered
                    ? "SARS 15% VAT Active"
                    : "Non-VAT Mode"}
                </span>
              </div>
            </div>
            <div className={previewZoomMode === "fit" ? "a4-fit-mode" : "a4-full-mode"}>
              <InvoicePreview invoice={deferredInvoice} entitlements={entitlements} />
            </div>
          </div>
        </div>
      </main>

      {/* Saved Invoices Slide-Over Drawer */}
      {drawerOpen && (
        <div className="no-print fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
          <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Cloud-Saved Invoices
                </h2>
                <p className="text-xs text-slate-500">
                  {entitlements?.plan === "FREE"
                    ? `Free Plan: ${entitlements.savedInvoiceCount} of ${entitlements.maxFreeInvoices} used`
                    : `${entitlements?.plan ?? "PRO"} Plan: Unlimited storage`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {savedInvoices.length === 0 ? (
                <p className="py-12 text-center text-xs text-slate-500">
                  No cloud-saved invoices yet. Click <strong>Save</strong> in
                  the navbar to store your current draft.
                </p>
              ) : (
                savedInvoices.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-3 hover:border-slate-300"
                  >
                    <button
                      type="button"
                      onClick={() => handleLoadSavedInvoice(item.id)}
                      className="flex-1 text-left"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900">
                          {item.documentNumber}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                          {item.status}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {item.clientName || "Unnamed Client"}
                      </p>
                      <p className="mt-0.5 font-mono text-xs font-semibold text-[#065f46]">
                        {formatCurrency(item.total, item.currency)}
                      </p>
                    </button>

                    <div className="flex items-center gap-1">
                      <a
                        href={`/i/${item.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Open hosted invoice"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#0284c7]"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => handleDeleteSavedInvoice(item.id)}
                        title="Delete saved invoice"
                        className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {proModalFeature !== null && (
        <ProModal
          isOpen={true}
          featureKey={proModalFeature}
          currentPlan={entitlements?.plan ?? "FREE"}
          hasUsedTrial={entitlements?.hasUsedTrial ?? false}
          isTrialing={entitlements?.isTrialing ?? false}
          trialDaysLeft={entitlements?.trialDaysLeft ?? 0}
          onTrialStarted={(nextEnt) => {
            setEntitlements(nextEnt);
            setProModalFeature(null);
            showToast("Your 7-day Pro free trial is active!");
          }}
          onClose={() => setProModalFeature(null)}
        />
      )}
      {showExpiredModal &&
        entitlements?.subscriptionStatus === "expired" && (
          <div
            className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby="app-trial-expired-title"
          >
            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div>
                    <h2
                      id="app-trial-expired-title"
                      className="text-base font-bold text-slate-900"
                    >
                      Your 7-day Pro trial has ended
                    </h2>
                    <p className="text-xs text-slate-500">
                      Your account is now on the Free tier.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowExpiredModal(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  aria-label="Close trial ended modal"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 space-y-1.5">
                <p className="font-semibold text-slate-800">
                  What changed &amp; what&apos;s safe:
                </p>
                <ul className="list-disc pl-4 space-y-1">
                  <li>
                    All your saved invoices, quotes, clients, and PDFs remain
                    safe.
                  </li>
                  <li>
                    Automated client emails, overdue reminders, intake links,
                    Pay Now links, and API keys are paused.
                  </li>
                  <li>
                    Upgrade anytime via PayFast (Standard R29.99/mo or Pro
                    R89.99/mo).
                  </li>
                </ul>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowExpiredModal(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Continue on Free Tier
                </button>
                <Link
                  href="/dashboard/account"
                  onClick={() => setShowExpiredModal(false)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#065f46] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#047857]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Upgrade via PayFast</span>
                </Link>
              </div>
            </div>
          </div>
        )}
    </div>
  );
}
