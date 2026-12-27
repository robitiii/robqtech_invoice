import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/LegalPageShell";

export const metadata: Metadata = {
  title: "Terms of Service | RobQTech Billing",
  description:
    "Terms and conditions governing use of RobQTech Billing, including South African ECTA Section 43 disclosures, CPA terms, SARS disclaimer, and liability limits.",
};

export default function TermsPage() {
  return (
    <LegalPageShell
      active="terms"
      eyebrow="Terms & Conditions"
      title="Terms of Service"
      subtitle="These terms govern your access to and use of RobQTech Billing (invoice.robqtech.co.za). By creating an account, generating documents, or subscribing to a paid plan, you agree to be bound by these terms."
      summary={[
        "RobQTech Billing is operated by RobQTech Solutions in the Republic of South Africa.",
        "The platform is an invoicing and quotation software tool — not a registered tax practitioner, accountant, or legal advisor.",
        "Subscribers remain responsible for their own SARS compliance and for lawful collection of their clients' personal information under POPIA.",
        "Plans are transparent in ZAR (Free R0, Standard R29.99/mo, Pro R89.99/mo) with no long-term lock-in.",
      ]}
    >
      <section>
        <h2>1. About Us &amp; ECTA Section 43 Disclosures</h2>
        <p>
          In accordance with Section 43 of the Electronic Communications and
          Transactions Act 25 of 2002 (<strong>ECTA</strong>), the following
          information applies to this website and software service:
        </p>
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full text-left text-[13px]">
            <tbody className="divide-y divide-slate-200">
              <tr>
                <th className="w-44 bg-slate-50 px-4 py-2.5 font-semibold text-slate-900">
                  Trading Name
                </th>
                <td className="px-4 py-2.5">
                  RobQTech Solutions (operating RobQTech Billing)
                </td>
              </tr>
              <tr>
                <th className="bg-slate-50 px-4 py-2.5 font-semibold text-slate-900">
                  Website
                </th>
                <td className="px-4 py-2.5">
                  <a href="https://invoice.robqtech.co.za">
                    https://invoice.robqtech.co.za
                  </a>{" "}
                  (parent site:{" "}
                  <a
                    href="https://robqtech.co.za"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    robqtech.co.za
                  </a>
                  )
                </td>
              </tr>
              <tr>
                <th className="bg-slate-50 px-4 py-2.5 font-semibold text-slate-900">
                  Legal &amp; Support Email
                </th>
                <td className="px-4 py-2.5">
                  <a href="mailto:robqtech@gmail.com">robqtech@gmail.com</a>
                  <span className="block text-xs text-slate-500">
                    Note: accounts@billing.robqtech.co.za is used strictly for
                    outbound automated notifications and is not monitored for
                    legal or support requests.
                  </span>
                </td>
              </tr>
              <tr>
                <th className="bg-slate-50 px-4 py-2.5 font-semibold text-slate-900">
                  Telephone
                </th>
                <td className="px-4 py-2.5">+27 79 174 0427</td>
              </tr>
              <tr>
                <th className="bg-slate-50 px-4 py-2.5 font-semibold text-slate-900">
                  Support Portal
                </th>
                <td className="px-4 py-2.5">
                  <a
                    href="https://robqtech.co.za/ticket"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    https://robqtech.co.za/ticket
                  </a>
                </td>
              </tr>
              <tr>
                <th className="bg-slate-50 px-4 py-2.5 font-semibold text-slate-900">
                  Location
                </th>
                <td className="px-4 py-2.5">
                  Republic of South Africa (physical address for legal notices
                  available on written request to{" "}
                  <a href="mailto:robqtech@gmail.com">robqtech@gmail.com</a>)
                </td>
              </tr>
              <tr>
                <th className="bg-slate-50 px-4 py-2.5 font-semibold text-slate-900">
                  Pricing &amp; Payment
                </th>
                <td className="px-4 py-2.5">
                  Free: R0 &middot; Standard: R29.99/month &middot; Pro:
                  R89.99/month (ZAR). Paid subscriptions processed securely via
                  PayFast.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2>2. Accounts, Eligibility &amp; Security</h2>
        <p>
          You must be at least 18 years old or an authorised representative of a
          legal business entity to create an account or use RobQTech Billing for
          commercial invoicing.
        </p>
        <ul>
          <li>
            Authentication is provided via Clerk. You are responsible for
            maintaining the confidentiality of your sign-in credentials and for
            all activity occurring under your account.
          </li>
          <li>
            You are solely responsible for verifying the accuracy of your
            business profile, bank account numbers, branch codes, PayShap IDs,
            VAT registration numbers, and payment links displayed on documents
            sent to your clients.
          </li>
          <li>
            Notify us immediately at{" "}
            <a href="mailto:robqtech@gmail.com">robqtech@gmail.com</a> if you
            suspect unauthorised access to your account.
          </li>
        </ul>
      </section>

      <section>
        <h2>3. Subscriptions, Free Trial, Auto-Renewal &amp; Fair Use</h2>
        <p>
          Paid plans (Standard at R29.99/month and Pro at R89.99/month) are
          billed monthly in South African Rand (ZAR) through PayFast. Detailed
          rules regarding the 7-day no-card Pro trial, cancellation, data
          retention on downgrade, and refunds are set out in our{" "}
          <Link href="/refunds">Billing, Cancellation &amp; Refund Policy</Link>
          , which forms part of these terms.
        </p>
        <p>
          To maintain platform reliability and prevent spam, automated outbound
          client emails sent through Pro features are subject to reasonable
          fair-use limits. Attempting to bypass quotas or send unsolicited bulk
          messages may result in temporary throttling or suspension.
        </p>
      </section>

      <section>
        <h2>4. Not Tax, Accounting, or Legal Advice (SARS Disclaimer)</h2>
        <p>
          RobQTech Billing is a software tool designed to help businesses format
          and transmit quotations, invoices, credit notes, and payment records.
          <strong>
            {" "}
            RobQTech Solutions is not a registered tax practitioner, chartered
            accountant, auditor, or legal advisor.
          </strong>
        </p>
        <ul>
          <li>
            You are solely responsible for determining whether your business is
            required to register for VAT, whether 15% VAT applies to any line
            item, and whether your issued documents meet all requirements of the
            Value-Added Tax Act 89 of 1991, the Tax Administration Act 28 of
            2011, and SARS Tax Invoice guidelines.
          </li>
          <li>
            You are responsible for maintaining independent backups and keeping
            statutory accounting records for the periods mandated by South
            African law.
          </li>
          <li>
            Always consult a qualified South African tax practitioner or
            accountant for advice specific to your business.
          </li>
        </ul>
      </section>

      <section>
        <h2>5. Personal Information &amp; POPIA Role Allocation</h2>
        <p>
          Our handling of personal information is governed by the{" "}
          <Link href="/privacy">Privacy Policy &amp; POPIA Notice</Link>. When
          you store your clients&apos; personal or business details on RobQTech
          Billing or invite them to complete a Client Intake Link,{" "}
          <strong>you act as the Responsible Party</strong> under the Protection
          of Personal Information Act 4 of 2013 (<strong>POPIA</strong>), and
          RobQTech Solutions acts strictly as an <strong>Operator</strong>{" "}
          processing that data on your instructions.
        </p>
        <p>
          You warrant that you have a valid lawful basis or consent to collect,
          upload, store, and share every third-party client&apos;s personal
          information inside RobQTech Billing.
        </p>
      </section>

      <section>
        <h2>6. Electronic Quote Approvals &amp; Client Transactions</h2>
        <p>
          Where a hosted quotation includes an &ldquo;Approve Quote&rdquo;
          action, submitting the approval form (including full name, optional
          email, terms confirmation, optional drawn signature, timestamp, IP
          address, and SHA-256 document hash) creates a tamper-evident
          electronic record between the issuing business and its client in line
          with ECTA.
        </p>
        <p>
          RobQTech Solutions is <strong>not a party</strong> to any commercial
          agreement, quotation, invoice, delivery obligation, or payment dispute
          between you and your clients.
        </p>
      </section>

      <section>
        <h2>7. Acceptable Use &amp; Anti-Fraud</h2>
        <p>You agree not to use RobQTech Billing to:</p>
        <ul>
          <li>
            Generate fraudulent, deceptive, counterfeit, or fictitious invoices
            or tax documents;
          </li>
          <li>
            Send phishing messages, unsolicited bulk emails (spam), malware, or
            harassing communications;
          </li>
          <li>
            Collect or upload third-party personal information unlawfully or in
            breach of POPIA;
          </li>
          <li>
            Attempt to reverse-engineer, scrape, overload, or bypass security
            controls, subscription checks, or tenant isolation on the platform.
          </li>
        </ul>
        <p>
          We may suspend or terminate any account that violates these rules or
          creates legal, security, or reputational risk for the platform or
          other users.
        </p>
      </section>

      <section>
        <h2>8. Intellectual Property &amp; Your Content</h2>
        <p>
          All software code, interface designs, A4 document templates, branding,
          and trademarks associated with RobQTech Billing remain the property of
          RobQTech Solutions.
        </p>
        <p>
          You retain full ownership of your business logos, client records,
          line-item descriptions, notes, and generated documents. You grant
          RobQTech Solutions a limited, non-exclusive licence to store, format,
          render, and transmit that content solely to operate and deliver the
          service to you and your designated recipients.
        </p>
      </section>

      <section>
        <h2>9. Disclaimers, Limitation of Liability &amp; Indemnification</h2>
        <p>
          To the fullest extent permitted by South African law (including the
          Consumer Protection Act 68 of 2008 where applicable), RobQTech Billing
          is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo;
          basis. While we take reasonable steps to maintain uptime and data
          integrity, we do not warrant uninterrupted or error-free operation.
        </p>
        <p>
          To the maximum extent permitted by law, RobQTech Solutions shall not
          be liable for any indirect, incidental, special, punitive, or
          consequential loss, including lost profits, lost business, tax
          penalties, unpaid client invoices, EFT or PayShap transfer errors
          caused by incorrect banking details entered by a user, or outages of
          third-party infrastructure providers (such as Clerk, Neon, Vercel,
          Cloudflare, Resend, or PayFast).
        </p>
        <p>
          Our total aggregate liability arising out of or connected to your use
          of RobQTech Billing is limited to the greater of:{" "}
          <strong>
            (a) the subscription fees you actually paid to us during the three
            (3) months immediately preceding the event giving rise to the claim
          </strong>
          , or <strong>(b) R500</strong> for Free-tier users. Nothing in these
          terms limits any liability that cannot lawfully be excluded under
          South African legislation.
        </p>
        <p>
          You agree to indemnify and hold harmless RobQTech Solutions from any
          claim, fine, loss, or expense arising from your unlawful collection of
          personal information, inaccurate tax or VAT representations,
          fraudulent invoicing, or breach of these terms.
        </p>
      </section>

      <section>
        <h2>10. Changes, Termination &amp; Governing Law</h2>
        <p>
          We may update these terms as the service evolves. Material changes
          will be reflected by updating the &ldquo;Effective &amp; Last
          Updated&rdquo; date above. Continued use after an update constitutes
          acceptance of the revised terms.
        </p>
        <p>
          You may stop using the service or request account deletion at any time
          via <a href="mailto:robqtech@gmail.com">robqtech@gmail.com</a>. These
          terms are governed by the laws of the{" "}
          <strong>Republic of South Africa</strong>, and any dispute shall be
          subject to the jurisdiction of the South African courts.
        </p>
      </section>
    </LegalPageShell>
  );
}
