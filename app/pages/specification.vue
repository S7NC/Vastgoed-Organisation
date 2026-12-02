<script setup lang="ts">
import { content, locales } from "~/data/content";
import { sectionLinks, sectionPath } from "~/data/sections";
import { sources } from "~/data/property-spec";
import { publicationCategories as categories, publicationVersion as specVersion, publicationSubtypes as subtypes, applicableFields, type PublicationCategory as Category } from "~/data/publication-fields";
import { jurisdictionCodes, regulatorySources, type Jurisdiction } from "~/data/publication-rules";
import { samplePublication } from "~/data/publication-spec";
import { selectPresentation, toEventTemplate } from "~/data/publication-codec";

definePageMeta({ path: "/:locale(nl|en|fr|de)?/specification/:topic(fields|publication|multilingual|location-media|compatibility)?" });
const route = useRoute();
const locale = computed(() => locales.find(item => item.code === route.params.locale)?.code ?? "nl");
const t = computed(() => content[locale.value]);
const topic = computed(() => String(route.params.topic || "fields"));
const topics = [
  { slug: "fields", label: "Property fields", title: "Different properties. One open foundation." },
  { slug: "publication", label: "Client publication contract", title: "One model. Four rule sets." },
  { slug: "multilingual", label: "Multilingual content", title: "One listing. Every language." },
  { slug: "location-media", label: "Location & media", title: "Place the property. Show the details." },
  { slug: "compatibility", label: "Compatibility", title: "Extend the listing. Keep the standard." },
];
const selectedTopic = computed(() => topics.find(item => item.slug === topic.value)!);
const home = computed(() => locale.value === "nl" ? "/" : `/${locale.value}`);
const pathFor = (code: typeof locale.value, slug = topic.value) => `${sectionPath(code, "specification")}${slug === "fields" ? "" : `/${slug}`}`;
useHead(() => ({
  htmlAttrs: { lang: locale.value }, title: `${selectedTopic.value.label} | Vastgoed Property Profile`,
  link: [
    { rel: "canonical", href: `https://vastgoed.org${pathFor(locale.value)}` },
    ...locales.map(item => ({ rel: "alternate" as const, type: "text/html", hreflang: item.code, href: `https://vastgoed.org${pathFor(item.code)}` })),
    { rel: "alternate", type: "text/html", hreflang: "x-default", href: `https://vastgoed.org${pathFor("nl")}` },
  ],
}));
useSeoMeta({ description: "An optional NIP-99 property profile: field requirements, multilingual descriptions, geographic tags, media, pricing and compatibility guidance for Vastgoed.net.", ogType: "article", ogTitle: () => `${selectedTopic.value.label} | Vastgoed Property Profile`, ogUrl: () => `https://vastgoed.org${pathFor(locale.value)}` });

const category = ref<Category>("residential");
const transaction = ref<"sale" | "rent">("sale");
const subtype = ref("");
watch(category, () => { subtype.value = ""; });
const jurisdiction = ref<Jurisdiction>("BE-VLG");
const search = ref("");
const extended = ref(true);
const currency = ref("EUR");
const amount = ref("395000");
const readerLanguage = ref("nl-BE");
const copied = ref("");
const ready = ref(false);
onMounted(() => { ready.value = true; });
watch(transaction, value => { amount.value = value === "rent" ? "1500" : "395000"; });
const event = computed(() => {
  const draft = samplePublication(jurisdiction.value, category.value, transaction.value);
  draft.price = { amount: amount.value, currency: currency.value, ...(transaction.value === "rent" ? { frequency: "month" } : {}) };
  const result = toEventTemplate(draft);
  if (!extended.value) result.tags = result.tags.filter(tag => !tag[0]?.startsWith("vastgoed"));
  return result;
});
const json = computed(() => JSON.stringify(event.value, null, 2));
const presentation = computed(() => selectPresentation(event.value, readerLanguage.value));
const displayDescription = computed(() => presentation.value.description);
const actualLanguage = computed(() => presentation.value.language);
const visibleFields = computed(() => applicableFields({ category: category.value, transaction: transaction.value, jurisdiction: jurisdiction.value, subtype: subtype.value }).filter(field => `${field.key} ${field.label} ${field.group}`.toLowerCase().includes(search.value.toLowerCase())));
const groups = computed(() => [...new Set(visibleFields.value.map(field => field.group))]);
async function copyJson() {
  try { await navigator.clipboard.writeText(json.value); copied.value = "JSON copied"; }
  catch { copied.value = "Copy unavailable. Select the JSON below."; }
}
</script>

