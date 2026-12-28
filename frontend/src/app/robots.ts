import type { MetadataRoute } from "next";
import { env } from "@/config/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/customer/",
        "/kitchen/",
        "/delivery/",
        "/admin/",
        "/auth/",
      ],
    },
    sitemap: `${env.appUrl}/sitemap.xml`,
  };
}
