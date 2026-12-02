import { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();
  const host = new URL(baseUrl).host;

  const privatePaths = ["/checkout/", "/account/", "/cart/", "/orders/"];
  const disallow = ["/admin/", "/api/", ...privatePaths, ...privatePaths.map(path => "/fr" + path)];

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow,
      },
      {
        userAgent: "Googlebot",
        allow: "/",
        disallow,
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host,
  };
}
