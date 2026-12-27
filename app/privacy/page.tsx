import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/LegalPageShell";

export const metadata: Metadata = {
  title: "Privacy Policy & POPIA Notice | RobQTech Billing",
  description:
    "How RobQTech Billing collects, processes, protects, and shares personal information under South Africa's Protection of Personal Information Act (POPIA).",
};

const SUBPROCESSORS = [
  {
    name: "Clerk",
    purpose: "User authentication, OAuth sign-in, and session management",
    location: "United States / Global edge",
  },
  {
    name: "Neon",
    purpose: "Managed PostgreSQL cloud database for invoices, quotes, and profiles",
    location: "Cloud region outside South Africa (encrypted in transit)",
  },
  {
    name: "Vercel",
    purpose: "Production web application hosting and serverless execution",
    location: "Global edge & cloud regions",
  },
  {
    name: "Cloudflare",
    purpose: "DNS routing, DDoS protection, and network security",
    location: "Global edge network (including South African PoPs)",
  },
  {
    name: "Resend",
    purpose: "Transactional email delivery via billing.robqtech.co.za",
    location: "European Union / United States",
  },
  {
    name: "PayFast",
    purpose: "South African subscription payment processing (Card, Instant EFT, SnapScan)",
    location: "South Africa",
  },
];

