# Vastgoed.org

Multilingual educational and lead-generation website for open property listings with Nostr. Built with Nuxt 4, Vue 3, and TypeScript.

## Development

Requires Node.js 22.22.3+, 24.15+, or 26+ and npm, matching Nuxt's supported runtimes.

```sh
npm install
npm run dev
```

The development server runs at `http://localhost:3000`.

## Checks and Deployment

```sh
npm run typecheck
npx playwright install chromium
npm test
npm run build
```

Run the production server with `node .output/server/index.mjs`. For static hosting, run `npm run generate` and deploy `.output/public`. All four language routes are prerendered.

## Content

- Dutch `/`, English `/en`, French `/fr`, German `/de`.
- Translated educational copy lives in `app/data/content.ts`; the technical specification is explicitly English with localized site navigation.
- Page layout and demonstrations live in `app/pages/[[locale]].vue`.
- Styles live in `app/assets/css/main.css`.
- Canonical URLs, Open Graph URLs, `public/robots.txt`, and the generated `/sitemap.xml` use `https://vastgoed.org`. `app/data/site-routes.ts` is the shared prerender and sitemap inventory.
- House images are copied locally from the supplied reference website. Confirm publication rights before launching. Fonts load from Google Fonts, with system-font fallbacks; self-host them if required by your privacy policy.

## Demonstrations

The price-change interaction is local only: it does not connect to a relay, sign events, upload images, or publish properties. The developer panel shows a NIP-01 subscription request and an illustrative subset of NIP-99 event fields, not a complete signed event. No private keys, accounts, or personal data are collected. Outbound calls to action lead to `https://vastgoed.net/`.

## Property Profile Reference

Each educational section has its own localized route, linked from the home-page directory. Existing home-page anchors and demos remain available.

`/specification` and its `multilingual`, `location-media`, and `compatibility` chapters document the independent **0.1.0-draft** optional NIP-99 extension proposal for Vastgoed.net. This is not an accepted NIP or a publishing implementation.

- Normative proposal: `public/specification/property-profile.md`, downloadable at `/specification/property-profile.md`.
- Shared field registry, source notes, schema, examples and description selection: `app/data/property-spec.ts`.
- Read-only downloads: `/specification/registry.json`, `/specification/fields.schema.json`, `/specification/examples.json`. All are prerendered for static hosting.
- The schema validates normalized extension field values, not signed events, all cross-field publishing rules or legal compliance.
- Research distinguishes public-listing observations from proposed inputs. Zimmo blocked automated access; private publishing forms were not audited. Do not claim exhaustive portal parity.
- Event templates are unsigned, illustrative and contain no real offers. Validate and sign through the Vastgoed.net client before any production publication.
