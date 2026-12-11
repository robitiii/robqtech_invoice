import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/app"],
        disallow: ["/api/", "/dashboard", "/i/", "/intake/"],
      },
    ],
    sitemap: "https://invoice.robqtech.co.za/sitemap.xml",
  };
}
