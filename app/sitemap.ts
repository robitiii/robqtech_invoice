import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: "https://invoice.robqtech.co.za/",
      lastModified: "2026-12-11T00:00:00.000Z",
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: "https://invoice.robqtech.co.za/app",
      lastModified: "2026-12-11T00:00:00.000Z",
      changeFrequency: "weekly",
      priority: 0.8,
    },
  ];
}
