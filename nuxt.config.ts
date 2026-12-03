import { siteRoutes, specificationDownloads } from "./app/data/site-routes";

export default defineNuxtConfig({
  compatibilityDate: "2025-11-01",
  devtools: { enabled: false },
  css: ["~/assets/css/main.css"],
  app: {
    head: {
      meta: [{ name: "theme-color", content: "#f6f5ef" }],
      link: [
        { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      ],
    },
  },
  routeRules: {
    "/.well-known/nostr.json": {
      headers: { "Access-Control-Allow-Origin": "*" },
    },
  },
  nitro: {
    prerender: { routes: [...siteRoutes, ...specificationDownloads, "/sitemap.xml", "/.well-known/nostr.json"] },
  },
});