export default function PrivacyPage() {
  return (
    <LegalPageShell
      active="privacy"
      eyebrow="Privacy & Data Protection"
      title="Privacy Policy & POPIA Notice"
      subtitle="This notice explains how RobQTech Solutions collects, uses, stores, and safeguards personal information on RobQTech Billing in compliance with the Protection of Personal Information Act 4 of 2013 (POPIA)."
      summary={[
        "We never sell personal information and we never store credit or debit card numbers.",
        "For account holders, RobQTech Solutions is the Responsible Party. For end-clients added by subscribers, the subscriber is the Responsible Party and RobQTech acts strictly as an Operator.",
        "Quote approvals record a tamper-evident SHA-256 audit trail (name, optional email, signature, timestamp, IP address, and user agent).",
        "You can request access, correction, export, or deletion of your data by emailing robqtech@gmail.com.",
      ]}
    >
      <section>
        <h2>1. Responsible Party vs. Operator (POPIA Role Split)</h2>
        <p>
          Under POPIA, it is important to distinguish between two roles on
          RobQTech Billing:
        </p>
        <ul>
          <li>
            <strong>Account Holders (RobQTech is Responsible Party):</strong>{" "}
            When you sign up, manage your business profile, pay for a
            subscription, or contact support, RobQTech Solutions determines how
            and why your account information is processed.
          </li>
          <li>
            <strong>
              Your End-Clients (Subscriber is Responsible Party; RobQTech is
              Operator):
            </strong>{" "}
            When you add client details to quotes, invoices, or your Client
            Directory — or share a Client Intake Link — you control that
            relationship and act as the Responsible Party. RobQTech Solutions
            acts strictly as an <strong>Operator</strong> under Sections 20 and
            21 of POPIA, processing those details solely to generate, store, and
            deliver documents on your instruction.
          </li>
        </ul>
      </section>

      <section>
        <h2>2. Information Officer &amp; Contact Details</h2>
        <p>
          For any privacy, POPIA, data export, correction, or deletion request,
          please contact our Information Officer directly:
        </p>
        <ul>
          <li>
            <strong>Role:</strong> Information Officer, RobQTech Solutions
          </li>
          <li>
            <strong>Email:</strong>{" "}
            <a href="mailto:robqtech@gmail.com">robqtech@gmail.com</a>
          </li>
          <li>
            <strong>Phone:</strong> +27 79 174 0427
          </li>
          <li>
            <strong>Support Portal:</strong>{" "}
            <a
              href="https://robqtech.co.za/ticket"
              target="_blank"
              rel="noopener noreferrer"
            >
              https://robqtech.co.za/ticket
            </a>
          </li>
        </ul>
        <p className="text-xs text-slate-500">
          Please do not send privacy or legal notices to{" "}
          <span className="font-mono">accounts@billing.robqtech.co.za</span> —
          that address is used exclusively for automated outbound emails.
        </p>
      </section>

      <section>
        <h2>3. Personal Information We Collect</h2>
        <p>
          Depending on how you use RobQTech Billing, we may process the
          following categories of information:
        </p>
        <ul>
          <li>
            <strong>Account &amp; Authentication Data:</strong> Name, email
            address, profile avatar, and authentication identifiers managed
            through Clerk (including Google or other OAuth sign-in if chosen).
          </li>
          <li>
            <strong>Business Profile &amp; Payment Instructions:</strong>{" "}
            Business name, email, phone number, physical address, VAT number,
            uploaded logo, and EFT / PayShap banking details you choose to
            display on your invoices.
          </li>
          <li>
            <strong>Client &amp; Document Records:</strong> Client names, email
            addresses, phone numbers, physical addresses, VAT numbers, line items,
            notes, payment references, and uploaded or linked proposal URLs
            submitted through the editor or a Client Intake Form.
          </li>
          <li>
            <strong>Quote Acceptance &amp; Audit Trail Data:</strong> When a
            client approves a hosted quotation, we record their full name,
            optional email address, terms confirmation, optional drawn signature
            image, timestamp, IP address, browser user agent, and a SHA-256
            cryptographic hash of the approved document snapshot.
          </li>
          <li>
            <strong>Subscription &amp; Billing Metadata:</strong> Plan tier,
            trial start/end dates, PayFast payment references, and ITN
            verification status.{" "}
            <strong>
              RobQTech Billing never collects or stores your credit card, CVV,
              or online banking credentials.
            </strong>{" "}
            All card and Instant EFT transactions occur directly on PayFast.
          </li>
          <li>
            <strong>Technical &amp; Browser Storage Data:</strong> Strictly
            necessary authentication cookies and functional{" "}
            <span className="font-mono">localStorage</span> preferences (see our{" "}
            <Link href="/cookies">Cookie &amp; Local Storage Policy</Link>).
          </li>
        </ul>
      </section>

      <section>
        <h2>4. Purpose &amp; Lawful Basis for Processing</h2>
        <p>We process personal information only for specific, lawful reasons:</p>
        <ul>
          <li>
            To provide, maintain, and operate RobQTech Billing features
            (contractual necessity);
          </li>
          <li>
            To send requested invoices, quotations, reminders, and intake
            notifications by email;
          </li>
          <li>
            To administer subscriptions, prevent trial abuse, and verify PayFast
            payments;
          </li>
          <li>
            To maintain tamper-evident quote approval logs, protect system
            security, and comply with South African legal obligations.
          </li>
        </ul>
        <p>
          We do <strong>not</strong> sell, rent, or trade your personal
          information or your clients&apos; contact lists to third-party
          marketers.
        </p>
      </section>

      <section>
        <h2>5. Sub-Processors &amp; Cross-Border Transfers (POPIA Section 72)</h2>
        <p>
          We rely on trusted infrastructure providers to operate RobQTech
          Billing securely. Some providers process or store data outside the
          Republic of South Africa. Where cross-border transfers occur, we rely
          on contractual confidentiality, security safeguards, and encryption in
          line with Section 72 of POPIA.
        </p>
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-2.5">Provider</th>
                <th className="px-4 py-2.5">Role</th>
                <th className="px-4 py-2.5">Processing Region</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {SUBPROCESSORS.map((sp) => (
                <tr key={sp.name}>
                  <td className="px-4 py-2.5 font-semibold text-slate-900">
                    {sp.name}
                  </td>
                  <td className="px-4 py-2.5">{sp.purpose}</td>
                  <td className="px-4 py-2.5 text-slate-600">{sp.location}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2>6. Security Safeguards &amp; Breach Notification</h2>
        <p>
          We implement reasonable technical and organisational safeguards to
          protect personal information against loss, damage, unauthorised
          access, or unlawful processing, including:
        </p>
        <ul>
          <li>HTTPS/TLS encryption for all data in transit;</li>
          <li>
            Strict authenticated access controls and per-account database tenant
            isolation;
          </li>
          <li>
            Server-side PayFast ITN signature verification and SHA-256 hashing
            on issued and approved document snapshots;
          </li>
          <li>
            In the event of a security compromise affecting your personal
            information, we will notify the Information Regulator and affected
            users in accordance with Section 22 of POPIA.
          </li>
        </ul>
      </section>

      <section>
        <h2>7. Data Retention &amp; Deletion</h2>
        <p>
          We retain your account data, clients, and documents for as long as
          your account remains active (including on the Free tier after a trial
          or paid plan ends, so you do not lose access to past records).
        </p>
        <p>
          When you request deletion of your account, we will remove or anonymise
          personal data within a reasonable period, except where retention is
          required for legal, accounting, dispute-resolution, or security-audit
          purposes.
        </p>
      </section>

      <section>
        <h2>8. Your Rights &amp; Complaints to the Information Regulator</h2>
        <p>Under POPIA, you have the right to:</p>
        <ul>
          <li>Confirm whether we hold personal information about you;</li>
          <li>Request access to or a copy of your personal information;</li>
          <li>
            Request correction or deletion of inaccurate, outdated, or unlawful
            records;
          </li>
          <li>
            Object to the processing of your personal information on reasonable
            grounds, or withdraw consent where processing relies on consent.
          </li>
        </ul>
        <p>
          To exercise any right, email{" "}
          <a href="mailto:robqtech@gmail.com">robqtech@gmail.com</a>. We may ask
          for reasonable verification of identity before fulfilling a request.
          If your data was submitted by a business using RobQTech Billing (via
          an invoice or Client Intake Link), you may also contact that business
          directly as the Responsible Party.
        </p>
        <p>
          If you are not satisfied with our response, you have the right to
          lodge a complaint with the{" "}
          <strong>Information Regulator (South Africa)</strong>:
        </p>
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-[13px]">
          <p className="font-semibold text-slate-900">
            Information Regulator (South Africa)
          </p>
          <p className="mt-1">
            JD House, 27 Stiemens Street, Braamfontein, Johannesburg, 2001
          </p>
          <p className="mt-0.5">
            Email:{" "}
            <a href="mailto:POPIAComplaints@inforegulator.org.za">
              POPIAComplaints@inforegulator.org.za
            </a>
          </p>
          <p className="mt-0.5">
            Website:{" "}
            <a
              href="https://inforegulator.org.za"
              target="_blank"
              rel="noopener noreferrer"
            >
              https://inforegulator.org.za
            </a>
          </p>
        </div>
      </section>
    </LegalPageShell>
  );
}
