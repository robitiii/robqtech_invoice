import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/LegalPageShell";

export const metadata: Metadata = {
  title: "Cookie & Local Storage Policy | RobQTech Billing",
  description:
    "How RobQTech Billing uses strictly necessary authentication cookies and functional browser storage — with zero third-party advertising trackers.",
};

export default function CookiesPage() {
  return (
    <LegalPageShell
      active="cookies"
      eyebrow="Transparency"
      title="Cookie & Local Storage Policy"
      subtitle="RobQTech Billing keeps tracking to the absolute minimum required to sign you in securely and save your work smoothly. We do not run third-party advertising cookies or cross-site ad trackers."
      summary={[
        "Only strictly necessary authentication cookies (Clerk) are used to keep your session secure.",
        "Functional browser localStorage saves unsaved invoice drafts, theme preferences, and dismissed notices locally on your device.",
        "Zero third-party advertising, retargeting, or behavioural profiling cookies.",
      ]}
    >
      <section>
        <h2>1. Cookies &amp; Storage We Use</h2>
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-2.5">Type</th>
                <th className="px-4 py-2.5">Provider / Storage</th>
                <th className="px-4 py-2.5">Purpose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              <tr>
                <td className="px-4 py-2.5 font-semibold text-slate-900">
                  Strictly Necessary
                </td>
                <td className="px-4 py-2.5">
                  Clerk session cookies (e.g.{" "}
                  <span className="font-mono text-xs">__session</span>,{" "}
                  <span className="font-mono text-xs">__client_uat</span>)
                </td>
                <td className="px-4 py-2.5">
                  Authenticates signed-in users, prevents CSRF attacks, and
                  keeps your dashboard session active securely.
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-semibold text-slate-900">
                  Functional
                </td>
                <td className="px-4 py-2.5">
                  Browser <span className="font-mono text-xs">localStorage</span>{" "}
                  (draft invoices &amp; profile)
                </td>
                <td className="px-4 py-2.5">
                  Preserves unsaved invoice or quote drafts inside the editor so
                  you do not lose work if you refresh your browser.
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-semibold text-slate-900">
                  Functional
                </td>
                <td className="px-4 py-2.5">
                  Browser <span className="font-mono text-xs">localStorage</span>{" "}
                  (UI preferences)
                </td>
                <td className="px-4 py-2.5">
                  Remembers your chosen display theme (light/dark), selected
                  preview mode, and dismissed trial or notification banners.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2>2. Zero Advertising or Cross-Site Trackers</h2>
        <p>
          RobQTech Billing does <strong>not</strong> place third-party
          advertising cookies, social media tracking pixels, or cross-site
          behavioural profiling scripts on your browser. Because we only use
          strictly necessary and functional storage, you will not be interrupted
          by invasive ad-consent pop-ups.
        </p>
      </section>

      <section>
        <h2>3. External Redirects (PayFast &amp; OAuth)</h2>
        <p>
          When you choose to sign in using a third-party identity provider (such
          as Google) or proceed to PayFast to complete a subscription payment,
          those external services operate on their own domains and set cookies
          governed by their respective privacy and cookie policies.
        </p>
      </section>

      <section>
        <h2>4. Managing Cookies &amp; Local Storage</h2>
        <p>
          You can view, clear, or block cookies and{" "}
          <span className="font-mono">localStorage</span> at any time through
          your browser settings. Please note that:
        </p>
        <ul>
          <li>
            Blocking strictly necessary Clerk cookies will prevent you from
            signing in to your dashboard or saving documents to the cloud.
          </li>
          <li>
            Clearing browser <span className="font-mono">localStorage</span> will
            remove any unsaved local invoice drafts that have not yet been saved
            to your account.
          </li>
        </ul>
        <p>
          For questions about how we handle personal information, read our{" "}
          <Link href="/privacy">Privacy Policy &amp; POPIA Notice</Link> or
          email <a href="mailto:robqtech@gmail.com">robqtech@gmail.com</a>.
        </p>
      </section>
    </LegalPageShell>
  );
}
