"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Show,
  SignInButton,
  SignOutButton,
  UserButton,
  useUser,
} from "@clerk/nextjs";
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Bell,
  BellRing,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  HelpCircle,
  Home,
  ImagePlus,
  KeyRound,
  LifeBuoy,
  Link2,
  Loader2,
  LogOut,
  Menu,
  MessageCircle,
  Moon,
  Pencil,
  Plus,
  Receipt,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  UserCheck,
  Users,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import { RobQTechLogo } from "@/components/RobQTechLogo";
import { InvoicePreview } from "@/components/InvoicePreview";
import { ProModal } from "@/components/ProModal";
import { formatCurrency, formatDisplayDate } from "@/lib/invoice-utils";
import {
  buildPdfFilename,
  generateA4PdfFile,
  triggerPdfDownload,
} from "@/lib/pdf-export";
import {
  AppNotification,
  BusinessProfile,
  CurrencyCode,
  DocumentStatus,
  Invoice,
  ProFeatureKey,
  UserEntitlements,
} from "@/types/invoice";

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

interface EftPendingRequest {
  id: string;
  plan: string;
  amountZar: number;
  referenceCode: string;
  bankProofRef: string;
  status: string;
  createdAt?: string;
}

interface AdminOverviewData {
  stats: {
    totalUsers: number;
    activePaid: number;
    activeTrials: number;
    expiredOrCanceled: number;
    pendingRequests: number;
    estimatedMrrZar: number;
    collectedPayShapZar: number;
  };
  users: {
    userId: string;
    userEmail: string;
    businessName: string;
    plan: string;
    status: string;
    effectiveBadge: string;
    isOwner?: boolean;
    currentPeriodEnd: string | null;
    invoiceCount: number;
    updatedAt: string | null;
  }[];
  requests: {
    id: string;
    userId: string;
    userEmail: string;
    plan: string;
    amountZar: number;
    referenceCode: string;
    bankProofRef: string;
    status: string;
    rejectionReason?: string | null;
    createdAt: string;
    reviewedAt: string | null;
  }[];
}

interface EftRejectedRequest {
  id: string;
  plan: string;
  amountZar: number;
  referenceCode: string;
  bankProofRef: string;
  status: string;
  rejectionReason?: string | null;
}

interface DashboardInvoice {
  id: string;
  documentNumber: string;
  documentType: string;
  status: DocumentStatus;
  clientName: string;
  clientEmail: string;
  currency: CurrencyCode;
  total: number;
  dueDate: string | null;
  reminderCount: number;
  autoRemind: boolean;
  hostedUrl: string;
  sentAt?: string | null;
  paidAt?: string | null;
  updatedAt?: string;
  approvedAt?: string | null;
  approvedBy?: string | null;
  convertedInvoiceId?: string | null;
}

interface DashboardClient {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  vatNumber: string;
  totals: { pending: number; overdue: number; paid: number };
}

interface CatalogItem {
  id: string;
  description: string;
  unitRate: number;
  taxable: boolean;
}

interface ExpenseRow {
  id: string;
  title: string;
  category: string;
  amount: number;
  expenseDate: string;
}

interface ApiKeyRow {
  id: string;
  name: string;
  keyPrefix: string;
  lastUsedAt: string | null;
}

const STATUS_BADGE: Record<DocumentStatus, string> = {
  DRAFT: "bg-slate-100 text-slate-700 ring-slate-200",
  SENT: "bg-sky-50 text-[#0369a1] ring-sky-200",
  PAID: "bg-emerald-50 text-[#065f46] ring-emerald-200",
  OVERDUE: "bg-rose-50 text-rose-700 ring-rose-200",
};

