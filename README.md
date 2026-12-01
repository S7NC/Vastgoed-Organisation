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

`/specification` and its `publication`, `multilingual`, `location-media`, and `compatibility` chapters document the independent **0.2.0-draft** optional NIP-99 publication contract for Belgium and the Netherlands. This is not an accepted NIP, a publishing service, or legal certification.

- Client specification: `public/specification/client-publication.md`, downloadable at `/specification/client-publication.md`.
- Unified machine-readable contract: `/specification/publication.json`; includes the field catalogue, applicability, input controls, wire mappings, 34 staged rules, 16 official sources, and explicit coverage gaps for `BE-VLG`, `BE-BRU`, `BE-WAL`, and `NL`.
- Authoring schema: `/specification/publication.schema.json`. Decimal, integer and boolean facts are **strings**; repeatable facts are string arrays. Run the separate rule/range evaluator as well as schema validation.
- Fictional examples: `/specification/publication-examples.json`, containing 48 jurisdiction/category/transaction drafts, unsigned templates and diagnostics. Samples deliberately need review; never publish them as real offers.
- Reference source modules: `app/data/publication-fields.ts`, `publication-rules.ts`, `publication-validation.ts`, `publication-codec.ts`, `publication-types.ts`, and `publication-spec.ts`. These are source functions, not a released npm SDK.
- `selectPresentation()` returns title, summary, description, actual language and fallback diagnostics as one bundle. `applyFactEdits()` edits known root facts without stripping unrelated raw tags; full draft regeneration is not a lossless imported-event editor.
- Original **0.1.0-draft** document, registry, normalized schema and eight examples remain unchanged at `/specification/property-profile.md`, `/specification/registry.json`, `/specification/fields.schema.json`, and `/specification/examples.json`. No silent event migration.
- All downloads and chapter routes are prerendered for static hosting. Tests compile the new JSON Schema using Ajv 2020-12 and verify all sample shapes, conditional rules, exact arithmetic, translation fallback, editing preservation and responsive UI.
- Rules distinguish advertisement, pre-contract, contract, transaction and review stages. Unknown applicability is a review, not a pass. WWS calculations are contract-stage; Flemish flood rules distinguish ordinary and over-nine-year leases. Legal compliance always remains `not-certified`.
- Research distinguishes public-listing observations from proposed inputs. Zimmo blocked automated access; private publishing forms were not audited. Do not claim exhaustive portal parity.
- Event templates are unsigned, illustrative and contain no real offers. Validate and sign through the Vastgoed.net client before any production publication.