<template>
  <div class="spec-page">
    <a class="skip-link" href="#content">{{ t.nav.skip }}</a>
    <header class="site-header"><div class="container header-inner">
      <NuxtLink :to="home" class="brand-link" aria-label="Vastgoed.org"><BrandMark /></NuxtLink>
      <NuxtLink :to="home" class="text-link">{{ t.contact.back }}<SiteIcon name="arrow" /></NuxtLink>
    </div></header>
    <div class="container spec-layout">
      <aside class="spec-sidebar">
        <p class="eyebrow" lang="en">Implementation reference</p>
        <nav aria-label="Specification chapters" lang="en">
          <NuxtLink v-for="item in topics" :key="item.slug" :to="pathFor(locale, item.slug)" :aria-current="topic === item.slug ? 'page' : undefined">{{ item.label }}<SiteIcon name="arrow" /></NuxtLink>
        </nav>
        <nav :aria-label="t.nav.language" class="spec-languages">
          <NuxtLink v-for="item in locales" :key="item.code" :to="pathFor(item.code)" :lang="item.code" :aria-current="locale === item.code ? 'page' : undefined">{{ item.code.toUpperCase() }}</NuxtLink>
        </nav>
        <p class="small-note" lang="en">Technical documentation is in English. Language links change the surrounding site navigation.</p>
        <nav :aria-label="t.nav.menu" class="spec-related"><NuxtLink v-for="item in sectionLinks(locale)" :key="item.slug" :to="item.path">{{ item.label }}</NuxtLink></nav>
      </aside>
      <main id="content" class="spec-content" lang="en">
        <header class="spec-heading">
          <p class="eyebrow"><span class="status-dot" />NIP-99 + Vastgoed / {{ specVersion }}</p>
          <h1>{{ selectedTopic.title }}</h1>
          <p class="spec-lead">A practical publishing specification for Vastgoed.net. Standard Nostr listings underneath; optional property details and translations on top.</p>
          <p class="draft-notice">Independent draft proposal, not an accepted NIP or a claim of tested production interoperability. Ordinary NIP-99 listings remain valid without these extensions.</p>
          <NuxtLink :to="`${locale === 'nl' ? '' : `/${locale}`}/examples`" class="button button-dark" style="margin-top: 24px">Explore all eight listing examples<SiteIcon name="arrow" /></NuxtLink>
        </header>
        <div class="spec-downloads">
          <a href="/specification/client-publication.md" download>Client specification .md <SiteIcon name="diagonal" /></a>
          <a href="/specification/publication.json" download>Fields + rules + sources .json <SiteIcon name="diagonal" /></a>
          <a href="/specification/publication.schema.json" download>Authoring schema .json <SiteIcon name="diagonal" /></a>
          <a href="/specification/listing-examples.json" download>Eight curated listings .json <SiteIcon name="diagonal" /></a>
          <a href="/specification/publication-examples.json" download>32 jurisdiction test drafts .json <SiteIcon name="diagonal" /></a>
        </div>

        <template v-if="topic === 'fields'">
          <section class="spec-section">
            <p class="eyebrow">01 / The publishing model</p><h2>Category × transaction × jurisdiction.</h2>
            <p>A home, warehouse and building plot do not need the same form. Select a category and transaction to inspect applicable inputs. Regional disclosures depend on the property's jurisdiction, not the interface language.</p>
            <div class="category-buttons" aria-label="Property category">
              <button v-for="item in categories" :key="item" :disabled="!ready" :aria-pressed="category === item" @click="category = item">{{ item }}<SiteIcon name="arrow" /></button>
            </div>
            <fieldset class="spec-controls" :disabled="!ready">
              <label>Transaction<select v-model="transaction"><option value="sale">For sale</option><option value="rent">For rent</option></select></label>
              <label>Subtype<select v-model="subtype"><option value="">All suggested subtypes</option><option v-for="item in subtypes[category]" :key="item" :value="item">{{ item }}</option></select></label>
              <label>Jurisdiction<select v-model="jurisdiction"><option v-for="code in jurisdictionCodes" :key="code">{{ code }}</option></select></label>
              <label>Find an input<input v-model="search" type="search" placeholder="Energy, floor, zoning…" /></label>
            </fieldset>
            <p class="small-note">Subtype examples: {{ subtypes[category].join(', ') }}. Parking and garages belong to Land. Choose one primary category and retain secondary functions. Unknown subtypes must survive reads and unrelated edits. Projects and portfolios require components; each component keeps its own functions and certificates.</p>
            <NuxtLink :to="pathFor(locale, 'publication')" class="text-link">Explore sourced publication checks<SiteIcon name="arrow" /></NuxtLink>
          </section>
          <section class="spec-section" aria-labelledby="base-title">
            <p class="eyebrow">02 / Standard first</p><h2 id="base-title">Do not hide the basics in custom fields.</h2>
            <div class="standard-grid">
              <article><code>d · title · summary · content</code><p>Stable publisher-owned ID, useful default-language title and Markdown description. The profile requires a title and description; NIP-99 metadata recommendations remain distinct.</p></article>
              <article><code>price · location · image · g</code><p>Amount, currency, optional rental period, readable location, repeated image URLs and public geohashes stay standard NIP-99 tags.</p></article>
              <article><code>published_at · status · t</code><p>Original publication time, standard active/sold status where appropriate, and discoverable topics such as real-estate. Detailed availability is an extension.</p></article>
            </div>
          </section>
          <section class="spec-section" aria-labelledby="registry-title">
            <p class="eyebrow">03 / Optional extension registry</p><h2 id="registry-title">The inputs, down to the wire.</h2>
            <p>Every entry maps to <code>["vastgoed", "key", "value"]</code>. Numeric and boolean values become strings on the wire. Repeatable inputs use repeated tags, not comma-separated values.</p>
            <p class="small-note">{{ visibleFields.length }} applicable fields. “Observed” means the concept appears on a public example, sometimes only in its description. It does not mean the portal exposes an input with this exact name or requires it.</p>
            <p v-if="!visibleFields.length" role="status">No matching fields. Try a different search or category.</p>
            <details v-for="group in groups" :key="group" class="field-group" open>
              <summary>{{ group }}<span>{{ visibleFields.filter(field => field.group === group).length }} inputs</span></summary>
              <article v-for="field in visibleFields.filter(field => field.group === group)" :key="field.key" class="field-row">
                <div><h3>{{ field.label }}</h3><code>{{ field.key }}</code></div>
                <div><span class="field-type">{{ field.type }}{{ field.repeat ? ' · repeatable' : '' }} · {{ field.scope }}</span><p v-if="field.unit">Unit: {{ field.unit }}</p><p v-if="field.options">{{ field.options.join(' / ') }}</p><p>{{ field.requirement || 'Optional unless a conditional publication rule requires it. Omit unknown values.' }}</p><p>Wire example: <code>{{ JSON.stringify(['vastgoed', field.key, Array.isArray(field.example) ? field.example[0] : field.example]) }}</code></p><a v-for="sourceId in field.sourceIds" :key="sourceId" :href="`#source-${sourceId}`">Source: {{ sourceId }}</a><span v-if="!field.sourceIds?.length" class="small-note">Proposed field / mapping; not proof of a mandatory portal input.</span></div>
              </article>
            </details>
            <p class="draft-notice">The 0.2 authoring schema uses exact string values and must be combined with the conditional rule evaluator. It does not validate signatures, authenticity, every local obligation, or rendered advertising. The original 0.1 normalized-field schema remains available separately.</p>
          </section>
        </template>

        <section v-if="topic === 'publication'" class="spec-section prose">
          <p class="eyebrow">Unified BE + NL / client contract</p><h2>Generate the form. Explain every requirement.</h2>
          <p>One registry defines shared property inputs. Four jurisdiction packs describe selected verified duties, their conditions, sources and stage. An advertised requirement is not the same as a document needed at signing: Dutch WWS calculations are contract-stage checks; Flemish flood disclosures depend on the transaction and actual lease duration.</p>
          <fieldset class="spec-controls" :disabled="!ready">
            <label>Publication jurisdiction<select v-model="jurisdiction"><option v-for="code in jurisdictionCodes" :key="code">{{ code }}</option></select></label>
            <label>Publication category<select v-model="category"><option v-for="item in categories" :key="item">{{ item }}</option></select></label>
            <label>Publication transaction<select v-model="transaction"><option value="sale">Sale</option><option value="rent">Rent</option></select></label>
          </fieldset>
          <PublicationRequirements :jurisdiction="jurisdiction" :category="category" :transaction="transaction" />
        </section>

        <section v-if="topic === 'multilingual'" class="spec-section prose">
          <p class="eyebrow">01 / Languages are content, not identities</p><h2>Keep one property address.</h2>
          <p>Do not create a new <code>d</code> for every translation. A listing keeps the same author, kind and identifier. The standard title, summary and Markdown content contain the publisher's default language, so an ordinary NIP-99 client can read it.</p>
          <pre><code>["vastgoed-language", "en"]