export function DashboardClient({
  initialSection = "dashboard",
}: {
  initialSection?: NavSection;
}) {
  const { isSignedIn, isLoaded, user } = useUser();

  const [section, setSection] = useState<NavSection>(initialSection);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");

  const [invoices, setInvoices] = useState<DashboardInvoice[]>([]);
  const [clients, setClients] = useState<DashboardClient[]>([]);
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRow[]>([]);
  const [profile, setProfile] = useState<BusinessProfile | null>(null);
  const [entitlements, setEntitlements] = useState<UserEntitlements | null>(
    null
  );
  const [keys, setKeys] = useState<ApiKeyRow[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);

  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [proModalFeature, setProModalFeature] =
    useState<ProFeatureKey | null>(null);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [cancellingSub, setCancellingSub] = useState(false);
  const [cancelNotice, setCancelNotice] = useState<string | null>(null);

  // Forms for Catalog Items, Expenses, and API Keys
  const [itemDesc, setItemDesc] = useState("");
  const [itemRate, setItemRate] = useState("");
  const [expTitle, setExpTitle] = useState("");
  const [expCategory, setExpCategory] = useState("Software & Hosting");
  const [expAmount, setExpAmount] = useState("");
  const [newKeyName, setNewKeyName] = useState("");
  const [newKeyValue, setNewKeyValue] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [darkMode, setDarkMode] = useState(false);
  const [nowMs, setNowMs] = useState<number>(0);
  const [reportPeriod, setReportPeriod] = useState<
    "this_month" | "3m" | "6m" | "12m" | "all"
  >("12m");
  const [calMonthOffset, setCalMonthOffset] = useState<number>(0);
  const [selectedCalDate, setSelectedCalDate] = useState<string | null>(null);
  const [calFilter, setCalFilter] = useState<"active" | "all">("active");
  const [eftPlan, setEftPlan] = useState<"STANDARD" | "PRO">("PRO");
  const [eftRef, setEftRef] = useState("");
  const [eftSubmitting, setEftSubmitting] = useState(false);
  const [eftSentMsg, setEftSentMsg] = useState<string | null>(null);
  const [eftErrorMsg, setEftErrorMsg] = useState<string | null>(null);
  const [eftReferenceCode, setEftReferenceCode] = useState("");
  const [eftPendingRequest, setEftPendingRequest] =
    useState<EftPendingRequest | null>(null);
  const [eftRejectedRequest, setEftRejectedRequest] =
    useState<EftRejectedRequest | null>(null);
  const [adminData, setAdminData] = useState<AdminOverviewData | null>(null);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminBusyId, setAdminBusyId] = useState<string | null>(null);
  const [rejectTargetId, setRejectTargetId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [ledgerFilter, setLedgerFilter] = useState<
    "all" | "pending" | "approved" | "rejected"
  >("all");
  const [ledgerSearch, setLedgerSearch] = useState("");
  const [showExpiredModal, setShowExpiredModal] = useState(false);
  const [expiredBannerDismissed, setExpiredBannerDismissed] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [editingPayments, setEditingPayments] = useState(false);
  const [bankForm, setBankForm] = useState({
    bankName: "",
    accountHolder: "",
    accountNumber: "",
    branchCode: "",
    payShapId: "",
    showEftDetails: true,
    customDomain: "",
  });

  useEffect(() => {
    setNowMs(Date.now());
    try {
      const saved = window.localStorage.getItem("robqtech_dashboard_theme");
      if (saved === "dark") setDarkMode(true);
      const params = new URLSearchParams(window.location.search);
      const sec = params.get("section");
      if (sec === "account") {
        setSection("account");
      }
      const planParam = (params.get("plan") ?? "").toUpperCase();
      if (planParam === "STANDARD" || planParam === "PRO") {
        setEftPlan(planParam);
      }
    } catch {
      // ignore storage access issues
    }

    function onPopState() {
      const path = window.location.pathname;
      const slug = path.replace(/^\/dashboard\/?/, "").split("/")[0] as NavSection;
      if (!slug) {
        setSection("dashboard");
      } else if (VALID_DASHBOARD_SECTIONS.includes(slug)) {
        setSection(slug);
      }
    }

    function onSelectPlanEvent(e: Event) {
      const detail = (e as CustomEvent<{ plan?: "STANDARD" | "PRO" }>).detail;
      if (detail?.plan === "STANDARD" || detail?.plan === "PRO") {
        setEftPlan(detail.plan);
      }
      setSection("account");
      setSelectedInvoice(null);
      setSidebarOpen(false);
    }

    window.addEventListener("popstate", onPopState);
    window.addEventListener("robqtech:select-account-plan", onSelectPlanEvent);
    return () => {
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener(
        "robqtech:select-account-plan",
        onSelectPlanEvent
      );
    };
  }, []);

  useEffect(() => {
    if (profile) {
      setBankForm({
        bankName: profile.bankName ?? "",
        accountHolder: profile.accountHolder ?? "",
        accountNumber: profile.accountNumber ?? "",
        branchCode: profile.branchCode ?? "",
        payShapId: profile.payShapId ?? "",
        showEftDetails: profile.showEftDetails ?? true,
        customDomain: profile.customDomain ?? "",
      });
    }
  }, [profile]);

  function toggleTheme() {
    setDarkMode((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(
          "robqtech_dashboard_theme",
          next ? "dark" : "light"
        );
      } catch {
        // ignore storage access issues
      }
      return next;
    });
  }

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [invRes, cliRes, entRes, keyRes, catRes, profRes, notifRes] =
        await Promise.all([
          fetch("/api/v1/invoices"),
          fetch("/api/v1/clients"),
          fetch("/api/entitlements"),
          fetch("/api/keys"),
          fetch("/api/catalog"),
          fetch("/api/profile"),
          fetch("/api/notifications"),
        ]);

      if (invRes.ok) {
        const d = (await invRes.json()) as { invoices: DashboardInvoice[] };
        setInvoices(d.invoices ?? []);
      }
      if (cliRes.ok) {
        const c = (await cliRes.json()) as { clients: DashboardClient[] };
        setClients(c.clients ?? []);
      }
      if (entRes.ok) {
        const entData = (await entRes.json()) as UserEntitlements;
        setEntitlements(entData);
        if (entData.isAdmin) {
          setAdminLoading(true);
          fetch("/api/admin/overview")
            .then((r) => (r.ok ? r.json() : null))
            .then((d: AdminOverviewData | null) => {
              if (d) setAdminData(d);
            })
            .catch(() => {})
            .finally(() => setAdminLoading(false));
        }
      }
      fetch(`/api/subscription/eft-request?plan=${eftPlan}`)
        .then((r) => (r.ok ? r.json() : null))
        .then(
          (
            d: {
              referenceCode?: string;
              pendingRequest?: EftPendingRequest | null;
              latestRejectedRequest?: EftRejectedRequest | null;
            } | null
          ) => {
            if (d?.referenceCode) {
              setEftReferenceCode(d.referenceCode);
              setEftRef(d.referenceCode);
            }
            if (d) {
              setEftPendingRequest(d.pendingRequest ?? null);
              setEftRejectedRequest(d.latestRejectedRequest ?? null);
            }
          }
        )
        .catch(() => {});
      if (keyRes.ok) {
        const k = (await keyRes.json()) as { keys: ApiKeyRow[] };
        setKeys(k.keys ?? []);
      }
      if (catRes.ok) {
        const cat = (await catRes.json()) as {
          items: CatalogItem[];
          expenses: ExpenseRow[];
        };
        setItems(cat.items ?? []);
        setExpenses(cat.expenses ?? []);
      }
      if (profRes.ok) {
        const p = (await profRes.json()) as { profile: BusinessProfile | null };
        setProfile(p.profile);
      }
      if (notifRes.ok) {
        const n = (await notifRes.json()) as {
          notifications: AppNotification[];
        };
        setNotifications(n.notifications ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      loadData();
    } else if (isLoaded) {
      setLoading(false);
    }
  }, [isLoaded, isSignedIn, loadData]);

  useEffect(() => {
    if (!isSignedIn) return;
    fetch(`/api/subscription/eft-request?plan=${eftPlan}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(
          (
            d: {
              referenceCode?: string;
              pendingRequest?: EftPendingRequest | null;
              latestRejectedRequest?: EftRejectedRequest | null;
            } | null
          ) => {
            if (d?.referenceCode) {
              setEftReferenceCode(d.referenceCode);
              setEftRef(d.referenceCode);
            }
            if (d) {
              setEftPendingRequest(d.pendingRequest ?? null);
              setEftRejectedRequest(d.latestRejectedRequest ?? null);
            }
          }
      )
      .catch(() => {});
  }, [isSignedIn, eftPlan]);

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

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function handleSavePayments(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updatedProfile: BusinessProfile = {
        name: profile?.name ?? "",
        email: profile?.email ?? "",
        phone: profile?.phone ?? "",
        address: profile?.address ?? "",
        vatNumber: profile?.vatNumber ?? "",
        logoDataUrl: profile?.logoDataUrl ?? "",
        bankName: bankForm.bankName.trim(),
        accountHolder: bankForm.accountHolder.trim(),
        accountNumber: bankForm.accountNumber.trim(),
        branchCode: bankForm.branchCode.trim(),
        payShapId: bankForm.payShapId.trim(),
        showEftDetails: bankForm.showEftDetails,
        customDomain: bankForm.customDomain.trim(),
      };
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: updatedProfile }),
      });
      if (!res.ok) {
        showToast("Failed to save banking settings.");
        return;
      }
      setProfile(updatedProfile);
      setEditingPayments(false);
      showToast("Payments & EFT settings saved.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSubmitEftUpgrade(e: React.FormEvent) {
    e.preventDefault();
    setEftErrorMsg(null);
    const trimmedProof = eftRef.trim();
    if (!trimmedProof) {
      setEftErrorMsg(
        "Please enter your bank or PayShap payment reference before submitting."
      );
      return;
    }

    setEftSubmitting(true);
    try {
      const res = await fetch("/api/subscription/eft-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan: eftPlan,
          referenceCode: eftReferenceCode,
          bankProofRef: trimmedProof,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        request?: EftPendingRequest;
      };
      if (!res.ok || !data.ok || !data.request) {
        setEftErrorMsg(
          data.error ||
            "Unable to submit upgrade request. Please WhatsApp or call +27 79 174 0427."
        );
        return;
      }
      setEftPendingRequest(data.request);
      setEftRejectedRequest(null);
      setEftSentMsg(
        `Request submitted for ${data.request.plan} (Ref: ${data.request.referenceCode}). We'll verify your PayShap deposit and activate your plan shortly.`
      );
      setEftRef("");
      showToast("PayShap upgrade request sent!");
    } finally {
      setEftSubmitting(false);
    }
  }

  async function handleAdminRequestAction(
    requestId: string,
    action: "approve" | "reject",
    reason?: string
  ) {
    setAdminBusyId(requestId);
    try {
      const res = await fetch("/api/admin/overview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId, action, reason }),
      });
      if (!res.ok) {
        showToast("Admin action failed.");
        return;
      }
      if (action === "reject") {
        setRejectTargetId(null);
        setRejectReason("");
      }
      showToast(
        action === "approve"
          ? "Plan approved & activated for 30 days!"
          : "Request rejected & customer notified."
      );
      await loadData();
    } finally {
      setAdminBusyId(null);
    }
  }

  async function handleAdminUserAction(
    targetUserId: string,
    targetEmail: string,
    action: "grant_pro" | "grant_standard" | "revoke"
  ) {
    setAdminBusyId(targetUserId);
    try {
      const res = await fetch("/api/admin/overview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId, targetEmail, action }),
      });
      if (!res.ok) {
        showToast("Unable to update user plan.");
        return;
      }
      showToast(
        action === "revoke"
          ? "Plan revoked to Free tier."
          : `Activated ${action === "grant_pro" ? "PRO" : "STANDARD"} (30 days) and logged to payment ledger!`
      );
      await loadData();
    } finally {
      setAdminBusyId(null);
    }
  }

  async function handleSaveDashboardLogo(logoDataUrl: string | null) {
    setSavingProfile(true);
    try {
      const updatedProfile: BusinessProfile = {
        name: profile?.name ?? "",
        email: profile?.email ?? "",
        phone: profile?.phone ?? "",
        address: profile?.address ?? "",
        vatNumber: profile?.vatNumber ?? "",
        logoDataUrl: logoDataUrl ?? "",
        bankName: profile?.bankName ?? "",
        accountHolder: profile?.accountHolder ?? "",
        accountNumber: profile?.accountNumber ?? "",
        branchCode: profile?.branchCode ?? "",
        payShapId: profile?.payShapId ?? "",
        showEftDetails: profile?.showEftDetails ?? true,
        customDomain: profile?.customDomain ?? "",
      };
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: updatedProfile }),
      });
      if (!res.ok) {
        showToast("Unable to save logo right now.");
        return;
      }
      setProfile(updatedProfile);
      showToast(logoDataUrl ? "Business logo saved!" : "Business logo removed.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleMarkNotificationsRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    await fetch("/api/notifications", { method: "PATCH" }).catch(() => {});
  }

  async function handleToggleAutoConvertQuotes(next: boolean) {
    setSavingProfile(true);
    try {
      const updatedProfile: BusinessProfile = {
        name: profile?.name ?? "",
        email: profile?.email ?? "",
        phone: profile?.phone ?? "",
        address: profile?.address ?? "",
        vatNumber: profile?.vatNumber ?? "",
        logoDataUrl: profile?.logoDataUrl ?? null,
        bankName: profile?.bankName ?? "",
        accountHolder: profile?.accountHolder ?? "",
        accountNumber: profile?.accountNumber ?? "",
        branchCode: profile?.branchCode ?? "",
        payShapId: profile?.payShapId ?? "",
        showEftDetails: profile?.showEftDetails ?? true,
        customDomain: profile?.customDomain ?? "",
        autoConvertApprovedQuotes: next,
      };
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: updatedProfile }),
      });
      if (res.ok) {
        setProfile(updatedProfile);
        showToast(
          next
            ? "Approved quotes will auto-create & send an invoice."
            : "Approved quotes will notify you for manual review."
        );
      }
    } finally {
      setSavingProfile(false);
    }
  }

  function handleDashboardLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast("Please choose a logo image under 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        handleSaveDashboardLogo(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  function cancelEditPayments() {
    setBankForm({
      bankName: profile?.bankName ?? "",
      accountHolder: profile?.accountHolder ?? "",
      accountNumber: profile?.accountNumber ?? "",
      branchCode: profile?.branchCode ?? "",
      payShapId: profile?.payShapId ?? "",
      showEftDetails: profile?.showEftDetails ?? true,
      customDomain: profile?.customDomain ?? "",
    });
    setEditingPayments(false);
  }

  async function handleConfirmCancel() {
    setCancellingSub(true);
    try {
      const res = await fetch("/api/subscription/cancel", { method: "POST" });
      if (!res.ok) {
        showToast(
          "Unable to cancel subscription right now. Please reach out to the RobQTech team at https://robqtech.co.za/ticket for assistance."
        );
        return;
      }
      const data = (await res.json()) as {
        entitlements: UserEntitlements;
      };
      setEntitlements(data.entitlements);
      setShowCancelConfirm(false);
      setCancelNotice(
        data.entitlements.plan === "FREE"
          ? "Your subscription has been cancelled and your account has been moved to the Free plan. You will not be billed."
          : "Any active billing or trial has been cancelled so you will not be billed. Your Pro access remains active while manually enabled on your account."
      );
      showToast("Subscription cancelled. You will not be billed.");
    } finally {
      setCancellingSub(false);
    }
  }

  async function openInvoiceDetail(id: string) {
    setLoadingDetail(true);
    try {
      const res = await fetch(`/api/invoices/${id}`);
      if (res.ok) {
        const data = (await res.json()) as { invoice: Invoice };
        setSelectedInvoice(data.invoice);
      }
    } finally {
      setLoadingDetail(false);
    }
  }

  async function handleStatusUpdate(
    id: string,
    patch: { status?: DocumentStatus; autoRemind?: boolean }
  ) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/invoices/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        setInvoices((prev) =>
          prev.map((inv) =>
            inv.id === id
              ? {
                  ...inv,
                  ...(patch.status ? { status: patch.status } : {}),
                  ...(typeof patch.autoRemind === "boolean"
                    ? { autoRemind: patch.autoRemind }
                    : {}),
                }
              : inv
          )
        );
        if (selectedInvoice?.id === id && patch.status) {
          setSelectedInvoice({ ...selectedInvoice, status: patch.status });
        }
        showToast("Updated status.");
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleSendSelectedEmail(inv: Invoice) {
    setBusyId(inv.id);
    try {
      const res = await fetch("/api/invoices/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoice: inv }),
      });
      const data = (await res.json()) as {
        emailSent?: boolean;
        emailError?: string;
        error?: string;
      };
      if (!res.ok) {
        if (res.status === 403) {
          setProModalFeature("SEND_TO_CLIENT");
          return;
        }
        showToast(data.error ?? "Unable to send document.");
        return;
      }
      if (data.emailError) {
        showToast(data.emailError);
        return;
      }
      showToast(
        data.emailSent
          ? `Sent #${inv.documentNumber} to ${inv.client.email}!`
          : "Hosted link saved!"
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleShareSelectedWhatsApp(inv: Invoice) {
    const shareUrl = `${window.location.origin}/i/${inv.id}`;
    const docLabel = inv.documentType === "QUOTE" ? "Quotation" : "Invoice";
    const text = `Hi ${inv.client.name || "there"}, here is your ${docLabel} #${inv.documentNumber}: ${shareUrl}`;
    try {
      if (navigator.share) {
        const pdfFile = await generateA4PdfFile(buildPdfFilename(inv));
        if (navigator.canShare?.({ files: [pdfFile] })) {
          await navigator.share({
            title: `${docLabel} #${inv.documentNumber}`,
            text,
            files: [pdfFile],
          });
          return;
        }
      }
    } catch {
      // Fallback to wa.me link below
    }
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  async function handleConvertQuoteToInvoice(quote: Invoice) {
    setBusyId(quote.id);
    try {
      const nextNumber = quote.documentNumber.startsWith("QTE-")
        ? quote.documentNumber.replace(/^QTE-/, "INV-")
        : quote.documentNumber.replace(/^QT-/, "INV-");
      const converted: Invoice = {
        ...quote,
        id: `inv_${crypto.randomUUID().slice(0, 12)}`,
        documentType: quote.vatRegistered ? "TAX_INVOICE" : "INVOICE",
        documentNumber: nextNumber,
        status: "DRAFT",
      };
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoice: converted }),
      });
      if (res.ok) {
        const data = (await res.json()) as { invoice: Invoice };
        setSelectedInvoice(data.invoice);
        setSection("invoices");
        await loadData();
        showToast(`Converted to Invoice ${data.invoice.documentNumber}!`);
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemind(id: string) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/invoices/${id}/remind`, { method: "POST" });
      const data = (await res.json()) as {
        reminderCount?: number;
        error?: string;
      };
      if (!res.ok) {
        if (res.status === 403) {
          setProModalFeature("SEND_TO_CLIENT");
          return;
        }
        showToast(data.error ?? "Unable to send reminder.");
        return;
      }
      setInvoices((prev) =>
        prev.map((inv) =>
          inv.id === id
            ? { ...inv, reminderCount: data.reminderCount ?? inv.reminderCount + 1 }
            : inv
        )
      );
      showToast("Follow-up reminder email sent!");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDownloadSelectedPdf() {
    if (!selectedInvoice) return;
    try {
      const file = await generateA4PdfFile(buildPdfFilename(selectedInvoice));
      triggerPdfDownload(file);
      showToast(`Downloaded ${file.name}`);
    } catch {
      window.print();
    }
  }

  async function handleAddCatalogItem(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/catalog", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "item",
        description: itemDesc,
        unitRate: parseFloat(itemRate) || 0,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { item: CatalogItem };
      setItems((prev) => [data.item, ...prev]);
      setItemDesc("");
      setItemRate("");
      showToast("Saved catalog item.");
    }
  }

  async function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/catalog", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "expense",
        title: expTitle,
        category: expCategory,
        amount: parseFloat(expAmount) || 0,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { expense: ExpenseRow };
      setExpenses((prev) => [data.expense, ...prev]);
      setExpTitle("");
      setExpAmount("");
      showToast("Logged expense.");
    }
  }

  async function handleDeleteCatalog(kind: "item" | "expense", id: string) {
    await fetch(`/api/catalog?kind=${kind}&id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (kind === "item") {
      setItems((prev) => prev.filter((i) => i.id !== id));
    } else {
      setExpenses((prev) => prev.filter((e) => e.id !== id));
    }
  }

  async function handleCreateKey(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newKeyName || "External Platform Key" }),
    });
    const data = (await res.json()) as { apiKey?: string; error?: string };
    if (!res.ok || !data.apiKey) {
      setProModalFeature("SEND_TO_CLIENT");
      return;
    }
    setNewKeyValue(data.apiKey);
    setNewKeyName("");
    await loadData();
  }

  async function handleRevokeKey(id: string) {
    await fetch(`/api/keys?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    setKeys((prev) => prev.filter((k) => k.id !== id));
  }

  const q = search.trim().toLowerCase();
  const filteredInvoices = invoices.filter((i) => {
    if (i.documentType === "QUOTE") return false;
    if (!q) return true;
    return (
      i.documentNumber.toLowerCase().includes(q) ||
      i.clientName.toLowerCase().includes(q) ||
      i.clientEmail.toLowerCase().includes(q)
    );
  });

  const filteredQuotes = invoices.filter((i) => {
    if (i.documentType !== "QUOTE") return false;
    if (!q) return true;
    return (
      i.documentNumber.toLowerCase().includes(q) ||
      i.clientName.toLowerCase().includes(q)
    );
  });

  const filteredClients = clients.filter((c) => {
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q)
    );
  });

  const nonQuotes = invoices.filter((i) => i.documentType !== "QUOTE");
  const pendingList = nonQuotes.filter((i) => i.status === "SENT");
  const overdueList = nonQuotes.filter((i) => i.status === "OVERDUE");
  const paidList = nonQuotes.filter((i) => i.status === "PAID");

  const pendingTotal = pendingList.reduce((s, i) => s + i.total, 0);
  const overdueTotal = overdueList.reduce((s, i) => s + i.total, 0);
  const paidTotal = paidList.reduce((s, i) => s + i.total, 0);
  const expenseTotal = expenses.reduce((s, e) => s + e.amount, 0);

  const navItems: {
    group: string;
    links: {
      id: NavSection;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      plusHref?: string;
    }[];
  }[] = [
    {
      group: "Workspace",
      links: [
        { id: "dashboard", label: "Dashboard", icon: Home },
        { id: "invoices", label: "Invoices", icon: FileText, plusHref: "/app" },
        { id: "quotes", label: "Quotes", icon: FileSpreadsheet },
        { id: "clients", label: "Clients", icon: Users },
        { id: "reports", label: "Reports", icon: BarChart3 },
      ],
    },
    {
      group: "Settings",
      links: [
        { id: "automation", label: "Automation", icon: Zap },
        { id: "payments", label: "Payments", icon: CreditCard },
        { id: "developer", label: "Developer", icon: Code2 },
        { id: "account", label: "Account", icon: UserCheck },
        ...(entitlements?.isAdmin
          ? [{ id: "admin" as NavSection, label: "Admin", icon: ShieldCheck }]
          : []),
      ],
    },
  ];

  function selectSection(id: NavSection) {
    setSection(id);
    setSelectedInvoice(null);
    setSidebarOpen(false);
    try {
      const targetPath = id === "dashboard" ? "/dashboard" : `/dashboard/${id}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState(null, "", targetPath);
      }
    } catch {
      // ignore history errors
    }
  }

  return (
    <div
      className={`flex min-h-screen bg-[#f8fafc] text-slate-900 transition-colors ${
        darkMode ? "dashboard-dark" : ""
      }`}
    >
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
        />
      )}

      {/* Left Sidebar (Rebill-style) */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex w-60 flex-col border-r border-slate-200 bg-white transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-14 items-center justify-between px-4">
          <Link href="/">
            <RobQTechLogo showSubtext={false} />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-slate-400 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-1">
          {navItems.map((group) => (
            <div key={group.group}>
              {group.group !== "Workspace" && (
                <p className="mb-1.5 px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {group.group}
                </p>
              )}
              <div className="space-y-0.5">
                {group.links.map((item) => {
                  const Icon = item.icon;
                  const active = section === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                        active
                          ? "bg-slate-100 font-semibold text-slate-900"
                          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => selectSection(item.id)}
                        className="flex flex-1 items-center gap-2.5 text-left"
                      >
                        <Icon
                          className={`h-4 w-4 ${
                            active ? "text-[#0284c7]" : "text-slate-400"
                          }`}
                        />
                        <span>{item.label}</span>
                      </button>
                      {item.plusHref && (
                        <Link
                          href={item.plusHref}
                          title="Create new invoice"
                          className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-800"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </Link>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="border-t border-slate-200 p-3 space-y-2">
          <div className="flex items-center gap-2.5 rounded-lg bg-slate-50 px-2.5 py-2">
            <Suspense fallback={null}>
              <Show when="signed-in">
                <UserButton />
              </Show>
            </Suspense>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-slate-900">
                {profile?.name || user?.fullName || "RobQTech Billing"}
              </p>
              <p className="truncate text-[10px] text-slate-500">
                {profile?.email ||
                  user?.primaryEmailAddress?.emailAddress ||
                  "Guest"}
              </p>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
              aria-label={
                darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"
              }
              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              {darkMode ? (
                <Sun className="h-3.5 w-3.5 text-amber-400" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          <div className="flex items-center justify-between px-1 text-[11px] font-medium text-slate-500">
            <a
              href="https://robqtech.co.za/ticket"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-slate-900"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>Help</span>
            </a>
            <Suspense fallback={null}>
              <Show when="signed-in">
                <SignOutButton>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 hover:text-rose-600"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign out</span>
                  </button>
                </SignOutButton>
              </Show>
            </Suspense>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0 overflow-x-hidden">
        {/* Top Navbar (Search + Mobile Menu + Quick Action) */}
        <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 sm:px-8">
          <div className="flex flex-1 items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg p-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="search"
                placeholder="Find invoices, quotes, clients..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0284c7] focus:bg-white focus:outline-none"
              />
              {search.trim().length > 0 && (() => {
                const q = search.trim().toLowerCase();
                const docMatches = invoices
                  .filter(
                    (i) =>
                      i.documentNumber.toLowerCase().includes(q) ||
                      i.clientName.toLowerCase().includes(q) ||
                      i.clientEmail.toLowerCase().includes(q)
                  )
                  .slice(0, 5);
                const clientMatches = clients
                  .filter(
                    (c) =>
                      c.name.toLowerCase().includes(q) ||
                      c.email.toLowerCase().includes(q)
                  )
                  .slice(0, 3);
                if (docMatches.length === 0 && clientMatches.length === 0) {
                  return null;
                }
                return (
                  <div className="absolute left-0 right-0 top-10 z-40 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
                    {docMatches.map((doc) => (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => {
                          setSearch("");
                          openInvoiceDetail(doc.id);
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs hover:bg-slate-50"
                      >
                        <span className="truncate font-semibold text-slate-900">
                          #{doc.documentNumber} &bull; {doc.clientName || "Client"}
                        </span>
                        <span className="ml-2 shrink-0 font-mono text-[11px] font-bold text-slate-600">
                          {formatCurrency(doc.total, doc.currency)}
                        </span>
                      </button>
                    ))}
                    {clientMatches.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          selectSection("clients");
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs hover:bg-slate-50"
                      >
                        <span className="truncate font-semibold text-slate-900">
                          Client: {c.name}
                        </span>
                        <span className="ml-2 shrink-0 text-[11px] text-slate-500">
                          {c.email}
                        </span>
                      </button>
                    ))}
                  </div>
                );
              })()}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  const next = !notifOpen;
                  setNotifOpen(next);
                  if (next && notifications.some((n) => !n.read)) {
                    handleMarkNotificationsRead();
                  }
                }}
                aria-label="Notifications"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
              >
                <Bell className="h-4 w-4" />
                {notifications.filter((n) => !n.read).length > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                    {notifications.filter((n) => !n.read).length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-11 z-50 w-80 max-w-[90vw] rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                  <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-bold text-slate-900">
                      Notifications
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-[11px] font-semibold text-slate-400 hover:text-slate-700"
                    >
                      Close
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-500">
                      No notifications yet. Quote approvals and client intake
                      submissions appear here.
                    </p>
                  ) : (
                    <div className="max-h-72 space-y-1.5 overflow-y-auto">
                      {notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`rounded-xl border p-2.5 text-xs ${
                            n.read
                              ? "border-slate-100 bg-slate-50/50"
                              : "border-sky-200 bg-sky-50/50"
                          }`}
                        >
                          <p className="font-bold text-slate-900">{n.title}</p>
                          {n.body && (
                            <p className="mt-0.5 text-[11px] text-slate-600">
                              {n.body}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <Link
              href="/app"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#0284c7] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#0369a1]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New Invoice</span>
            </Link>
          </div>
        </header>

        {toast && (
          <div className="no-print fixed bottom-5 right-5 z-50 max-w-md rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-[#065f46] shadow-lg">
            {toast.includes("https://robqtech.co.za/ticket") ? (
              <div className="flex flex-wrap items-center gap-2">
                <span>
                  {toast.replace("https://robqtech.co.za/ticket", "").trim()}
                </span>
                <a
                  href="https://robqtech.co.za/ticket"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0284c7] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#0369a1]"
                >
                  <span>Contact RobQTech Support</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            ) : (
              toast
            )}
          </div>
        )}

        <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto overflow-x-hidden">
          <Suspense fallback={null}>
            <Show when="signed-out">
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
                <h1 className="text-lg font-bold text-slate-900">
                  Sign in to access your RobQTech Billing Dashboard
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  Manage invoices, quotes, clients, expenses, and automated
                  overdue follow-ups.
                </p>
                <div className="mt-4">
                  <SignInButton mode="modal">
                    <button
                      type="button"
                      className="rounded-xl bg-[#0284c7] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0369a1]"
                    >
                      Sign In
                    </button>
                  </SignInButton>
                </div>
              </div>
            </Show>
          </Suspense>

          {isSignedIn && (
            <>
              {entitlements?.subscriptionStatus === "expired" &&
                !expiredBannerDismissed && (
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 shadow-xs">
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                      <div>
                        <p className="font-bold">
                          Your 7-day Pro trial has ended — Free Tier active
                        </p>
                        <p className="text-amber-900/90">
                          Your saved invoices, clients, and PDFs are safe. Automated
                          emails, client intake links, Pay Now links, and API keys
                          are paused until you upgrade.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => selectSection("account")}
                        className="rounded-xl bg-[#065f46] px-3.5 py-1.5 font-bold text-white transition hover:bg-[#047857]"
                      >
                        Upgrade via PayShap
                      </button>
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
                        className="rounded-lg p-1 text-amber-800 hover:bg-amber-200/60"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}

              {/* Inline A4 Document Detail View (Rebill-style!) */}
              {selectedInvoice ? (
                <div className="space-y-4">
                  <div className="no-print flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <button
                        type="button"
                        onClick={() => setSelectedInvoice(null)}
                        className="text-xs font-semibold text-slate-500 hover:text-slate-900"
                      >
                        &larr; Back to{" "}
                        <span className="capitalize">{section}</span>
                      </button>
                      <div className="mt-1 flex items-center gap-2.5">
                        <h1 className="text-xl font-bold text-slate-900">
                          {selectedInvoice.documentType === "QUOTE"
                            ? "Quote"
                            : "Invoice"}{" "}
                          #{selectedInvoice.documentNumber}
                        </h1>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ring-1 ${STATUS_BADGE[selectedInvoice.status]}`}
                        >
                          {selectedInvoice.status}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {selectedInvoice.documentType === "QUOTE" && (
                        <button
                          type="button"
                          disabled={busyId === selectedInvoice.id}
                          onClick={() =>
                            handleConvertQuoteToInvoice(selectedInvoice)
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0284c7] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0369a1]"
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                          <span>Convert to invoice</span>
                        </button>
                      )}
                      {selectedInvoice.documentType !== "QUOTE" &&
                        selectedInvoice.status !== "PAID" && (
                          <button
                            type="button"
                            disabled={busyId === selectedInvoice.id}
                            onClick={() =>
                              handleStatusUpdate(selectedInvoice.id, {
                                status: "PAID",
                              })
                            }
                            className="rounded-lg bg-[#065f46] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#047857]"
                          >
                            Mark Paid
                          </button>
                        )}
                      <button
                        type="button"
                        disabled={busyId === selectedInvoice.id}
                        onClick={() => handleSendSelectedEmail(selectedInvoice)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0284c7] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0369a1] disabled:opacity-60"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>Send Email</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleShareSelectedWhatsApp(selectedInvoice)
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-[#065f46] hover:bg-emerald-100"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>WhatsApp</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadSelectedPdf}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download PDF</span>
                      </button>
                    </div>
                  </div>

                  <div className="invoice-preview-wrapper overflow-x-auto">
                    <InvoicePreview
                      invoice={selectedInvoice}
                      entitlements={entitlements}
                    />
                  </div>
                </div>
              ) : (
                <>
                  {/* SECTION: DASHBOARD OVERVIEW */}
                  {section === "dashboard" && (
                    <div className="space-y-6">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h1 className="text-xl font-bold text-slate-900">
                            Dashboard
                          </h1>
                          <p className="text-xs text-slate-500">
                            Overview of pending, overdue, and collected
                            invoices.
                          </p>
                        </div>
                        <Link
                          href="/app"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0284c7] px-4 py-2 text-xs font-bold text-white hover:bg-[#0369a1]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>New Invoice / Quote</span>
                        </Link>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-3">
                        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                            <span>Pending (Sent)</span>
                            <Clock className="h-4 w-4 text-[#0284c7]" />
                          </div>
                          <p className="mt-2 font-mono text-2xl font-extrabold text-slate-900">
                            {formatCurrency(pendingTotal, "ZAR")}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {pendingList.length} invoice(s) awaiting payment
                          </p>
                        </div>

                        <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-4 shadow-xs">
                          <div className="flex items-center justify-between text-xs font-semibold text-rose-700">
                            <span>Overdue</span>
                            <AlertCircle className="h-4 w-4 text-rose-600" />
                          </div>
                          <p className="mt-2 font-mono text-2xl font-extrabold text-rose-700">
                            {formatCurrency(overdueTotal, "ZAR")}
                          </p>
                          <p className="mt-1 text-xs text-rose-600">
                            {overdueList.length} invoice(s) past due date
                          </p>
                        </div>

                        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 shadow-xs">
                          <div className="flex items-center justify-between text-xs font-semibold text-[#065f46]">
                            <span>Collected (Paid)</span>
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          </div>
                          <p className="mt-2 font-mono text-2xl font-extrabold text-[#065f46]">
                            {formatCurrency(paidTotal, "ZAR")}
                          </p>
                          <p className="mt-1 text-xs text-emerald-700">
                            {paidList.length} invoice(s) settled
                          </p>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
                        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                            Recent Invoices
                          </h2>
                          <button
                            type="button"
                            onClick={() => setSection("invoices")}
                            className="text-xs font-semibold text-[#0284c7] hover:underline"
                          >
                            View all
                          </button>
                        </div>
                        {loading ? (
                          <div className="flex items-center justify-center py-10 text-xs text-slate-500">
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Loading...
                          </div>
                        ) : filteredInvoices.length === 0 ? (
                          <p className="py-10 text-center text-xs text-slate-500">
                            No saved invoices yet. Create one in{" "}
                            <Link
                              href="/app"
                              className="font-semibold text-[#0284c7] underline"
                            >
                              the Invoice Tool
                            </Link>
                            .
                          </p>
                        ) : (
                          <div className="divide-y divide-slate-100">
                            {filteredInvoices.slice(0, 8).map((inv) => (
                              <div
                                key={inv.id}
                                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50"
                              >
                                <button
                                  type="button"
                                  onClick={() => openInvoiceDetail(inv.id)}
                                  className="text-left"
                                >
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono text-xs font-bold text-slate-900">
                                      #{inv.documentNumber}
                                    </span>
                                    <span
                                      className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ring-1 ${STATUS_BADGE[inv.status]}`}
                                    >
                                      {inv.status}
                                    </span>
                                  </div>
                                  <p className="mt-0.5 text-xs text-slate-600">
                                    {inv.clientName || "Unnamed Client"}
                                  </p>
                                </button>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-xs font-bold text-slate-900">
                                    {formatCurrency(inv.total, inv.currency)}
                                  </span>
                                  {inv.status !== "PAID" && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleStatusUpdate(inv.id, {
                                          status: "PAID",
                                        })
                                      }
                                      className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-[#065f46]"
                                    >
                                      Mark Paid
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* SECTION: INVOICES OR QUOTES LIST */}
                  {(section === "invoices" || section === "quotes") && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h1 className="text-xl font-bold capitalize text-slate-900">
                            {section}
                          </h1>
                          <p className="text-xs text-slate-500">
                            Click any document to inspect the full A4 preview.
                          </p>
                        </div>
                        <Link
                          href="/app"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0284c7] px-4 py-2 text-xs font-bold text-white hover:bg-[#0369a1]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>
                            New {section === "quotes" ? "Quote" : "Invoice"}
                          </span>
                        </Link>
                      </div>

                      {loadingDetail && (
                        <div className="text-xs text-[#0284c7]">
                          Opening document...
                        </div>
                      )}

                      <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white shadow-xs">
                        {(section === "quotes"
                          ? filteredQuotes
                          : filteredInvoices
                        ).length === 0 ? (
                          <p className="py-12 text-center text-xs text-slate-500">
                            No {section} found.
                          </p>
                        ) : (
                          (section === "quotes"
                            ? filteredQuotes
                            : filteredInvoices
                          ).map((doc) => (
                            <div
                              key={doc.id}
                              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 hover:bg-slate-50"
                            >
                              <button
                                type="button"
                                onClick={() => openInvoiceDetail(doc.id)}
                                className="flex-1 text-left"
                              >
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-xs font-bold text-[#0369a1] hover:underline">
                                    #{doc.documentNumber}
                                  </span>
                                  <span
                                    className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ring-1 ${STATUS_BADGE[doc.status]}`}
                                  >
                                    {doc.status}
                                  </span>
                                  {section === "quotes" && doc.approvedAt && (
                                    <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase text-[#065f46] ring-1 ring-emerald-200">
                                      Approved
                                    </span>
                                  )}
                                </div>
                                <p className="mt-0.5 text-xs text-slate-700">
                                  {doc.clientName || "Unnamed Client"} &bull;{" "}
                                  Due:{" "}
                                  {doc.dueDate
                                    ? formatDisplayDate(doc.dueDate)
                                    : "—"}
                                </p>
                              </button>

                              <div className="flex items-center gap-2">
                                <span className="font-mono text-sm font-extrabold text-slate-900">
                                  {formatCurrency(doc.total, doc.currency)}
                                </span>
                                {section === "quotes" &&
                                  doc.convertedInvoiceId && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        openInvoiceDetail(
                                          doc.convertedInvoiceId!
                                        )
                                      }
                                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-[#065f46]"
                                    >
                                      <span>View Invoice</span>
                                    </button>
                                  )}
                                {section === "invoices" &&
                                  doc.status !== "PAID" && (
                                    <button
                                      type="button"
                                      onClick={() => handleRemind(doc.id)}
                                      className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-[#0369a1]"
                                    >
                                      <BellRing className="h-3 w-3" />
                                      <span>Follow Up</span>
                                    </button>
                                  )}
                                <a
                                  href={`/i/${doc.id}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:text-[#0284c7]"
                                  title="Open hosted link"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </a>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}

                  {/* SECTION: CLIENTS */}
                  {section === "clients" && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h1 className="text-xl font-bold text-slate-900">
                            Clients
                          </h1>
                          <p className="text-xs text-slate-500">
                            Saved directory &amp; per-client payment health.
                          </p>
                        </div>
                        {entitlements?.userId && (
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(
                                `${window.location.origin}/intake/${entitlements.userId}`
                              );
                              showToast("Copied Client Intake Link!");
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Link2 className="h-3.5 w-3.5 text-[#0284c7]" />
                            <span>Copy Client Intake Link</span>
                          </button>
                        )}
                      </div>

                      <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white shadow-xs">
                        {filteredClients.length === 0 ? (
                          <p className="py-12 text-center text-xs text-slate-500">
                            No clients saved yet. Share your Client Intake Link
                            or save one in the Invoice Tool.
                          </p>
                        ) : (
                          filteredClients.map((c) => (
                            <div
                              key={c.id}
                              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                            >
                              <div>
                                <p className="text-sm font-bold text-slate-900">
                                  {c.name}
                                </p>
                                <p className="text-xs text-slate-500">
                                  {[c.email, c.phone]
                                    .filter(Boolean)
                                    .join(" • ") || "No contact info"}
                                </p>
                              </div>
                              <div className="flex gap-4 font-mono text-xs">
                                <span className="text-[#0369a1]">
                                  Pending: {formatCurrency(c.totals.pending, "ZAR")}
                                </span>
                                <span className="text-rose-600">
                                  Overdue: {formatCurrency(c.totals.overdue, "ZAR")}
                                </span>
                                <span className="text-[#065f46]">
                                  Paid: {formatCurrency(c.totals.paid, "ZAR")}
                                </span>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}

                  {/* SECTION: REPORTS */}
                  {section === "reports" && (() => {
                    const refDate = nowMs > 0 ? new Date(nowMs) : null;
                    const monthCount =
                      reportPeriod === "this_month"
                        ? 1
                        : reportPeriod === "3m"
                        ? 3
                        : reportPeriod === "6m"
                        ? 6
                        : 12;

                    const months: {
                      key: string;
                      label: string;
                      revenue: number;
                      receipts: number;
                      expenses: number;
                    }[] = [];

                    if (refDate) {
                      for (let i = monthCount - 1; i >= 0; i--) {
                        const d = new Date(
                          refDate.getFullYear(),
                          refDate.getMonth() - i,
                          1
                        );
                        const y = d.getFullYear();
                        const m = String(d.getMonth() + 1).padStart(2, "0");
                        const key = `${y}-${m}`;
                        const shortMonth = d.toLocaleString("en-US", {
                          month: "short",
                        });
                        const shortYear = String(y).slice(-2);
                        months.push({
                          key,
                          label: `${shortMonth} '${shortYear}`,
                          revenue: 0,
                          receipts: 0,
                          expenses: 0,
                        });
                      }
                    }

                    const monthMap = new Map(months.map((m) => [m.key, m]));
                    const cutoffMs =
                      refDate && reportPeriod !== "all"
                        ? new Date(
                            refDate.getFullYear(),
                            refDate.getMonth() - (monthCount - 1),
                            1
                          ).getTime()
                        : 0;

                    const inPeriod = (iso?: string | null) => {
                      if (reportPeriod === "all" || !cutoffMs) return true;
                      if (!iso) return true;
                      const t = Date.parse(iso);
                      return Number.isNaN(t) ? true : t >= cutoffMs;
                    };

                    const nonQuoteNonDraft = invoices.filter(
                      (i) => i.documentType !== "QUOTE" && i.status !== "DRAFT"
                    );

                    for (const inv of nonQuoteNonDraft) {
                      const revDate =
                        inv.sentAt || inv.dueDate || inv.updatedAt || "";
                      const revKey = revDate.slice(0, 7);
                      const revBucket = monthMap.get(revKey);
                      if (revBucket) revBucket.revenue += inv.total;

                      if (inv.status === "PAID") {
                        const recDate =
                          inv.paidAt || inv.updatedAt || inv.sentAt || "";
                        const recKey = recDate.slice(0, 7);
                        const recBucket = monthMap.get(recKey);
                        if (recBucket) recBucket.receipts += inv.total;
                      }
                    }

                    for (const exp of expenses) {
                      const expKey = (exp.expenseDate || "").slice(0, 7);
                      const expBucket = monthMap.get(expKey);
                      if (expBucket) {
                        expBucket.expenses += Number(exp.amount || 0);
                      }
                    }

                    const periodInvoices = nonQuoteNonDraft.filter((i) =>
                      inPeriod(i.sentAt || i.dueDate || i.updatedAt)
                    );
                    const periodPaid = periodInvoices.filter(
                      (i) => i.status === "PAID"
                    );
                    const periodOutstanding = periodInvoices.filter(
                      (i) => i.status === "SENT" || i.status === "OVERDUE"
                    );
                    const periodExpenses = expenses.filter((e) =>
                      inPeriod(e.expenseDate)
                    );

                    const revenueSum = periodInvoices.reduce(
                      (s, i) => s + i.total,
                      0
                    );
                    const receiptsSum = periodPaid.reduce(
                      (s, i) => s + i.total,
                      0
                    );
                    const outstandingSum = periodOutstanding.reduce(
                      (s, i) => s + i.total,
                      0
                    );
                    const expensesSum = periodExpenses.reduce(
                      (s, e) => s + Number(e.amount || 0),
                      0
                    );
                    const netIncomeSum = receiptsSum - expensesSum;
                    const collectionRate =
                      revenueSum > 0
                        ? Math.round((receiptsSum / revenueSum) * 100)
                        : 0;

                    const maxMonthlyVal = Math.max(
                      ...months.flatMap((m) => [
                        m.revenue,
                        m.receipts,
                        m.expenses,
                      ]),
                      1
                    );

                    // Aging buckets for all currently unpaid invoices
                    const unpaidAll = invoices.filter(
                      (i) =>
                        i.documentType !== "QUOTE" &&
                        (i.status === "SENT" || i.status === "OVERDUE")
                    );
                    const aging = [
                      {
                        key: "0-30",
                        short: "0-30",
                        label: "Current (0–30 days)",
                        count: 0,
                        amount: 0,
                      },
                      {
                        key: "31-60",
                        short: "31-60",
                        label: "31–60 days",
                        count: 0,
                        amount: 0,
                      },
                      {
                        key: "61-90",
                        short: "61-90",
                        label: "61–90 days",
                        count: 0,
                        amount: 0,
                      },
                      {
                        key: "90+",
                        short: "90+",
                        label: "90+ days",
                        count: 0,
                        amount: 0,
                      },
                    ];

                    for (const inv of unpaidAll) {
                      const refStr =
                        inv.dueDate || inv.sentAt || inv.updatedAt || "";
                      const refTs = Date.parse(refStr);
                      const days =
                        nowMs > 0 && !Number.isNaN(refTs)
                          ? Math.max(
                              0,
                              Math.floor((nowMs - refTs) / 86400000)
                            )
                          : 0;
                      const idx =
                        days <= 30 ? 0 : days <= 60 ? 1 : days <= 90 ? 2 : 3;
                      aging[idx].count += 1;
                      aging[idx].amount += inv.total;
                    }
                    const maxAgingVal = Math.max(
                      ...aging.map((a) => a.amount),
                      1
                    );

                    const sparkMonths =
                      months.length >= 6
                        ? months.slice(-12)
                        : [
                            ...Array.from(
                              { length: Math.max(0, 12 - months.length) },
                              (_, idx) => ({
                                key: `pad-${idx}`,
                                label: "",
                                revenue: 0,
                                receipts: 0,
                                expenses: 0,
                              })
                            ),
                            ...months,
                          ];
                    const maxRecSpark = Math.max(
                      ...sparkMonths.map((m) => m.receipts),
                      1
                    );
                    const maxRevSpark = Math.max(
                      ...sparkMonths.map((m) => m.revenue),
                      1
                    );
                    const maxNetSpark = Math.max(
                      ...sparkMonths.map((m) =>
                        Math.max(0, m.receipts - m.expenses)
                      ),
                      1
                    );

                    return (
                      <div className="space-y-5">
                        {/* Header + Period Filter */}
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <h1 className="text-xl font-bold text-slate-900">
                            Financial Reports
                          </h1>
                          <select
                            value={reportPeriod}
                            onChange={(e) =>
                              setReportPeriod(
                                e.target.value as typeof reportPeriod
                              )
                            }
                            aria-label="Report period"
                            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs focus:border-[#0284c7] focus:outline-none"
                          >
                            <option value="this_month">This month</option>
                            <option value="3m">Last 3 months</option>
                            <option value="6m">Last 6 months</option>
                            <option value="12m">Last 12 months</option>
                            <option value="all">All time</option>
                          </select>
                        </div>

                        {/* Quick Action Pills */}
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href="/app"
                            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
                          >
                            <Plus className="h-3 w-3" />
                            <span>Invoice</span>
                          </Link>
                          <Link
                            href="/app"
                            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
                          >
                            <Plus className="h-3 w-3" />
                            <span>Quote</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => selectSection("clients")}
                            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
                          >
                            <Plus className="h-3 w-3" />
                            <span>Client</span>
                          </button>
                        </div>

                        {/* Top 4 KPI Cards with Mini Sparklines */}
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col justify-between">
                            <div>
                              <p className="text-xs font-medium text-slate-500">
                                Outstanding
                              </p>
                              <p className="mt-1 font-mono text-xl font-extrabold text-slate-900">
                                {formatCurrency(outstandingSum, "ZAR")}
                              </p>
                            </div>
                            <p className="mt-3 text-[11px] text-slate-500">
                              {periodOutstanding.length} invoice(s) &middot;{" "}
                              {collectionRate}% collected
                            </p>
                          </div>

                          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col justify-between">
                            <div>
                              <p className="text-xs font-medium text-slate-500">
                                Receipts
                              </p>
                              <p className="mt-1 font-mono text-xl font-extrabold text-slate-900">
                                {formatCurrency(receiptsSum, "ZAR")}
                              </p>
                            </div>
                            <div className="mt-3 flex h-7 items-end gap-1">
                              {sparkMonths.map((m) => {
                                const h = Math.max(
                                  18,
                                  Math.round((m.receipts / maxRecSpark) * 100)
                                );
                                return (
                                  <div
                                    key={m.key}
                                    className="flex-1 rounded-t bg-slate-300"
                                    style={{ height: `${h}%` }}
                                    title={`${m.label}: ${formatCurrency(
                                      m.receipts,
                                      "ZAR"
                                    )}`}
                                  />
                                );
                              })}
                            </div>
                          </div>

                          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col justify-between">
                            <div>
                              <p className="text-xs font-medium text-slate-500">
                                Revenue
                              </p>
                              <p className="mt-1 font-mono text-xl font-extrabold text-slate-900">
                                {formatCurrency(revenueSum, "ZAR")}
                              </p>
                            </div>
                            <div className="mt-3 flex h-7 items-end gap-1">
                              {sparkMonths.map((m) => {
                                const h = Math.max(
                                  18,
                                  Math.round((m.revenue / maxRevSpark) * 100)
                                );
                                return (
                                  <div
                                    key={m.key}
                                    className="flex-1 rounded-t bg-slate-300"
                                    style={{ height: `${h}%` }}
                                    title={`${m.label}: ${formatCurrency(
                                      m.revenue,
                                      "ZAR"
                                    )}`}
                                  />
                                );
                              })}
                            </div>
                          </div>

                          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col justify-between">
                            <div>
                              <p className="text-xs font-medium text-slate-500">
                                Net Income
                              </p>
                              <p className="mt-1 font-mono text-xl font-extrabold text-slate-900">
                                {formatCurrency(netIncomeSum, "ZAR")}
                              </p>
                            </div>
                            <div className="mt-3 flex h-7 items-end gap-1">
                              {sparkMonths.map((m) => {
                                const net = Math.max(0, m.receipts - m.expenses);
                                const h = Math.max(
                                  18,
                                  Math.round((net / maxNetSpark) * 100)
                                );
                                return (
                                  <div
                                    key={m.key}
                                    className="flex-1 rounded-t bg-slate-300"
                                    style={{ height: `${h}%` }}
                                    title={`${m.label}: ${formatCurrency(
                                      net,
                                      "ZAR"
                                    )}`}
                                  />
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        {/* Main 2-Column Charts: Revenue trend (left) + Outstanding aging (right) */}
                        <div className="grid gap-5 lg:grid-cols-12">
                          {/* Revenue Trend Grouped Bar Chart */}
                          <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between">
                            <div>
                              <h2 className="text-sm font-bold text-slate-900">
                                Revenue trend
                              </h2>
                              <p className="text-[11px] text-slate-500">
                                By month
                              </p>
                            </div>

                            <div className="mt-5 flex gap-3">
                              {/* Y-Axis Labels */}
                              <div className="flex h-56 flex-col justify-between text-right font-mono text-[10px] text-slate-400 pr-1">
                                <span>
                                  {formatCurrency(maxMonthlyVal, "ZAR").replace(
                                    /\.00$/,
                                    ""
                                  )}
                                </span>
                                <span>
                                  {formatCurrency(
                                    maxMonthlyVal * 0.66,
                                    "ZAR"
                                  ).replace(/\.00$/, "")}
                                </span>
                                <span>
                                  {formatCurrency(
                                    maxMonthlyVal * 0.33,
                                    "ZAR"
                                  ).replace(/\.00$/, "")}
                                </span>
                                <span>R 0</span>
                              </div>

                              {/* Grouped Monthly Bars */}
                              <div className="flex-1 overflow-x-auto">
                                <div className="flex h-56 min-w-[420px] items-end justify-between gap-2 border-b border-slate-200 pb-0.5">
                                  {months.map((m) => {
                                    const revH =
                                      m.revenue > 0
                                        ? Math.max(
                                            4,
                                            Math.round(
                                              (m.revenue / maxMonthlyVal) * 100
                                            )
                                          )
                                        : 2;
                                    const recH =
                                      m.receipts > 0
                                        ? Math.max(
                                            4,
                                            Math.round(
                                              (m.receipts / maxMonthlyVal) * 100
                                            )
                                          )
                                        : 2;
                                    const expH =
                                      m.expenses > 0
                                        ? Math.max(
                                            4,
                                            Math.round(
                                              (m.expenses / maxMonthlyVal) * 100
                                            )
                                          )
                                        : 2;
                                    return (
                                      <div
                                        key={m.key}
                                        className="flex flex-1 h-full items-end justify-center gap-0.5 px-0.5"
                                        title={`${m.label}\nRevenue: ${formatCurrency(
                                          m.revenue,
                                          "ZAR"
                                        )}\nReceipts: ${formatCurrency(
                                          m.receipts,
                                          "ZAR"
                                        )}\nExpenses: ${formatCurrency(
                                          m.expenses,
                                          "ZAR"
                                        )}`}
                                      >
                                        <div
                                          className="w-2 max-w-[10px] rounded-t-sm bg-blue-500 transition-all duration-500"
                                          style={{ height: `${revH}%` }}
                                        />
                                        <div
                                          className="w-2 max-w-[10px] rounded-t-sm bg-emerald-500 transition-all duration-500"
                                          style={{ height: `${recH}%` }}
                                        />
                                        <div
                                          className="w-2 max-w-[10px] rounded-t-sm bg-orange-500 transition-all duration-500"
                                          style={{ height: `${expH}%` }}
                                        />
                                      </div>
                                    );
                                  })}
                                </div>
                                <div className="mt-2 flex min-w-[420px] justify-between gap-2 text-center">
                                  {months.map((m) => (
                                    <span
                                      key={m.key}
                                      className="flex-1 truncate text-[10px] text-slate-500"
                                    >
                                      {m.label}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            </div>

                            {/* Legend */}
                            <div className="mt-4 flex items-center justify-center gap-5 text-[11px] font-medium text-slate-600">
                              <span className="inline-flex items-center gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-xs bg-blue-500" />
                                Revenue
                              </span>
                              <span className="inline-flex items-center gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" />
                                Receipts
                              </span>
                              <span className="inline-flex items-center gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-xs bg-orange-500" />
                                Expenses
                              </span>
                            </div>
                          </div>

                          {/* Outstanding Aging Card */}
                          <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between">
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <h2 className="text-sm font-bold text-slate-900">
                                  Outstanding aging
                                </h2>
                                <button
                                  type="button"
                                  onClick={() => selectSection("invoices")}
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0284c7] hover:underline"
                                >
                                  <span>View all outstanding</span>
                                  <ArrowRight className="h-3 w-3" />
                                </button>
                              </div>

                              <div className="mt-4 flex gap-3">
                                <div className="flex h-36 flex-col justify-between text-right font-mono text-[10px] text-slate-400">
                                  <span>
                                    {formatCurrency(
                                      maxAgingVal,
                                      "ZAR"
                                    ).replace(/\.00$/, "")}
                                  </span>
                                  <span>
                                    {formatCurrency(
                                      maxAgingVal * 0.5,
                                      "ZAR"
                                    ).replace(/\.00$/, "")}
                                  </span>
                                  <span>R 0</span>
                                </div>
                                <div className="flex-1">
                                  <div className="flex h-36 items-end justify-around gap-3 border-b border-slate-200 px-2">
                                    {aging.map((bucket) => {
                                      const h =
                                        bucket.amount > 0
                                          ? Math.max(
                                              8,
                                              Math.round(
                                                (bucket.amount / maxAgingVal) *
                                                  100
                                              )
                                            )
                                          : 3;
                                      return (
                                        <div
                                          key={bucket.key}
                                          className="flex flex-1 h-full items-end justify-center"
                                          title={`${bucket.label}: ${formatCurrency(
                                            bucket.amount,
                                            "ZAR"
                                          )}`}
                                        >
                                          <div
                                            className="w-7 rounded-t-md bg-emerald-500 transition-all duration-500"
                                            style={{ height: `${h}%` }}
                                          />
                                        </div>
                                      );
                                    })}
                                  </div>
                                  <div className="mt-1.5 flex justify-around gap-3 px-2 text-center">
                                    {aging.map((bucket) => (
                                      <span
                                        key={bucket.key}
                                        className="flex-1 text-[10px] text-slate-500"
                                      >
                                        {bucket.short}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div className="mt-4 divide-y divide-slate-100 border-t border-slate-200 pt-2">
                              {aging.map((bucket) => (
                                <button
                                  key={bucket.key}
                                  type="button"
                                  onClick={() => selectSection("invoices")}
                                  className="flex w-full items-center justify-between py-2 text-left text-xs transition hover:bg-slate-50 px-1 rounded"
                                >
                                  <span className="font-semibold text-slate-800">
                                    {bucket.label}
                                  </span>
                                  <span className="flex items-center gap-2 text-[11px] text-slate-500">
                                    <span>
                                      {bucket.count} invoice
                                      {bucket.count === 1 ? "" : "s"}
                                    </span>
                                    <span className="font-mono font-bold text-slate-900">
                                      {formatCurrency(bucket.amount, "ZAR")}
                                    </span>
                                    <ArrowRight className="h-3 w-3 text-slate-400" />
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* SECTION: AUTOMATION & CALENDAR TRACKER */}
                  {section === "automation" && (() => {
                    const baseDate = nowMs > 0 ? new Date(nowMs) : null;
                    const viewDate = baseDate
                      ? new Date(
                          baseDate.getFullYear(),
                          baseDate.getMonth() + calMonthOffset,
                          1
                        )
                      : null;
                    const year = viewDate?.getFullYear() ?? 2026;
                    const monthIdx = viewDate?.getMonth() ?? 0;
                    const monthLabel = viewDate
                      ? viewDate.toLocaleString("en-US", {
                          month: "long",
                          year: "numeric",
                        })
                      : "Calendar";
                    const daysInMonth = viewDate
                      ? new Date(year, monthIdx + 1, 0).getDate()
                      : 30;
                    const firstWeekday = viewDate
                      ? (new Date(year, monthIdx, 1).getDay() + 6) % 7
                      : 0; // Monday = 0
                    const todayIso = baseDate
                      ? `${baseDate.getFullYear()}-${String(
                          baseDate.getMonth() + 1
                        ).padStart(2, "0")}-${String(
                          baseDate.getDate()
                        ).padStart(2, "0")}`
                      : "";

                    const trackedAll = nonQuotes.filter(
                      (i) => i.status !== "DRAFT"
                    );
                    const trackedActive = trackedAll.filter(
                      (i) => i.status === "SENT" || i.status === "OVERDUE"
                    );
                    const autoRemindOnCount = trackedActive.filter(
                      (i) => i.autoRemind
                    ).length;

                    const getInvoiceDateKey = (inv: DashboardInvoice) =>
                      (
                        inv.dueDate ||
                        inv.sentAt?.slice(0, 10) ||
                        inv.updatedAt?.slice(0, 10) ||
                        ""
                      ).slice(0, 10);

                    const byDate = trackedAll.reduce<
                      Record<string, DashboardInvoice[]>
                    >((acc, inv) => {
                      const key = getInvoiceDateKey(inv);
                      if (!key) return acc;
                      acc[key] = [...(acc[key] ?? []), inv];
                      return acc;
                    }, {});

                    const scheduleList = (
                      calFilter === "active" ? trackedActive : trackedAll
                    )
                      .filter((inv) =>
                        selectedCalDate
                          ? getInvoiceDateKey(inv) === selectedCalDate
                          : true
                      )
                      .sort((a, b) =>
                        getInvoiceDateKey(a).localeCompare(getInvoiceDateKey(b))
                      );

                    return (
                      <div className="space-y-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <h1 className="text-xl font-bold text-slate-900">
                              Automation &amp; Due-Date Calendar
                            </h1>
                            <p className="mt-0.5 text-xs text-slate-500">
                              See every tracked invoice, when it was sent, when
                              it&apos;s due, and when automated email reminders
                              go out.
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-[11px] font-bold text-[#0369a1]">
                            <Zap className="h-3.5 w-3.5" />
                            <span>Daily Check: 09:00 SAST</span>
                          </span>
                        </div>

                        {/* Quote Approval Preference Setting */}
                        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-wrap items-center justify-between gap-4">
                          <div>
                            <p className="text-xs font-bold text-slate-900">
                              When a client approves a Quotation (Pro)
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              {profile?.autoConvertApprovedQuotes !== false
                                ? "Automatically create & email the Invoice immediately after client approval."
                                : "Notify you first so you can review and convert to an Invoice manually."}
                            </p>
                          </div>
                          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-[11px] font-semibold">
                            <button
                              type="button"
                              disabled={savingProfile}
                              onClick={() =>
                                handleToggleAutoConvertQuotes(true)
                              }
                              className={`rounded-lg px-3 py-1.5 transition ${
                                profile?.autoConvertApprovedQuotes !== false
                                  ? "bg-[#0284c7] text-white shadow-xs"
                                  : "text-slate-600 hover:text-slate-900"
                              }`}
                            >
                              Auto-Send Invoice
                            </button>
                            <button
                              type="button"
                              disabled={savingProfile}
                              onClick={() =>
                                handleToggleAutoConvertQuotes(false)
                              }
                              className={`rounded-lg px-3 py-1.5 transition ${
                                profile?.autoConvertApprovedQuotes === false
                                  ? "bg-slate-900 text-white shadow-xs"
                                  : "text-slate-600 hover:text-slate-900"
                              }`}
                            >
                              Notify Me First
                            </button>
                          </div>
                        </div>

                        {/* Top 3 Control KPIs */}
                        <div className="grid gap-4 sm:grid-cols-3">
                          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                            <p className="text-xs font-medium text-slate-500">
                              Active Invoices Tracked
                            </p>
                            <p className="mt-1 font-mono text-2xl font-extrabold text-slate-900">
                              {trackedActive.length}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              {pendingList.length} pending &middot;{" "}
                              {overdueList.length} overdue
                            </p>
                          </div>

                          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                            <p className="text-xs font-medium text-slate-500">
                              Auto-Remind Enabled
                            </p>
                            <p className="mt-1 font-mono text-2xl font-extrabold text-[#065f46]">
                              {autoRemindOnCount}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              Up to 3 follow-ups (3+ days apart)
                            </p>
                          </div>

                          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                            <p className="text-xs font-medium text-slate-500">
                              Settled &amp; Stopped
                            </p>
                            <p className="mt-1 font-mono text-2xl font-extrabold text-[#0284c7]">
                              {paidList.length}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              Reminders automatically stop when paid
                            </p>
                          </div>
                        </div>

                        {/* Calendar + Tracked Schedule */}
                        <div className="grid gap-5 lg:grid-cols-12">
                          {/* Monthly Calendar */}
                          <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <Calendar className="h-4 w-4 text-[#0284c7]" />
                                <h2 className="text-sm font-bold text-slate-900">
                                  {monthLabel}
                                </h2>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCalMonthOffset((o) => o - 1)
                                  }
                                  className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                                  aria-label="Previous month"
                                >
                                  <ChevronLeft className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCalMonthOffset(0);
                                    setSelectedCalDate(null);
                                  }}
                                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                  Today
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCalMonthOffset((o) => o + 1)
                                  }
                                  className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                                  aria-label="Next month"
                                >
                                  <ChevronRight className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase tracking-wider text-slate-400">
                              <span>Mon</span>
                              <span>Tue</span>
                              <span>Wed</span>
                              <span>Thu</span>
                              <span>Fri</span>
                              <span>Sat</span>
                              <span>Sun</span>
                            </div>

                            <div className="grid grid-cols-7 gap-1.5">
                              {Array.from({ length: firstWeekday }).map(
                                (_, idx) => (
                                  <div
                                    key={`empty-${idx}`}
                                    className="h-14 rounded-xl bg-slate-50/40"
                                  />
                                )
                              )}
                              {Array.from({ length: daysInMonth }).map(
                                (_, idx) => {
                                  const dayNum = idx + 1;
                                  const iso = `${year}-${String(
                                    monthIdx + 1
                                  ).padStart(2, "0")}-${String(dayNum).padStart(
                                    2,
                                    "0"
                                  )}`;
                                  const dayInvoices = byDate[iso] ?? [];
                                  const isSelected = selectedCalDate === iso;
                                  const isToday = iso === todayIso;
                                  const hasOverdue = dayInvoices.some(
                                    (d) => d.status === "OVERDUE"
                                  );
                                  const hasPending = dayInvoices.some(
                                    (d) => d.status === "SENT"
                                  );
                                  const hasPaid = dayInvoices.some(
                                    (d) => d.status === "PAID"
                                  );

                                  return (
                                    <button
                                      key={iso}
                                      type="button"
                                      onClick={() =>
                                        setSelectedCalDate((prev) =>
                                          prev === iso ? null : iso
                                        )
                                      }
                                      className={`flex h-14 flex-col items-start justify-between rounded-xl border p-1.5 text-left transition ${
                                        isSelected
                                          ? "border-[#0284c7] bg-sky-50/70 ring-1 ring-[#0284c7]"
                                          : isToday
                                          ? "border-slate-400 bg-slate-50"
                                          : "border-slate-200 bg-white hover:bg-slate-50"
                                      }`}
                                    >
                                      <span
                                        className={`font-mono text-[11px] font-bold ${
                                          isToday
                                            ? "text-[#0284c7]"
                                            : "text-slate-700"
                                        }`}
                                      >
                                        {dayNum}
                                      </span>
                                      {dayInvoices.length > 0 && (
                                        <div className="flex w-full items-center justify-between gap-1">
                                          <div className="flex items-center gap-0.5">
                                            {hasOverdue && (
                                              <span className="h-2 w-2 rounded-full bg-rose-500" />
                                            )}
                                            {hasPending && (
                                              <span className="h-2 w-2 rounded-full bg-[#0284c7]" />
                                            )}
                                            {hasPaid && (
                                              <span className="h-2 w-2 rounded-full bg-emerald-500" />
                                            )}
                                          </div>
                                          <span className="font-mono text-[9px] font-bold text-slate-500">
                                            {dayInvoices.length}
                                          </span>
                                        </div>
                                      )}
                                    </button>
                                  );
                                }
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                              <span className="inline-flex items-center gap-1.5">
                                <span className="h-2 w-2 rounded-full bg-[#0284c7]" />
                                Due / Pending
                              </span>
                              <span className="inline-flex items-center gap-1.5">
                                <span className="h-2 w-2 rounded-full bg-rose-500" />
                                Overdue
                              </span>
                              <span className="inline-flex items-center gap-1.5">
                                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                                Paid
                              </span>
                            </div>
                          </div>

                          {/* Tracked Invoice Schedule */}
                          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between space-y-4">
                            <div className="space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <h2 className="text-sm font-bold text-slate-900">
                                  {selectedCalDate
                                    ? `Due ${formatDisplayDate(selectedCalDate)}`
                                    : "Tracked Email Schedule"}
                                </h2>
                                <div className="flex items-center gap-1.5">
                                  {selectedCalDate && (
                                    <button
                                      type="button"
                                      onClick={() => setSelectedCalDate(null)}
                                      className="rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-700 hover:bg-slate-200"
                                    >
                                      Show all
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setCalFilter((f) =>
                                        f === "active" ? "all" : "active"
                                      )
                                    }
                                    className="rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-semibold text-slate-600 hover:bg-slate-50"
                                  >
                                    {calFilter === "active"
                                      ? "Active only"
                                      : "All invoices"}
                                  </button>
                                </div>
                              </div>

                              {scheduleList.length === 0 ? (
                                <p className="py-8 text-center text-xs text-slate-500">
                                  {selectedCalDate
                                    ? "No invoices due on this date."
                                    : "No tracked invoices yet. Send an invoice from the workspace to monitor it here."}
                                </p>
                              ) : (
                                <div className="divide-y divide-slate-100 max-h-[380px] overflow-y-auto pr-1">
                                  {scheduleList.map((inv) => (
                                    <div
                                      key={inv.id}
                                      className="py-3 space-y-2 text-xs"
                                    >
                                      <div className="flex items-start justify-between gap-2">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            openInvoiceDetail(inv.id)
                                          }
                                          className="text-left"
                                        >
                                          <div className="flex items-center gap-1.5">
                                            <span className="font-mono font-bold text-[#0369a1] hover:underline">
                                              #{inv.documentNumber}
                                            </span>
                                            <span
                                              className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ring-1 ${STATUS_BADGE[inv.status]}`}
                                            >
                                              {inv.status}
                                            </span>
                                          </div>
                                          <p className="mt-0.5 font-medium text-slate-800">
                                            {inv.clientName || "Unnamed Client"}
                                          </p>
                                        </button>
                                        <span className="font-mono font-bold text-slate-900">
                                          {formatCurrency(
                                            inv.total,
                                            inv.currency
                                          )}
                                        </span>
                                      </div>

                                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                                        <span>
                                          Sent:{" "}
                                          {inv.sentAt
                                            ? formatDisplayDate(
                                                inv.sentAt.slice(0, 10)
                                              )
                                            : "—"}{" "}
                                          &bull; Due:{" "}
                                          {inv.dueDate
                                            ? formatDisplayDate(inv.dueDate)
                                            : "—"}
                                        </span>
                                        <span>
                                          {inv.status === "PAID"
                                            ? "Settled • Stopped"
                                            : `${inv.reminderCount}/3 emails sent`}
                                        </span>
                                      </div>

                                      {inv.status !== "PAID" && (
                                        <div className="flex items-center justify-between gap-2 pt-0.5">
                                          <button
                                            type="button"
                                            disabled={busyId === inv.id}
                                            onClick={() =>
                                              handleStatusUpdate(inv.id, {
                                                autoRemind: !inv.autoRemind,
                                              })
                                            }
                                            className={`rounded-lg px-2.5 py-1 text-[10px] font-bold transition ${
                                              inv.autoRemind
                                                ? "bg-emerald-50 text-[#065f46] border border-emerald-200"
                                                : "bg-slate-100 text-slate-600 border border-slate-200"
                                            }`}
                                          >
                                            {inv.autoRemind
                                              ? "Auto-Remind: ON"
                                              : "Auto-Remind: OFF"}
                                          </button>
                                          <button
                                            type="button"
                                            disabled={busyId === inv.id}
                                            onClick={() => handleRemind(inv.id)}
                                            className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[10px] font-bold text-[#0369a1] hover:bg-sky-100"
                                          >
                                            <BellRing className="h-3 w-3" />
                                            <span>Notify Now</span>
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* SECTION: PAYMENTS */}
                  {section === "payments" && (
                    <div className="space-y-4 max-w-2xl">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h1 className="text-xl font-bold text-slate-900">
                            Payments &amp; EFT Settings
                          </h1>
                          <p className="mt-1 text-xs text-slate-500">
                            Your banking, PayShap, and custom payment link
                            domain—automatically applied to new invoices.
                          </p>
                        </div>
                        {!editingPayments && (
                          <button
                            type="button"
                            onClick={() => setEditingPayments(true)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 shadow-xs transition hover:bg-slate-50"
                          >
                            <Pencil className="h-3.5 w-3.5 text-[#0284c7]" />
                            <span>Edit Settings</span>
                          </button>
                        )}
                      </div>

                      {!editingPayments ? (
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                          <div className="grid gap-4 sm:grid-cols-2 text-xs">
                            <div>
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                Bank Name
                              </p>
                              <p className="mt-1 font-semibold text-slate-900">
                                {profile?.bankName || "Not set"}
                              </p>
                            </div>
                            <div>
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                Account Holder
                              </p>
                              <p className="mt-1 font-semibold text-slate-900">
                                {profile?.accountHolder || "Not set"}
                              </p>
                            </div>
                            <div>
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                Account Number
                              </p>
                              <p className="mt-1 font-mono font-semibold text-slate-900">
                                {profile?.accountNumber || "Not set"}
                              </p>
                            </div>
                            <div>
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                Branch Code
                              </p>
                              <p className="mt-1 font-mono font-semibold text-slate-900">
                                {profile?.branchCode || "Not set"}
                              </p>
                            </div>
                            <div>
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                PayShap ID / Cellphone
                              </p>
                              <p className="mt-1 font-mono font-semibold text-slate-900">
                                {profile?.payShapId || "Not set"}
                              </p>
                            </div>
                            <div>
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                Custom Payment Domain (Pro)
                              </p>
                              <p className="mt-1 font-mono font-semibold text-slate-900">
                                {profile?.customDomain || "Default (robqtech.co.za)"}
                              </p>
                              {profile?.customDomain && (
                                <a
                                  href="https://robqtech.co.za/ticket"
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 hover:underline"
                                >
                                  <span>
                                    Requires Support Setup (DNS &amp; SSL) &rarr;
                                  </span>
                                </a>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 text-xs">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                              <CheckCircle2
                                className={`h-3.5 w-3.5 ${
                                  profile?.showEftDetails !== false
                                    ? "text-emerald-600"
                                    : "text-slate-400"
                                }`}
                              />
                              <span>
                                {profile?.showEftDetails !== false
                                  ? "EFT & PayShap shown on invoices"
                                  : "EFT & PayShap hidden on invoices"}
                              </span>
                            </span>
                            <Link
                              href="/app"
                              className="inline-flex items-center gap-1 font-semibold text-[#0284c7] hover:underline"
                            >
                              <span>Edit full business profile &amp; logo</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        </div>
                      ) : (
                        <form
                          onSubmit={handleSavePayments}
                          className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4"
                        >
                        <div className="grid gap-4 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-slate-700">
                              Bank Name
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. First National Bank (FNB)"
                              value={bankForm.bankName}
                              onChange={(e) =>
                                setBankForm((f) => ({
                                  ...f,
                                  bankName: e.target.value,
                                }))
                              }
                              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-[#0284c7] focus:bg-white focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-slate-700">
                              Account Holder
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. RobQTech Solutions (Pty) Ltd"
                              value={bankForm.accountHolder}
                              onChange={(e) =>
                                setBankForm((f) => ({
                                  ...f,
                                  accountHolder: e.target.value,
                                }))
                              }
                              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-[#0284c7] focus:bg-white focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-slate-700">
                              Account Number
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. 62819402811"
                              value={bankForm.accountNumber}
                              onChange={(e) =>
                                setBankForm((f) => ({
                                  ...f,
                                  accountNumber: e.target.value,
                                }))
                              }
                              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-[#0284c7] focus:bg-white focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-slate-700">
                              Branch Code
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. 250655"
                              value={bankForm.branchCode}
                              onChange={(e) =>
                                setBankForm((f) => ({
                                  ...f,
                                  branchCode: e.target.value,
                                }))
                              }
                              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-[#0284c7] focus:bg-white focus:outline-none"
                            />
                          </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-slate-700">
                              PayShap ID / Cellphone
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. 0821234567@fnb"
                              value={bankForm.payShapId}
                              onChange={(e) =>
                                setBankForm((f) => ({
                                  ...f,
                                  payShapId: e.target.value,
                                }))
                              }
                              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-[#0284c7] focus:bg-white focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-slate-700">
                              Custom Payment Domain (Pro)
                            </label>
                            {entitlements?.plan === "PRO" ? (
                              <>
                                <input
                                  type="text"
                                  placeholder="e.g. pay.yourbusiness.co.za"
                                  value={bankForm.customDomain}
                                  onChange={(e) =>
                                    setBankForm((f) => ({
                                      ...f,
                                      customDomain: e.target.value,
                                    }))
                                  }
                                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-[#0284c7] focus:bg-white focus:outline-none"
                                />
                                <p className="mt-1 text-[11px] text-slate-500">
                                  Requires Support Setup —{" "}
                                  <a
                                    href="https://robqtech.co.za/ticket"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="font-semibold text-[#0284c7] hover:underline"
                                  >
                                    open a ticket
                                  </a>{" "}
                                  so our team configures your DNS &amp; SSL.
                                </p>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setProModalFeature("UPGRADE_CTA")}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                              >
                                <Sparkles className="h-3.5 w-3.5" />
                                <span>Upgrade to Pro for Custom Domain</span>
                              </button>
                            )}
                          </div>
                        </div>

                        <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={bankForm.showEftDetails}
                            onChange={(e) =>
                              setBankForm((f) => ({
                                ...f,
                                showEftDetails: e.target.checked,
                              }))
                            }
                            className="h-4 w-4 rounded border-slate-300 text-[#0284c7]"
                          />
                          <span>
                            Show EFT &amp; PayShap details on generated invoices
                          </span>
                        </label>

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
                          <Link
                            href="/app"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0284c7] hover:underline"
                          >
                            <span>Edit full business profile &amp; logo</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={cancelEditPayments}
                              disabled={savingProfile}
                              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              disabled={savingProfile}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0284c7] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#0369a1] disabled:opacity-60"
                            >
                              {savingProfile && (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              )}
                              <span>
                                {savingProfile
                                  ? "Saving..."
                                  : "Save Banking & EFT Settings"}
                              </span>
                            </button>
                          </div>
                        </div>
                      </form>
                      )}
                    </div>
                  )}

                  {/* SECTION: DEVELOPER (API KEYS + ASK ROBQTECH TEAM) */}
                  {section === "developer" && (
                    <div className="space-y-4">
                      <h1 className="text-xl font-bold text-slate-900">
                        Developer &amp; External Platform API
                      </h1>
                      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                        <p className="text-xs text-slate-600">
                          Connect another RobQTech platform, CRM, or automation
                          using{" "}
                          <code className="rounded bg-slate-100 px-1">
                            Authorization: Bearer rqt_live_...
                          </code>
                          .
                        </p>

                        {entitlements?.canSendToClient ? (
                          <>
                            <form
                              onSubmit={handleCreateKey}
                              className="flex gap-2"
                            >
                              <input
                                type="text"
                                placeholder="Key label (e.g. RobQTech Client Portal)"
                                value={newKeyName}
                                onChange={(e) => setNewKeyName(e.target.value)}
                                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs"
                              />
                              <button
                                type="submit"
                                className="inline-flex items-center gap-1 rounded-xl bg-[#0f172a] px-4 py-2 text-xs font-bold text-white hover:bg-[#0284c7]"
                              >
                                <KeyRound className="h-3.5 w-3.5" />
                                <span>Generate Key</span>
                              </button>
                            </form>

                            {newKeyValue && (
                              <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs">
                                <span className="truncate font-mono text-slate-900">
                                  {newKeyValue}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText(newKeyValue);
                                    showToast("API key copied!");
                                  }}
                                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 py-1 font-semibold ring-1 ring-slate-200"
                                >
                                  <Copy className="h-3.5 w-3.5" />
                                  <span>Copy</span>
                                </button>
                              </div>
                            )}

                            {keys.length > 0 && (
                              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                                {keys.map((k) => (
                                  <div
                                    key={k.id}
                                    className="flex items-center justify-between px-3.5 py-2.5 text-xs"
                                  >
                                    <span>
                                      <strong>{k.name}</strong>{" "}
                                      <code className="ml-2 text-slate-500">
                                        {k.keyPrefix}
                                      </code>
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleRevokeKey(k.id)}
                                      className="text-rose-500 hover:text-rose-700"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setProModalFeature("SEND_TO_CLIENT")}
                            className="rounded-xl bg-[#065f46] px-4 py-2 text-xs font-bold text-white"
                          >
                            Upgrade to Pro for API Keys
                          </button>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50/70 px-4 py-3 text-xs">
                          <span className="text-slate-700">
                            Need help integrating your CRM, portal, or website?
                          </span>
                          <a
                            href="https://robqtech.co.za/ticket"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0284c7] px-3 py-1.5 font-bold text-white hover:bg-[#0369a1]"
                          >
                            <LifeBuoy className="h-3.5 w-3.5" />
                            <span>Ask RobQTech Team for Help</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SECTION: ACCOUNT & PLAN */}
                  {section === "account" && (
                    <div className="space-y-4">
                      <h1 className="text-xl font-bold text-slate-900">
                        Account &amp; Plan
                      </h1>

                      {cancelNotice && (
                        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs font-medium text-[#065f46]">
                          {cancelNotice}
                        </div>
                      )}

                      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 text-xs">
                        {entitlements?.isAdmin ? (
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-bold text-slate-900">
                                  Current Plan: PLATFORM OWNER (PRO)
                                </p>
                                <span className="rounded-full bg-[#0b1120] px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                                  Owner &bull; Unlimited Access
                                </span>
                              </div>
                              <p className="text-slate-600">
                                Full Pro features enabled permanently with no
                                subscription or billing required.
                              </p>
                              <p className="text-slate-500">
                                Cloud-saved invoices:{" "}
                                {entitlements?.savedInvoiceCount ?? 0}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => selectSection("admin")}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b1120] px-4 py-2 font-bold text-white hover:bg-slate-800"
                            >
                              <ShieldCheck className="h-3.5 w-3.5" />
                              <span>Open Admin Payment Tracker</span>
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-bold text-slate-900">
                                  Current Plan:{" "}
                                  {entitlements?.isTrialing
                                    ? `PRO TRIAL (${entitlements.trialDaysLeft}d left)`
                                    : entitlements?.plan ?? "FREE"}
                                </p>
                                {entitlements?.subscriptionStatus ===
                                  "canceled" && (
                                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                                    Cancelled &bull; No future billing
                                  </span>
                                )}
                                {entitlements?.subscriptionStatus ===
                                  "expired" && (
                                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                                    Trial Expired
                                  </span>
                                )}
                                {entitlements?.subscriptionStatus ===
                                  "active" &&
                                  entitlements?.plan !== "FREE" && (
                                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#065f46]">
                                      Active
                                    </span>
                                  )}
                              </div>
                              {entitlements?.subscriptionStatus === "active" &&
                                entitlements.currentPeriodEnd && (
                                  <p className="text-slate-600">
                                    Valid until{" "}
                                    <strong>
                                      {formatDisplayDate(
                                        entitlements.currentPeriodEnd.slice(
                                          0,
                                          10
                                        )
                                      )}
                                    </strong>
                                  </p>
                                )}
                              {entitlements?.isTrialing &&
                                entitlements.trialEndsAt && (
                                  <p className="text-slate-600">
                                    Trial ends on{" "}
                                    <strong>
                                      {formatDisplayDate(
                                        entitlements.trialEndsAt.slice(0, 10)
                                      )}
                                    </strong>{" "}
                                    &bull; We&apos;ll email you a reminder
                                    before billing.
                                  </p>
                                )}
                              <p className="text-slate-500">
                                Cloud-saved invoices:{" "}
                                {entitlements?.savedInvoiceCount ?? 0}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              {(entitlements?.plan !== "FREE" ||
                                entitlements?.isTrialing) && (
                                <button
                                  type="button"
                                  onClick={() => setShowCancelConfirm(true)}
                                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 font-semibold text-rose-700 transition hover:bg-rose-100"
                                >
                                  Cancel Anytime
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setProModalFeature("UPGRADE_CTA")}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-[#065f46] px-4 py-2 font-bold text-white hover:bg-[#047857]"
                              >
                                <Sparkles className="h-3.5 w-3.5" />
                                <span>
                                  {entitlements?.subscriptionStatus ===
                                    "active" && entitlements?.plan !== "FREE"
                                    ? "Manage Plan"
                                    : entitlements?.isTrialing
                                      ? "Manage Trial / Upgrade"
                                      : entitlements?.hasUsedTrial
                                        ? "Upgrade Plan"
                                        : "Start 7-Day Free Trial"}
                                </span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      {!entitlements?.isAdmin && (
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="space-y-1">
                            <p className="font-bold text-slate-900">
                              Upgrade via PayShap / Instant EFT
                            </p>
                            <p className="text-slate-500">
                              Pay using PayShap (0746543765@fnb) or EFT with
                              your reference code below, then click submit so
                              RobQTech activates your plan.
                            </p>
                          </div>
                          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-[11px] font-semibold">
                            <button
                              type="button"
                              onClick={() => setEftPlan("STANDARD")}
                              className={`rounded-lg px-3 py-1 transition ${
                                eftPlan === "STANDARD"
                                  ? "bg-[#0284c7] text-white shadow-xs"
                                  : "text-slate-600"
                              }`}
                            >
                              Standard (R29.99)
                            </button>
                            <button
                              type="button"
                              onClick={() => setEftPlan("PRO")}
                              className={`rounded-lg px-3 py-1 transition ${
                                eftPlan === "PRO"
                                  ? "bg-[#1a73e8] text-white shadow-xs"
                                  : "text-slate-600"
                              }`}
                            >
                              Pro (R89.99)
                            </button>
                          </div>
                        </div>

                        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs text-slate-700 space-y-2">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[11px]">
                            <p>
                              <strong className="font-sans text-slate-500">
                                PayShap Account:
                              </strong>{" "}
                              RobQTech Solutions
                            </p>
                            <p>
                              <strong className="font-sans text-slate-500">
                                PayShap ID:
                              </strong>{" "}
                              <span className="font-bold text-slate-900">
                                0746543765@fnb
                              </span>
                            </p>
                            <p>
                              <strong className="font-sans text-slate-500">
                                Amount:
                              </strong>{" "}
                              <span className="font-bold text-slate-900">
                                {eftPlan === "STANDARD" ? "R29.99" : "R89.99"}
                              </span>
                            </p>
                            <p className="flex items-center gap-1.5">
                              <strong className="font-sans text-slate-500">
                                Your Reference:
                              </strong>{" "}
                              <span className="font-bold text-[#1a73e8]">
                                {eftReferenceCode ||
                                  `ROQ-${eftPlan === "STANDARD" ? "STD" : "PRO"}-${(entitlements?.userId ?? "USER").slice(-6).toUpperCase()}`}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const ref =
                                    eftReferenceCode ||
                                    `ROQ-${eftPlan === "STANDARD" ? "STD" : "PRO"}-${(entitlements?.userId ?? "USER").slice(-6).toUpperCase()}`;
                                  navigator.clipboard.writeText(ref);
                                  showToast(`Copied reference ${ref}`);
                                }}
                                className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-sans font-semibold text-slate-600 hover:bg-slate-100"
                              >
                                Copy
                              </button>
                            </p>
                          </div>
                          <p className="font-sans text-[11px] text-slate-500">
                            Need immediate activation or help after paying?
                            WhatsApp or call{" "}
                            <a
                              href={`https://wa.me/27791740427?text=${encodeURIComponent(
                                `Hi RobQTech, I just paid via PayShap for ${eftPlan} (${eftPlan === "STANDARD" ? "R29.99" : "R89.99"}). My reference is ${
                                  eftReferenceCode ||
                                  `ROQ-${eftPlan === "STANDARD" ? "STD" : "PRO"}-${(entitlements?.userId ?? "USER").slice(-6).toUpperCase()}`
                                }.`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-bold text-[#065f46] hover:underline"
                            >
                              <MessageCircle className="h-3 w-3" />
                              +27 79 174 0427
                            </a>
                          </p>
                        </div>

                        {eftSentMsg && (
                          <p className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-[11px] font-semibold text-[#065f46]">
                            {eftSentMsg}
                          </p>
                        )}

                        {eftErrorMsg && (
                          <p className="rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-2 text-[11px] font-semibold text-rose-700">
                            {eftErrorMsg}
                          </p>
                        )}

                        {!eftPendingRequest && eftRejectedRequest && (
                          <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-3.5 text-xs text-rose-950 space-y-1.5">
                            <p className="font-bold text-rose-800">
                              Previous Payment Could Not Be Verified (
                              {eftRejectedRequest.referenceCode})
                            </p>
                            {eftRejectedRequest.rejectionReason && (
                              <p className="text-[11px] text-rose-900">
                                <strong>Admin Note:</strong>{" "}
                                {eftRejectedRequest.rejectionReason}
                              </p>
                            )}
                            <p className="text-[11px] text-rose-800">
                              Please WhatsApp your proof of payment or call{" "}
                              <a
                                href={`https://wa.me/27791740427?text=${encodeURIComponent(
                                  `Hi RobQTech, my PayShap submission (${eftRejectedRequest.referenceCode}) was not verified. Here is my proof of payment.`
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-bold underline"
                              >
                                +27 79 174 0427
                              </a>
                              , or submit a new payment reference below.
                            </p>
                          </div>
                        )}

                        {eftPendingRequest ? (
                          <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-950 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-bold">
                                Payment Pending Verification (
                                {eftPendingRequest.plan} &bull; R
                                {eftPendingRequest.amountZar.toFixed(2)})
                              </span>
                              <span className="rounded-full bg-amber-200/80 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-900">
                                Pending Review
                              </span>
                            </div>
                            <p className="text-[11px] text-amber-900">
                              System Ref:{" "}
                              <strong>{eftPendingRequest.referenceCode}</strong>{" "}
                              &bull; Submitted Bank Proof:{" "}
                              <strong>{eftPendingRequest.bankProofRef}</strong>
                            </p>
                            <p className="text-[11px] text-amber-900">
                              For immediate activation if email takes time,
                              WhatsApp your POP or call:{" "}
                              <a
                                href={`https://wa.me/27791740427?text=${encodeURIComponent(
                                  `Hi RobQTech, please verify my PayShap payment for ${eftPendingRequest.plan}. System Ref: ${eftPendingRequest.referenceCode}, Bank Ref: ${eftPendingRequest.bankProofRef}.`
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-bold text-[#065f46] underline"
                              >
                                +27 79 174 0427 &rarr;
                              </a>
                            </p>
                          </div>
                        ) : (
                          <form
                            onSubmit={handleSubmitEftUpgrade}
                            className="flex flex-wrap items-center gap-2"
                          >
                            <input
                              type="text"
                              required
                              placeholder="Payment reference used (auto-filled, or enter bank ref) *"
                              value={eftRef}
                              onChange={(e) => {
                                setEftRef(e.target.value);
                                if (eftErrorMsg) setEftErrorMsg(null);
                              }}
                              className="flex-1 min-w-[200px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs font-semibold text-slate-900 focus:border-[#0284c7] focus:bg-white focus:outline-none"
                            />
                            <button
                              type="submit"
                              disabled={eftSubmitting}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f172a] px-4 py-2 font-bold text-white transition hover:bg-[#0284c7] disabled:opacity-60"
                            >
                              {eftSubmitting && (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              )}
                              <span>
                                {eftSubmitting
                                  ? "Submitting..."
                                  : `I've Paid (${eftPlan === "STANDARD" ? "R29.99" : "R89.99"}) — Activate`}
                              </span>
                            </button>
                          </form>
                        )}
                      </div>
                      )}

                      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-4">
                          <div className="flex items-center gap-3.5">
                            {entitlements?.plan === "PRO" &&
                            profile?.logoDataUrl ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={profile.logoDataUrl}
                                alt="Business logo"
                                className="h-14 w-14 rounded-xl border border-slate-200 bg-white object-contain p-1"
                              />
                            ) : (
                              <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-slate-400">
                                <ImagePlus className="h-5 w-5" />
                              </div>
                            )}
                            <div>
                              <p className="font-bold text-slate-900">
                                Business Logo
                              </p>
                              <p className="mt-0.5 text-slate-500">
                                {entitlements?.plan !== "PRO" &&
                                profile?.logoDataUrl
                                  ? "Your saved logo is paused on Free/Standard — upgrade to Pro to restore it on all PDFs."
                                  : "Appears on all your A4 Quotations, Tax Invoices & PDFs."}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {entitlements?.plan === "PRO" ? (
                              <>
                                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0284c7] px-3.5 py-2 font-bold text-white transition hover:bg-[#0369a1]">
                                  <ImagePlus className="h-3.5 w-3.5" />
                                  <span>
                                    {profile?.logoDataUrl
                                      ? "Change Logo"
                                      : "Upload Logo"}
                                  </span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    disabled={savingProfile}
                                    onChange={handleDashboardLogoUpload}
                                    className="hidden"
                                  />
                                </label>
                                {profile?.logoDataUrl && (
                                  <button
                                    type="button"
                                    disabled={savingProfile}
                                    onClick={() =>
                                      handleSaveDashboardLogo(null)
                                    }
                                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                                  >
                                    Remove
                                  </button>
                                )}
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setProModalFeature("UPGRADE_CTA")
                                }
                                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1a73e8] px-3.5 py-2 font-bold text-white transition hover:bg-[#1557b0]"
                              >
                                <Sparkles className="h-3.5 w-3.5" />
                                <span>Upgrade to Pro for Logo</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SECTION: ADMIN OVERVIEW (robqtech@gmail.com only) */}
                  {section === "admin" && entitlements?.isAdmin && (
                    <div className="space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h1 className="text-xl font-bold text-slate-900">
                            Admin Overview
                          </h1>
                          <p className="text-xs text-slate-500">
                            Verify PayShap / Instant EFT upgrades and monitor
                            all user plans.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => loadData()}
                          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Refresh Data
                        </button>
                      </div>

                      {adminLoading && !adminData ? (
                        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
                          Loading admin records...
                        </div>
                      ) : (
                        <>
                          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                            <div className="rounded-2xl border border-slate-200 bg-white p-4">
                              <p className="text-[11px] font-semibold uppercase text-slate-500">
                                Estimated MRR
                              </p>
                              <p className="mt-1 text-2xl font-bold text-[#065f46]">
                                R{(adminData?.stats.estimatedMrrZar ?? 0).toFixed(2)}
                              </p>
                            </div>
                            <div className="rounded-2xl border border-slate-200 bg-white p-4">
                              <p className="text-[11px] font-semibold uppercase text-slate-500">
                                PayShap Collected
                              </p>
                              <p className="mt-1 text-2xl font-bold text-[#1a73e8]">
                                R
                                {(
                                  adminData?.stats.collectedPayShapZar ?? 0
                                ).toFixed(2)}
                              </p>
                            </div>
                            <div className="rounded-2xl border border-slate-200 bg-white p-4">
                              <p className="text-[11px] font-semibold uppercase text-slate-500">
                                Active Paid
                              </p>
                              <p className="mt-1 text-2xl font-bold text-slate-900">
                                {adminData?.stats.activePaid ?? 0}
                              </p>
                            </div>
                            <div className="rounded-2xl border border-slate-200 bg-white p-4">
                              <p className="text-[11px] font-semibold uppercase text-slate-500">
                                Pro Trials
                              </p>
                              <p className="mt-1 text-2xl font-bold text-[#0284c7]">
                                {adminData?.stats.activeTrials ?? 0}
                              </p>
                            </div>
                            <div className="rounded-2xl border border-slate-200 bg-white p-4">
                              <p className="text-[11px] font-semibold uppercase text-slate-500">
                                Pending PayShap
                              </p>
                              <p className="mt-1 text-2xl font-bold text-amber-600">
                                {adminData?.stats.pendingRequests ?? 0}
                              </p>
                            </div>
                          </div>

                          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <h2 className="text-sm font-bold text-slate-900">
                                PayShap &amp; Manual Payment Ledger
                              </h2>
                              <div className="flex flex-wrap items-center gap-2">
                                <input
                                  type="text"
                                  placeholder="Search email or ref..."
                                  value={ledgerSearch}
                                  onChange={(e) =>
                                    setLedgerSearch(e.target.value)
                                  }
                                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 focus:border-[#0284c7] focus:bg-white focus:outline-none"
                                />
                                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-[11px] font-semibold">
                                  {(
                                    [
                                      "all",
                                      "pending",
                                      "approved",
                                      "rejected",
                                    ] as const
                                  ).map((st) => (
                                    <button
                                      key={st}
                                      type="button"
                                      onClick={() => setLedgerFilter(st)}
                                      className={`rounded-lg px-2.5 py-1 capitalize transition ${
                                        ledgerFilter === st
                                          ? "bg-white text-slate-900 shadow-xs"
                                          : "text-slate-600"
                                      }`}
                                    >
                                      {st}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>
                            {(() => {
                              const q = ledgerSearch.trim().toLowerCase();
                              const filtered = (adminData?.requests ?? []).filter(
                                (r) => {
                                  if (
                                    ledgerFilter !== "all" &&
                                    r.status !== ledgerFilter
                                  ) {
                                    return false;
                                  }
                                  if (!q) return true;
                                  return (
                                    r.userEmail.toLowerCase().includes(q) ||
                                    r.referenceCode.toLowerCase().includes(q) ||
                                    r.bankProofRef.toLowerCase().includes(q)
                                  );
                                }
                              );
                              if (!filtered.length) {
                                return (
                                  <p className="text-xs text-slate-500">
                                    No matching payment records.
                                  </p>
                                );
                              }
                              return (
                                <div className="space-y-2.5">
                                  {filtered.map((r) => (
                                    <div
                                      key={r.id}
                                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs"
                                    >
                                      <div className="space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                          <span className="font-bold text-slate-900">
                                            {r.userEmail}
                                          </span>
                                          <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-800">
                                            {r.plan} &bull; R
                                            {r.amountZar.toFixed(2)}
                                          </span>
                                          <span
                                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                              r.status === "pending"
                                                ? "bg-amber-100 text-amber-800"
                                                : r.status === "approved"
                                                  ? "bg-emerald-100 text-[#065f46]"
                                                  : "bg-rose-100 text-rose-700"
                                            }`}
                                          >
                                            {r.status}
                                          </span>
                                          <span className="text-[11px] text-slate-500">
                                            {formatDisplayDate(
                                              r.createdAt.slice(0, 10)
                                            )}
                                          </span>
                                        </div>
                                        <p className="font-mono text-[11px] text-slate-600">
                                          System Ref:{" "}
                                          <strong>{r.referenceCode}</strong>{" "}
                                          &bull; Bank Proof:{" "}
                                          <strong>{r.bankProofRef}</strong>
                                        </p>
                                        {r.status === "rejected" &&
                                          r.rejectionReason && (
                                            <p className="text-[11px] text-rose-700">
                                              <strong>Rejection Note:</strong>{" "}
                                              {r.rejectionReason}
                                            </p>
                                          )}
                                      </div>
                                      {r.status === "pending" && (
                                        <div className="flex flex-col items-end gap-2">
                                          <div className="flex items-center gap-2">
                                            <button
                                              type="button"
                                              disabled={adminBusyId === r.id}
                                              onClick={() =>
                                                handleAdminRequestAction(
                                                  r.id,
                                                  "approve"
                                                )
                                              }
                                              className="rounded-xl bg-[#065f46] px-3.5 py-1.5 font-bold text-white hover:bg-[#047857] disabled:opacity-60"
                                            >
                                              Approve &amp; Activate
                                            </button>
                                            <button
                                              type="button"
                                              disabled={adminBusyId === r.id}
                                              onClick={() => {
                                                setRejectTargetId(
                                                  rejectTargetId === r.id
                                                    ? null
                                                    : r.id
                                                );
                                                setRejectReason("");
                                              }}
                                              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                                            >
                                              Reject
                                            </button>
                                          </div>
                                          {rejectTargetId === r.id && (
                                            <div className="w-full max-w-sm rounded-xl border border-rose-200 bg-white p-3 space-y-2 shadow-xs">
                                              <p className="text-[11px] font-semibold text-slate-700">
                                                Add rejection note (emailed &amp;
                                                sent to notification bell):
                                              </p>
                                              <div className="flex flex-wrap gap-1">
                                                {[
                                                  "Payment not received in FNB",
                                                  "Wrong amount paid",
                                                  "Reference mismatch",
                                                ].map((preset) => (
                                                  <button
                                                    key={preset}
                                                    type="button"
                                                    onClick={() =>
                                                      setRejectReason(preset)
                                                    }
                                                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-700 hover:bg-slate-100"
                                                  >
                                                    {preset}
                                                  </button>
                                                ))}
                                              </div>
                                              <input
                                                type="text"
                                                placeholder="Custom note for customer..."
                                                value={rejectReason}
                                                onChange={(e) =>
                                                  setRejectReason(
                                                    e.target.value
                                                  )
                                                }
                                                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 focus:border-rose-400 focus:bg-white focus:outline-none"
                                              />
                                              <div className="flex justify-end gap-1.5">
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    setRejectTargetId(null);
                                                    setRejectReason("");
                                                  }}
                                                  className="rounded-lg px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
                                                >
                                                  Cancel
                                                </button>
                                                <button
                                                  type="button"
                                                  disabled={adminBusyId === r.id}
                                                  onClick={() =>
                                                    handleAdminRequestAction(
                                                      r.id,
                                                      "reject",
                                                      rejectReason
                                                    )
                                                  }
                                                  className="rounded-lg bg-rose-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                                                >
                                                  Confirm Reject
                                                </button>
                                              </div>
                                            </div>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              );
                            })()}
                          </div>

                          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                            <h2 className="text-sm font-bold text-slate-900">
                              All Users &amp; Subscriptions
                            </h2>
                            <div className="overflow-x-auto">
                              <table className="w-full text-left text-xs">
                                <thead>
                                  <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500">
                                    <th className="py-2 pr-3">User / Business</th>
                                    <th className="py-2 pr-3">Plan Status</th>
                                    <th className="py-2 pr-3">Docs</th>
                                    <th className="py-2 pr-3">Period End</th>
                                    <th className="py-2">Admin Actions</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {(adminData?.users ?? []).map((u) => (
                                    <tr key={u.userId}>
                                      <td className="py-2.5 pr-3">
                                        <p className="font-semibold text-slate-900">
                                          {u.businessName ||
                                            u.userEmail ||
                                            u.userId}
                                        </p>
                                        {u.userEmail && (
                                          <p className="text-[11px] text-slate-500">
                                            {u.userEmail}
                                          </p>
                                        )}
                                      </td>
                                      <td className="py-2.5 pr-3">
                                        <span
                                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                                            u.effectiveBadge === "OWNER"
                                              ? "bg-[#0b1120] text-white"
                                              : u.effectiveBadge === "PRO" ||
                                                  u.effectiveBadge ===
                                                    "STANDARD"
                                                ? "bg-emerald-100 text-[#065f46]"
                                                : u.effectiveBadge ===
                                                    "PRO TRIAL"
                                                  ? "bg-sky-100 text-[#0284c7]"
                                                  : u.effectiveBadge ===
                                                      "EXPIRED"
                                                    ? "bg-amber-100 text-amber-800"
                                                    : u.effectiveBadge ===
                                                        "CANCELED"
                                                      ? "bg-rose-100 text-rose-700"
                                                      : "bg-slate-100 text-slate-600"
                                          }`}
                                        >
                                          {u.effectiveBadge}
                                        </span>
                                      </td>
                                      <td className="py-2.5 pr-3 font-mono text-slate-700">
                                        {u.invoiceCount}
                                      </td>
                                      <td className="py-2.5 pr-3 text-slate-500">
                                        {u.isOwner
                                          ? "Unlimited"
                                          : u.currentPeriodEnd
                                            ? formatDisplayDate(
                                                u.currentPeriodEnd.slice(0, 10)
                                              )
                                            : "—"}
                                      </td>
                                      <td className="py-2.5">
                                        {u.isOwner ? (
                                          <span className="text-[11px] text-slate-400">
                                            Platform Owner
                                          </span>
                                        ) : (
                                          <div className="flex flex-wrap items-center gap-1.5">
                                            <button
                                              type="button"
                                              disabled={adminBusyId === u.userId}
                                              onClick={() =>
                                                handleAdminUserAction(
                                                  u.userId,
                                                  u.userEmail,
                                                  "grant_pro"
                                                )
                                              }
                                              className="rounded-lg bg-[#065f46] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#047857] disabled:opacity-60"
                                            >
                                              Grant Pro (30d)
                                            </button>
                                            <button
                                              type="button"
                                              disabled={adminBusyId === u.userId}
                                              onClick={() =>
                                                handleAdminUserAction(
                                                  u.userId,
                                                  u.userEmail,
                                                  "grant_standard"
                                                )
                                              }
                                              className="rounded-lg bg-[#0284c7] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#0369a1] disabled:opacity-60"
                                            >
                                              Grant Std (30d)
                                            </button>
                                            {(u.effectiveBadge === "PRO" ||
                                              u.effectiveBadge === "STANDARD" ||
                                              u.effectiveBadge ===
                                                "PRO TRIAL") && (
                                              <button
                                                type="button"
                                                disabled={
                                                  adminBusyId === u.userId
                                                }
                                                onClick={() =>
                                                  handleAdminUserAction(
                                                    u.userId,
                                                    u.userEmail,
                                                    "revoke"
                                                  )
                                                }
                                                className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                                              >
                                                Revoke
                                              </button>
                                            )}
                                          </div>
                                        )}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </main>
      </div>

      <ProModal
        isOpen={proModalFeature !== null}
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

      {showCancelConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-sub-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                  <AlertCircle className="h-5 w-5" />
                </div>
                <div>
                  <h2
                    id="cancel-sub-title"
                    className="text-base font-bold text-slate-900"
                  >
                    Cancel your subscription?
                  </h2>
                  <p className="text-xs text-slate-500">
                    Current plan:{" "}
                    {entitlements?.isTrialing
                      ? `PRO TRIAL (${entitlements.trialDaysLeft}d left)`
                      : entitlements?.plan ?? "PRO"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={cancellingSub}
                onClick={() => setShowCancelConfirm(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close confirmation"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 space-y-1.5">
              <p className="font-semibold text-slate-800">
                What happens when you cancel:
              </p>
              <ul className="list-disc pl-4 space-y-1">
                <li>You will not be billed going forward.</li>
                <li>
                  Your existing saved invoices, clients, and PDFs stay safe.
                </li>
                <li>
                  Automated client emails, overdue follow-ups, custom payment
                  domain, and API keys will pause on the Free tier.
                </li>
              </ul>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={cancellingSub}
                onClick={() => setShowCancelConfirm(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                Keep My Plan
              </button>
              <button
                type="button"
                disabled={cancellingSub}
                onClick={handleConfirmCancel}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-rose-700 disabled:opacity-60"
              >
                {cancellingSub && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                <span>
                  {cancellingSub
                    ? "Cancelling..."
                    : "Yes, Cancel Subscription"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {showExpiredModal &&
        entitlements?.subscriptionStatus === "expired" && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby="trial-expired-title"
          >
            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div>
                    <h2
                      id="trial-expired-title"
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
                    Upgrade anytime via PayShap (Standard R29.99/mo or Pro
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
                <button
                  type="button"
                  onClick={() => {
                    setShowExpiredModal(false);
                    selectSection("account");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#065f46] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#047857]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Upgrade via PayShap</span>
                </button>
              </div>
            </div>
          </div>
        )}
    </div>
  );
}
