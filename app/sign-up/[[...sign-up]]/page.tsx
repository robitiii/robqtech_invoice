import { SignUp } from "@clerk/nextjs";
import Link from "next/link";
import { Suspense } from "react";

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 py-10">
      <Suspense>
        <SignUp />
      </Suspense>
      <p className="max-w-sm text-center text-xs leading-relaxed text-slate-500">
        By creating an account or continuing, you agree to RobQTech
        Billing&apos;s{" "}
        <Link
          href="/terms"
          className="font-medium text-slate-700 underline underline-offset-2 hover:text-slate-950"
        >
          Terms of Service
        </Link>
        ,{" "}
        <Link
          href="/privacy"
          className="font-medium text-slate-700 underline underline-offset-2 hover:text-slate-950"
        >
          Privacy Policy (POPIA)
        </Link>
        , and{" "}
        <Link
          href="/cookies"
          className="font-medium text-slate-700 underline underline-offset-2 hover:text-slate-950"
        >
          Cookie Policy
        </Link>
        .
      </p>
    </div>
  );
}