["vastgoed-i18n", "nl-BE", "Huis in Genk", "Een voorbeeld", "## Omschrijving\n\nEen huis met tuin."]
["vastgoed-i18n", "fr-BE", "Maison à Genk", "Un exemple", "## Description\n\nUne maison avec jardin."]</code></pre>
          <h3>Reader selection</h3><ol><li>Match the requested BCP 47 language tag, case-insensitively.</li><li>Otherwise match its base language: prefer a bare-language translation, then the default if it shares that base, then the first eligible translation in tag order.</li><li>Otherwise show the default-language standard content, unchanged. Always label the actual selected language.</li></ol>
          <p>Each translation is a complete five-element tag: tag name, language, title, summary and Markdown. Empty summary is allowed; title and description are not. No same-language duplicate of the default text. Conflicting translations must be reported and skipped, not silently chosen.</p>
          <p>The reference <code>selectPresentation()</code> returns the selected title, summary and description together, with actual language, fallback reason and diagnostics. Clients must not mix a Dutch title with a French description or translate shared price/measurement facts independently.</p>
          <h3>Publisher workflow</h3><p>Choose an original/default language. Add any number of optional translations. When the original changes, the editor must ask the publisher to review translations before republishing; remove unreviewed alternate texts from the new version rather than presenting them as current. This draft has no automatic translation service or wire-level translation-review metadata.</p>
          <p>Localize prose, not machine field names, currencies, numeric notation or property identity. Clearly label machine translations in the publishing experience, and require human review of price, legal terms and measurements.</p>
        </section>

        <section v-if="topic === 'location-media'" class="spec-section prose">
          <p class="eyebrow">01 / Public location, deliberate precision</p><h2>Share only the location you intend.</h2>
          <pre><code>["location", "Genk, Limburg, BE"]
