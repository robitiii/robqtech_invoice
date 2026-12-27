import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/LegalPageShell";

export const metadata: Metadata = {
  title: "Billing, Cancellation & Refund Policy | RobQTech Billing",
  description:
    "ZAR subscription pricing, 7-day no-card Pro trial rules, PayFast monthly renewal, cancellation, data retention, and refund policy for RobQTech Billing.",
};

export default function RefundsPage() {
  return (
    <LegalPageShell
      active="refunds"
      eyebrow="Billing & Subscriptions"
      title="Billing, Cancellation & Refund Policy"
      subtitle="Clear, transparent rules for RobQTech Billing plans, trials, PayFast renewals, cancellations, and refund requests in accordance with South Africa's Consumer Protection Act (CPA) and ECTA."
      summary={[
        "The 7-day Pro trial requires no credit card and automatically reverts to Free with zero charges.",
        "Paid plans (Standard R29.99/mo, Pro R89.99/mo) can be cancelled anytime before the next billing date.",
        "Downgrading or cancelling never deletes your saved invoices, quotes, clients, or PDFs.",
        "Billing errors and duplicate charges are refunded promptly — email robqtech@gmail.com before opening a bank chargeback.",
      ]}
    >
      <section>
        <h2>1. Subscription Plans &amp; ZAR Pricing</h2>
        <p>All pricing on RobQTech Billing is displayed in South African Rand (ZAR):</p>
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-2.5">Plan</th>
                <th className="px-4 py-2.5">Price</th>
                <th className="px-4 py-2.5">Billing Cycle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              <tr>
                <td className="px-4 py-2.5 font-semibold text-slate-900">Free</td>
                <td className="px-4 py-2.5 font-mono tabular-nums">R0.00</td>
                <td className="px-4 py-2.5">Forever free (no card required)</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-semibold text-slate-900">
                  Standard
                </td>
                <td className="px-4 py-2.5 font-mono tabular-nums">R29.99</td>
                <td className="px-4 py-2.5">Monthly via PayFast</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-semibold text-slate-900">Pro</td>
                <td className="px-4 py-2.5 font-mono tabular-nums">R89.99</td>
                <td className="px-4 py-2.5">Monthly via PayFast</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          If subscription prices change in the future, active subscribers will
          be notified in advance before the new rate applies to any renewal
          cycle.
        </p>
      </section>

      <section>
        <h2>2. 7-Day Free Pro Trial</h2>
        <ul>
          <li>
            New eligible accounts may activate one (1) 7-day Pro trial without
            entering payment card details.
          </li>
          <li>
            When the 7-day trial ends, your account automatically reverts to the{" "}
            <strong>Free</strong> tier — you are{" "}
            <strong>never automatically billed</strong> at the end of a trial.
          </li>
          <li>
            All invoices, quotes, clients, and PDFs created during your trial
            remain intact and accessible. Paid-only automation (such as
            automated overdue emails and embedded Pay Now links) simply pauses
            until you choose to upgrade.
          </li>
        </ul>
      </section>

      <section>
        <h2>3. Monthly Recurring Billing via PayFast</h2>
        <p>
          Paid subscriptions are processed securely by{" "}
          <strong>PayFast</strong> (supporting eligible cards, Instant EFT, and
          SnapScan). Where you subscribe to a recurring monthly plan, your
          subscription renews automatically every month on or around your
          original billing date until cancelled.
        </p>
        <p>
          Plan activation happens automatically once PayFast sends a verified
          Instant Transaction Notification (ITN). If your plan has not activated
          within 15 minutes of a successful payment, email{" "}
          <a href="mailto:robqtech@gmail.com">robqtech@gmail.com</a> with your
          account email and PayFast reference.
        </p>
      </section>

      <section>
        <h2>4. Cancellation &amp; Data Safety</h2>
        <p>
          You may cancel your subscription at any time before your next billing
          date from your Account &amp; Plan page inside the dashboard, directly
          within your PayFast subscription portal, or by emailing{" "}
          <a href="mailto:robqtech@gmail.com">robqtech@gmail.com</a>.
        </p>
        <ul>
          <li>No cancellation penalties or lock-in contracts apply.</li>
          <li>
            Your paid features remain available until the end of the billing
            period you have already paid for, after which your account moves to
            the Free tier.
          </li>
          <li>
            Your saved invoices, quotes, clients, and downloadable PDFs remain
            safe and accessible on the Free tier.
          </li>
        </ul>
      </section>

      <section>
        <h2>5. Refunds &amp; ECTA Section 44 Cooling-Off Disclosure</h2>
        <p>
          Because RobQTech Billing is a digital software-as-a-service (SaaS)
          platform whose paid features are provisioned and made available
          immediately upon payment confirmation, payments for an active billing
          month are generally non-refundable once the service period has
          commenced.
        </p>
        <p>
          However, we will gladly issue a full refund or account credit where:
        </p>
        <ul>
          <li>You were billed twice in error (duplicate charge);</li>
          <li>
            An unauthorised transaction occurred on your account (subject to
            verification);
          </li>
          <li>
            A verified technical failure on our side prevented paid plan
            activation and could not be resolved; or
          </li>
          <li>
            A refund is otherwise required under mandatory provisions of South
            Africa&apos;s Consumer Protection Act 68 of 2008 or Electronic
            Communications and Transactions Act 25 of 2002.
          </li>
        </ul>
        <p>
          To request a refund review, email{" "}
          <a href="mailto:robqtech@gmail.com">robqtech@gmail.com</a> within{" "}
          <strong>7 calendar days</strong> of the charge with your account email
          address, the payment date, the PayFast reference number, and a brief
          explanation.
        </p>
      </section>

      <section>
        <h2>6. Billing Disputes</h2>
        <p>
          If you spot an unexpected charge, please contact us first at{" "}
          <a href="mailto:robqtech@gmail.com">robqtech@gmail.com</a> or{" "}
          <strong>+27 79 174 0427</strong> (or submit a ticket at{" "}
          <a
            href="https://robqtech.co.za/ticket"
            target="_blank"
            rel="noopener noreferrer"
          >
            robqtech.co.za/ticket
          </a>
          ) before initiating a bank chargeback so we can resolve the issue
          quickly.
        </p>
        <p>
          For related terms, please review our{" "}
          <Link href="/terms">Terms of Service</Link> and{" "}
          <Link href="/privacy">Privacy Policy &amp; POPIA Notice</Link>.
        </p>
      </section>
    </LegalPageShell>
  );
}
