import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default function OpenGraphImage() {
  const logoBuffer = fs.readFileSync(
    path.join(process.cwd(), "public", "robqtech-logo.jpg")
  );
  const logoDataUri = `data:image/jpeg;base64,${logoBuffer.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          backgroundColor: "#090d16",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              width: "68px",
              height: "68px",
              borderRadius: "16px",
              backgroundColor: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "6px",
              overflow: "hidden",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoDataUri}
              alt="RobQTech Billing"
              width={56}
              height={56}
              style={{ objectFit: "contain" }}
            />
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: "28px", fontWeight: 800, color: "#ffffff" }}>
              RobQTech Billing
            </span>
            <span style={{ fontSize: "16px", color: "#94a3b8" }}>
              by RobQTech Solutions &bull; invoice.robqtech.co.za
            </span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <span
            style={{
              fontSize: "16px",
              fontWeight: 700,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "#38bdf8",
            }}
          >
            QUOTATIONS &bull; TAX INVOICES &bull; COLLECTIONS
          </span>
          <div
            style={{
              fontSize: "52px",
              fontWeight: 800,
              lineHeight: 1.1,
              color: "#ffffff",
              maxWidth: "960px",
            }}
          >
            From quotation to paid invoice. Built for South African businesses.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid #1e293b",
            paddingTop: "24px",
            fontSize: "18px",
            color: "#cbd5e1",
          }}
        >
          <span>15% SARS VAT &bull; 1-Click Quote to Invoice &bull; WhatsApp PDFs</span>
          <span style={{ color: "#34d399", fontWeight: 700 }}>
            Free &bull; Standard R29.99/mo &bull; Pro R89.99/mo
          </span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