["g", "u"]
["g", "u1"]
["g", "u15"]
["vastgoed", "location_precision", "municipality"]</code></pre>
          <p>Geohashes use lowercase standard geohash encoding. A finer hash reveals a smaller cell. Publish explicit coarse prefixes if you want coarse discovery: NIP-01 tag filters match exact values, not prefixes or map radii. <code>{"kinds":[30402],"#t":["real-estate"],"#g":["u15"]}</code> is an example filter, not a geographic boundary guarantee. Cover neighbouring cells and filter results locally for a real radius search.</p>
          <p>Optional latitude and longitude are WGS84 decimal degrees and must appear together with a precision declaration. For coarse publication, use a publisher-approved representative point or omit coordinates entirely. Never include a hidden precise address in another tag, media EXIF, filename, description or document. Geohashes are not encryption.</p>
          <h2>Images stay ordinary image tags.</h2>
          <pre><code>["image", "https://vastgoed.org/images/brick-house.webp", "1672x941"]
["vastgoed", "floor_plan", "https://example.com/public/floor-plan.png"]
["vastgoed", "virtual_tour", "https://example.com/public/tour"]</code></pre>
          <p>Repeat <code>image</code> for each photo in gallery order; this profile treats the first as the cover. Dimensions are optional width×height in pixels, encoded with an ASCII <code>x</code>. Do not embed binary media or signed/private upload URLs. Blossom is a possible storage implementation, not a required NIP-99 transport.</p>
          <p>Only publish media you have permission to share. Sanitize Markdown, disallow unsafe URL schemes, avoid automatic server-side fetches to arbitrary destinations, constrain redirects and payload sizes, and protect against SSRF. Render remote media with an explicit privacy policy; images can track viewers. A missing image must not make the listing unreadable.</p>
        </section>

        <section v-if="topic === 'compatibility'" class="spec-section prose">
          <p class="eyebrow">01 / Additive, not a replacement</p><h2>The compatibility contract.</h2>
          <ol><li>Keep <code>kind:30402</code>, stable author and <code>d</code> on updates. Verify original event IDs/signatures before normalization.</li><li>Keep standard Markdown and NIP-99 tags useful without understanding any Vastgoed tag.</li><li>Retain raw signed events unchanged. Editing creates a new signed event, not a mutation of the old one.</li><li>Preserve unknown tags, extra tag elements, repeated values and future enum values during unrelated edits. Start from the original tags, not a whitelist model.</li><li>Do not interpret missing values as false or zero. Report conflicting singleton tags instead of first-wins or last-wins guesses.</li><li>Apply profile publishing requirements only to new profile output, never reject historical ordinary listings just for lacking extensions.</li></ol>
          <p><code>30403</code> is NIP-99's draft/inactive kind, but changing kind changes the address. It does not replace or remove the old <code>30402</code> event. Public drafts are not private storage; withdrawal and deletion need an explicit lifecycle workflow.</p>
          <h3>Explicit versioning, no silent upgrade</h3><p>The 0.1 registry, schema, examples and document remain unchanged. Version 0.2 adds publication context and scoped component tags, but preserves established tag meanings. The 0.2 authoring validator is not an acceptance filter for historical or ordinary NIP-99 events. Retain the original signed event and re-sign explicit edits; draft serialization is not a lossless imported-event editor.</p>
          <p><a href="/specification/property-profile.md">Original 0.1 document</a> · <a href="/specification/registry.json">Original registry</a> · <a href="/specification/fields.schema.json">Original schema</a> · <a href="/specification/examples.json">Original examples</a></p>
          <h2>Money without semantic surprises.</h2>
          <pre><code>["price", "46000", "EUR", "year"]
