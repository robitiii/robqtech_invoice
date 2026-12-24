import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

const clerkHandler = clerkMiddleware();

export default function proxy(req: NextRequest, evt: Parameters<typeof clerkHandler>[1]) {
  // Keep white-label public portals (/p/[token]) completely free of Clerk auth redirects
  if (req.nextUrl.pathname.startsWith("/p/")) {
    return NextResponse.next();
  }
  return clerkHandler(req, evt);
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