["vastgoed", "price_basis", "total"]
["vastgoed", "rate_amount", "46"]
["vastgoed", "rate_area", "1000"]</code></pre>
          <p>This means EUR 46,000/year total for 1,000 m2, with an additional EUR 46/m2/year rate. Currency and period come from the standard price. Never publish <code>EUR/m2</code> as a currency, or put a per-area rate in the standard price and make ordinary clients misread it as the total.</p>
          <p>Use decimal arithmetic and currency minor-unit rounding. Do not invent a total if the priced area is unknown. Price on request is not a zero-price offer: omit the standard price deliberately, disclose this exception to NIP-99's SHOULD guidance, and use <code>price_mode=on-request</code> plus readable prose. Explicitly state VAT, charges and priced scope.</p>
          <h3>Implementation acceptance checks</h3><p>The full document defines compatibility vectors for minimal legacy listings, unknown/repeated tags, future versions, conflicting data, language fallback, pricing, coarse geo publication and signed-event immutability. Passing local template tests is not proof of interoperability with an independent signer, relay or client.</p>
        </section>

        <section class="spec-section" aria-labelledby="example-title">
          <p class="eyebrow">Interactive / unsigned event template</p><h2 id="example-title">See what a client receives.</h2>
          <fieldset class="spec-controls" :disabled="!ready">
            <label>Property<select v-model="category"><option v-for="item in categories" :key="item">{{ item }}</option></select></label>
            <label>Offer<select v-model="transaction"><option value="sale">Sale</option><option value="rent">Rent / month</option></select></label>
            <label>Example jurisdiction<select v-model="jurisdiction"><option v-for="code in jurisdictionCodes" :key="code">{{ code }}</option></select></label>
            <label>Amount<input v-model="amount" inputmode="decimal" pattern="[0-9]+(\.[0-9]+)?" /></label>
            <label>Currency<select v-model="currency"><option>EUR</option><option>USD</option><option>GBP</option></select></label>
          </fieldset>
          <label class="extension-toggle"><input v-model="extended" :disabled="!ready" type="checkbox" />Include proposed Vastgoed fields and translations</label>
          <p class="small-note">Illustrative values only, not a real offer. Amount input is a preview, not a production validator. All tag elements are strings; content is Markdown. No pubkey, id or sig: a signer must complete and sign the event before publishing.</p>
          <div class="json-toolbar"><span>NIP-99 / kind 30402</span><button :disabled="!ready" @click="copyJson">Copy JSON</button></div>
          <p role="status" class="small-note">{{ copied }}</p>
          <pre class="event-json"><code>{{ json }}</code></pre>
          <div class="fallback-preview">
            <label>Preferred reader language<select v-model="readerLanguage" :disabled="!ready"><option value="nl-BE">Nederlands (BE)</option><option value="fr-BE">Français (BE)</option><option value="fr-CA">Français (CA), base-language fallback</option><option value="en">English</option><option value="de">Deutsch, default fallback</option></select></label>
            <h3>Selected listing presentation</h3><p data-testid="actual-language">Actual language: {{ actualLanguage || 'unresolved (standard fallback)' }} · {{ presentation.fallback }}</p><h4 :lang="actualLanguage">{{ presentation.title }}</h4><p :lang="actualLanguage">{{ presentation.summary }}</p><pre data-testid="selected-description" :lang="actualLanguage">{{ displayDescription }}</pre>
            <p>With extensions disabled, all readers fall back to standard English content. Ordinary NIP-99 clients always see the standard title, description, total price and images, regardless of this preview's language selector.</p>
          </div>
        </section>
        <section class="spec-section sources" aria-labelledby="sources-title">
          <p class="eyebrow">Research / checked 1 December 2026</p><h2 id="sources-title">Evidence, not assumed parity.</h2>
          <p>Public examples informed the input inventory. Private publishing forms and every listing subtype have not been audited. Zimmo coverage is outstanding, not silently marked complete. Proposed mappings are our design, not portal APIs.</p>
          <article v-for="source in [...regulatorySources, ...sources]" :id="`source-${source.id}`" :key="source.id"><a :href="source.url">{{ source.label }}<SiteIcon name="diagonal" /></a><p>{{ source.note }}</p></article>
          <p class="draft-notice">Legal disclosure obligations vary by region, transaction and property. This registry is not legal advice. Verify current official rules and publisher input/export documentation before claiming production compliance or complete Zimmo / Immoweb / Funda parity.</p>
        </section>
      </main>
    </div>
  </div>
</template>

<style scoped>
.spec-layout { display: grid; grid-template-columns: 220px minmax(0, 1fr); gap: clamp(24px, 5vw, 72px); padding-block: 56px 100px; align-items: start; }
.spec-sidebar { position: sticky; top: 110px; }
.spec-sidebar nav { display: grid; }
.spec-sidebar nav a { display: flex; justify-content: space-between; gap: 8px; padding: 12px 6px; border-bottom: 1px solid var(--line); font-size: 13px; }
.spec-sidebar a[aria-current] { background: var(--soft); font-weight: 700; }
.spec-sidebar .spec-languages { display: flex; gap: 16px; margin-block: 24px 12px; }
.spec-related { margin-top: 24px; }
.spec-content { min-width: 0; }
h1 { font-size: clamp(38px, 5vw, 68px); line-height: 1.1; letter-spacing: -2px; max-width: 850px; }
h2 { font-size: clamp(26px, 3vw, 36px); letter-spacing: -1px; line-height: 1.2; margin-bottom: 20px; }
h3 { font-size: 17px; margin-bottom: 10px; }
.spec-lead { font-size: 19px; line-height: 1.7; margin-block: 26px; max-width: 720px; }
.draft-notice { padding: 20px; background: var(--soft); border-left: 3px solid #87927b; font-size: 13px; margin-top: 24px; }
.spec-downloads { display: flex; flex-wrap: wrap; gap: 12px 24px; padding-block: 24px; border-bottom: 1px solid var(--line); }
.spec-downloads a, .sources a { display: inline-flex; gap: 10px; align-items: center; font-size: 13px; text-decoration: underline; text-underline-offset: 4px; }
.spec-section { margin-top: 64px; scroll-margin-top: 100px; }
.spec-section > p { margin-block: 18px; }
.category-buttons { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-block: 28px; }
.category-buttons button { display: flex; justify-content: space-between; gap: 10px; border: 1px solid var(--line); padding: 18px; text-align: left; text-transform: capitalize; background: var(--paper); }
.category-buttons button[aria-pressed=true] { background: var(--ink); color: var(--paper); }
.spec-controls { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin: 24px 0; padding: 0; border: 0; min-width: 0; }
label { display: flex; flex-direction: column; gap: 8px; font-size: 13px; font-weight: 600; }
input, select { width: 100%; min-width: 0; border: 1px solid #acb2a1; border-radius: 4px; padding: 12px; font: inherit; background: var(--paper); color: var(--ink); }
.small-note { font-size: 12px; line-height: 1.7; color: var(--muted); }
.standard-grid { display: grid; gap: 12px; }
.standard-grid article { padding: 22px; background: var(--soft); }
.standard-grid p { margin-top: 12px; font-size: 14px; }
code { font-size: 12px; overflow-wrap: anywhere; }
.field-group { border-top: 1px solid var(--line); }
.field-group summary { display: flex; justify-content: space-between; cursor: pointer; gap: 14px; padding-block: 20px; font-weight: 700; }
.field-group summary span { font-size: 12px; font-weight: 400; }
.field-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr); gap: 20px; padding: 22px 10px; border-top: 1px solid var(--line); }
.field-row h3 { font-size: 15px; text-transform: capitalize; }
.field-row p, .field-row a { font-size: 12px; margin-block: 6px; }
.field-row a { text-decoration: underline; }
.field-type { display: inline-block; font-size: 11px; background: var(--soft); padding: 3px 8px; border-radius: 3px; }
pre { max-width: 100%; overflow-x: auto; padding: 24px; background: #192b25; color: #eef2df; font-size: 12px; line-height: 1.8; border-radius: 4px; margin-block: 20px; }
pre code { overflow-wrap: normal; }
.event-json { max-height: 620px; margin-top: 0; }
.json-toolbar { display: flex; justify-content: space-between; align-items: center; gap: 12px; background: var(--soft); padding: 12px 18px; font-size: 12px; }
.json-toolbar button { padding: 8px 12px; border: 1px solid var(--line); }
.extension-toggle { display: flex; flex-direction: row; align-items: center; gap: 12px; margin-bottom: 18px; }
.extension-toggle input { width: 18px; height: 18px; flex-shrink: 0; }
.fallback-preview { padding: 24px; border: 1px solid var(--line); }
.fallback-preview h3 { margin-top: 24px; }
.fallback-preview pre { white-space: pre-wrap; overflow-wrap: anywhere; }
.fallback-preview p { font-size: 13px; }
.prose h2:not(:first-of-type), .prose h3 { margin-top: 36px; }
.prose ol { padding-left: 22px; }
.prose li { margin-block: 16px; color: var(--muted); }
.sources article { padding-block: 22px; border-bottom: 1px solid var(--line); scroll-margin-top: 110px; }
.sources article p { font-size: 13px; margin-top: 10px; }
@media (max-width: 900px) { .spec-layout { grid-template-columns: 180px minmax(0, 1fr); gap: 24px; } }
@media (max-width: 760px) {
  .spec-layout { display: block; padding-top: 28px; }
  .spec-sidebar { position: static; margin-bottom: 40px; }
  .spec-sidebar nav { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 12px; }
  .spec-related { display: none !important; }
  .spec-section { margin-top: 44px; }
  .field-row { grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .spec-controls { grid-template-columns: minmax(0, 1fr); }
  .header-inner > .text-link { font-size: 11px; max-width: 120px; }
  pre { padding: 16px; }
  h1 { letter-spacing: -1px; }
}
</style>
