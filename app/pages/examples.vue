<script setup lang="ts">
import { content, locales } from "~/data/content";
import { listingExamples } from "~/data/listing-examples";
import { clientFields, publicationCategories, publicationSubtypes, type PublicationCategory } from "~/data/publication-fields";
import { toEventTemplate } from "~/data/publication-codec";
import { evaluateCondition } from "~/data/publication-validation";
import type { Condition, Facts } from "~/data/publication-types";

definePageMeta({ path: "/:locale(nl|en|fr|de)?/examples" });
const route = useRoute();
const router = useRouter();
const locale = computed(() => locales.find(item => item.code === route.params.locale)?.code ?? "nl");
const t = computed(() => content[locale.value]);
const prefix = computed(() => route.params.locale ? `/${locale.value}` : "");
const home = computed(() => prefix.value || "/");
const pathFor = (code: string) => `${code === "nl" ? "" : `/${code}`}/examples`;
// Route state is also available during SSR: no client-only default or hydration swap.
const selected = computed(() => listingExamples.find(item => item.id === route.query.example) ?? listingExamples[0]!);
const draft = computed(() => selected.value.draft);
const selectedIndex = computed(() => listingExamples.indexOf(selected.value) + 1);
const jsonMode = ref<"authoring" | "event">("authoring");
const json = computed(() => JSON.stringify(jsonMode.value === "authoring" ? draft.value : toEventTemplate(draft.value), null, 2));
const notice = ref("");
const ready = ref(false);
onMounted(() => { ready.value = true; });
const catalogueCategory = ref<PublicationCategory>("residential");
const catalogueSubtype = ref("");
const fieldRegistry = new Map(clientFields.map(field => [field.key, field]));
const categoryLabels: Record<string, string> = { land: "Land", residential: "Residential", commercial: "Commercial", industrial: "Industrial" };
const formatLabel = (value: string) => value.replaceAll("_", " ").replaceAll("-", " ");
const blocks = (text: string) => text.split(/\n\s*\n/).filter(Boolean).map(text => ({ heading: /^#{1,6}\s/.test(text), text: text.replace(/^#{1,6}\s+/, "") }));

function factGroups(facts: Facts) {
  const groups = new Map<string, { key: string; label: string; values: string[]; unit?: string }[]>();
  for (const [key, value] of Object.entries(facts)) {
    const field = fieldRegistry.get(key);
    const group = field?.group ?? "Other details";
    const rows = groups.get(group) ?? [];
    let unit = field?.unit?.replaceAll("listing currency", draft.value.price?.currency ?? "listing currency").replaceAll("same currency as price", draft.value.price?.currency ?? "same currency as price")
      .replaceAll("charges_frequency", String(draft.value.facts.charges_frequency ?? "unspecified charge period"))
      .replaceAll("leasehold_frequency", String(draft.value.facts.leasehold_frequency ?? "unspecified ground-rent period"));
    if (key === "rate_amount" && draft.value.price?.frequency) unit += ` / ${draft.value.price.frequency}`;
    if (["service_charges", "association_fees"].includes(key)) unit += ` / ${draft.value.facts.charges_frequency ?? "unspecified charge period"}`;
    rows.push({ key, label: field?.label ?? formatLabel(key), values: Array.isArray(value) ? value : [value], unit });
    groups.set(group, rows);
  }
  return [...groups].map(([label, rows]) => ({ label, rows }));
}
const facts = computed(() => factGroups(draft.value.facts));
const metadata = computed(() => Object.entries(draft.value).filter(([key]) => !["title", "summary", "description", "location", "price", "facts", "images", "translations", "components"].includes(key)));
const catalogueFields = computed(() => clientFields.filter(field => (field.categories?.includes(catalogueCategory.value) || field.key === "subtype" || field.key === "condition")
  && (!catalogueSubtype.value || !field.appliesWhen || evaluateCondition(field.appliesWhen, { category: catalogueCategory.value, subtype: catalogueSubtype.value }) !== false)));
const matchingExamples = computed(() => listingExamples.filter(item => item.draft.facts.category === catalogueCategory.value && item.draft.facts.subtype === catalogueSubtype.value));
watch(catalogueCategory, () => { catalogueSubtype.value = ""; });
watch([() => selected.value.id, jsonMode], () => { notice.value = ""; });

function describeCondition(condition: Condition): string {
  if ("all" in condition) return condition.all.map(describeCondition).join(" and ");
  if ("any" in condition) return condition.any.map(describeCondition).join(" or ");
  if ("not" in condition) return `not (${describeCondition(condition.not)})`;
  return `${fieldRegistry.get(condition.field)?.label ?? formatLabel(condition.field)} ${condition.op === "exists" ? "is present" : `${condition.op} ${Array.isArray(condition.value) ? condition.value.join(" / ") : condition.value ?? ""}`}`;
}
async function selectExample(id: string) {
  await router.replace({ query: { ...route.query, example: id }, hash: route.hash });
}
function selectCombination(category: string, transaction: string) {
  const example = listingExamples.find(item => item.draft.facts.category === category && item.draft.facts.transaction === transaction);
  if (example) void selectExample(example.id);
}
function navigateJsonTabs(event: KeyboardEvent) {
  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
  event.preventDefault();
  jsonMode.value = event.key === "Home" ? "authoring" : event.key === "End" ? "event" : jsonMode.value === "authoring" ? "event" : "authoring";
  document.getElementById(jsonMode.value === "authoring" ? "authoring-tab" : "event-tab")?.focus();
}
async function copyJson() {
  const label = `${selected.value.label}: ${jsonMode.value === "authoring" ? "authoring object" : "unsigned event"}`;
  try { await navigator.clipboard.writeText(json.value); notice.value = `${label} copied.`; }
  catch { notice.value = "Clipboard unavailable. You can select the JSON text or download the file."; }
}
function downloadSelected() {
  const url = URL.createObjectURL(new Blob([json.value + "\n"], { type: "application/json" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${selected.value.id}-${jsonMode.value}.json`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  notice.value = `Download prepared: ${selected.value.label}, ${jsonMode.value === "authoring" ? "authoring object" : "unsigned event"}.`;
}
useHead(() => ({
  htmlAttrs: { lang: locale.value },
  title: "Listing examples | Vastgoed.org",
  link: [
    { rel: "canonical", href: `https://vastgoed.org${pathFor(locale.value)}` },
    ...locales.map(item => ({ rel: "alternate" as const, type: "text/html", hreflang: item.code, href: `https://vastgoed.org${pathFor(item.code)}` })),
    { rel: "alternate", type: "text/html", hreflang: "x-default", href: "https://vastgoed.org/examples" },
  ],
}));
useSeoMeta({ description: "Eight fictional property listings. Explore sale and rental examples across four categories, inspect every fact and download the unsigned JSON." });
</script>

<template>
  <div class="examples-page">
    <a class="skip-link" href="#examples-content">{{ t.nav.skip }}</a>
    <header class="site-header">
      <div class="examples-container examples-header">
        <NuxtLink :to="home" class="brand-link" aria-label="Vastgoed.org"><BrandMark /></NuxtLink>
        <nav class="header-links" aria-label="Page navigation" lang="en">
          <NuxtLink :to="home">Home</NuxtLink>
          <NuxtLink :to="`${prefix}/specification`">Specification <span aria-hidden="true">↗</span></NuxtLink>
        </nav>
      </div>
    </header>

    <main id="examples-content" class="examples-container" lang="en">
      <section class="examples-hero" aria-labelledby="examples-title">
        <div>
          <p class="eyebrow"><span class="status-dot" /> The listing collection / NIP-99</p>
          <h1 id="examples-title">Real structure.<br /><span>Imaginary places.</span></h1>
          <p class="hero-intro">From a place to call home to room for a business. Explore how one open publishing model brings very different properties together.</p>
          <a class="bundle-link" href="/specification/listing-examples.json" download>Download the complete collection <span>.json</span><SiteIcon name="diagonal" /></a>
        </div>
        <div class="collection-index" aria-label="Eight examples, four categories, two transactions">
          <span class="giant-count">{{ String(listingExamples.length).padStart(2, '0') }}<span aria-hidden="true">*</span></span>
          <div class="count-caption"><span>Curated examples</span><span>04 categories<br />Sale + rent</span></div>
        </div>
      </section>

      <section class="collection" aria-labelledby="collection-title">
        <div class="section-topline"><p id="collection-title" class="eyebrow">01 / Choose a starting point</p><p>Fictional data. Real field mappings.</p></div>
        <div class="collection-controls">
          <fieldset class="transaction-control" :disabled="!ready"><legend>Transaction</legend>
            <button v-for="transaction in ['sale', 'rent']" :key="transaction" :aria-pressed="draft.facts.transaction === transaction" @click="selectCombination(String(draft.facts.category), transaction)">{{ transaction === 'sale' ? 'For sale' : 'For rent' }}</button>
          </fieldset>
          <fieldset class="category-control" :disabled="!ready"><legend>Property category</legend>
            <button v-for="category in publicationCategories" :key="category" :aria-pressed="draft.facts.category === category" @click="selectCombination(category, String(draft.facts.transaction))">{{ categoryLabels[category] ?? formatLabel(category) }}</button>
          </fieldset>
        </div>
        <div class="example-grid" aria-label="All eight curated examples">
          <button v-for="(example, index) in listingExamples" :key="example.id" :disabled="!ready" class="example-card" :class="{ 'is-selected': selected.id === example.id }" :aria-pressed="selected.id === example.id" aria-controls="selected-workspace" @click="selectExample(example.id)">
            <span class="card-top"><span>{{ String(index + 1).padStart(2, '0') }}</span><span>{{ example.draft.facts.transaction === 'rent' ? 'For rent' : 'For sale' }}</span><span class="selection-dot" aria-hidden="true" /></span>
            <span class="card-label">{{ example.label }}</span>
            <span class="card-subtype">{{ formatLabel(String(example.draft.facts.subtype ?? example.draft.facts.category)) }} <span aria-hidden="true">↗</span></span>
          </button>
        </div>
      </section>

      <section id="selected-workspace" class="workspace-section" aria-labelledby="workspace-title">
        <div class="workspace-heading"><div><p class="eyebrow">02 / One draft. Two perspectives.</p><h2 id="workspace-title">The listing, inside and out.</h2></div><p role="status" class="selection-status">Example {{ String(selectedIndex).padStart(2, '0') }} / {{ String(listingExamples.length).padStart(2, '0') }}<br />{{ selected.label }}</p></div>
        <p class="curator-note">{{ selected.note }}</p>
        <div class="workspace">
          <article class="listing-preview" aria-labelledby="preview-title">
            <div class="architectural-scene" :class="`scene-${draft.facts.category}`" aria-hidden="true">
              <span class="scene-orbit" /><span class="scene-ground" /><span class="scene-plot" /><span class="scene-building"><i /><i /><i /><i /><i /><i /></span><span class="scene-tree" />
              <span class="scene-label">{{ categoryLabels[String(draft.facts.category)] ?? draft.facts.category }} / study {{ String(selectedIndex).padStart(2, '0') }}</span>
              <span class="scene-caption">Illustration, not property imagery</span>
            </div>
            <div class="preview-body">
              <p class="eyebrow">{{ draft.facts.transaction === 'rent' ? 'For rent' : 'For sale' }} / {{ draft.facts.subtype }}</p>
              <h3 id="preview-title" class="listing-title" :lang="draft.language">{{ draft.title }}</h3>
              <p v-if="draft.location" class="listing-location">{{ draft.location }}</p>
              <p v-if="draft.price" class="listing-price"><span>{{ draft.price.amount }}</span> {{ draft.price.currency }}<span v-if="draft.price.frequency" class="price-period"> / {{ draft.price.frequency }}</span></p>
              <p v-else class="listing-location">Price not supplied</p>
              <p v-if="draft.summary" class="listing-summary" :lang="draft.language">{{ draft.summary }}</p>
              <div class="listing-description" :lang="draft.language"><template v-for="(block, index) in blocks(draft.description)" :key="index"><h4 v-if="block.heading">{{ block.text }}</h4><p v-else>{{ block.text }}</p></template></div>
              <section v-for="group in facts" :key="group.label" class="fact-group"><h4>{{ group.label }}</h4><dl><div v-for="row in group.rows" :key="row.key"><dt>{{ row.label }}</dt><dd><span v-for="(value, index) in row.values" :key="index" class="fact-value">{{ value }}<small v-if="row.unit"> {{ row.unit }}</small></span></dd></div></dl></section>
              <section v-for="component in draft.components" :key="component.id" class="component-details"><h4>Component / {{ component.id }}</h4><div v-for="group in factGroups(component.facts)" :key="group.label" class="fact-group"><h5>{{ group.label }}</h5><dl><div v-for="row in group.rows" :key="row.key"><dt>{{ row.label }}</dt><dd><span v-for="(value, index) in row.values" :key="index" class="fact-value">{{ value }}<small v-if="row.unit"> {{ row.unit }}</small></span></dd></div></dl></div></section>
              <details class="supporting-details"><summary>Publication metadata &amp; supplied media</summary><dl><div v-for="([key, value]) in metadata" :key="key"><dt>{{ formatLabel(key) }}</dt><dd>{{ Array.isArray(value) ? value.join(', ') : value }}</dd></div></dl><p v-if="!draft.images?.length">No property images supplied. The drawing above is decorative.</p><div v-for="(image, index) in draft.images" :key="index" class="media-reference"><span>Image {{ index + 1 }} (not loaded)</span><code>{{ image.url }}</code><span v-if="image.dimensions">{{ image.dimensions }}</span></div></details>
              <details v-for="translation in draft.translations" :key="translation.language" class="supporting-details"><summary>Translation / {{ translation.language }}</summary><div :lang="translation.language"><h4>{{ translation.title }}</h4><p v-if="translation.summary">{{ translation.summary }}</p><template v-for="(block, index) in blocks(translation.description)" :key="index"><h5 v-if="block.heading">{{ block.text }}</h5><p v-else class="translation-text">{{ block.text }}</p></template></div></details>
              <p class="fiction-notice"><span aria-hidden="true">*</span> Fictional example, not an offer. All prices, locations, measurements and disclosures are illustrative. No verified property, publisher authority or legal compliance is implied.</p>
            </div>
          </article>

          <aside class="json-panel" aria-labelledby="json-title">
            <div class="json-heading"><p id="json-title" class="eyebrow">The source / JSON</p><span>Unsigned</span></div>
            <div class="json-tabs" role="tablist" aria-label="JSON representation" @keydown="navigateJsonTabs">
              <button id="authoring-tab" :disabled="!ready" role="tab" :aria-selected="jsonMode === 'authoring'" :tabindex="jsonMode === 'authoring' ? 0 : -1" aria-controls="json-output" @click="jsonMode = 'authoring'"><span>Authoring object</span></button>
              <button id="event-tab" :disabled="!ready" role="tab" :aria-selected="jsonMode === 'event'" :tabindex="jsonMode === 'event' ? 0 : -1" aria-controls="json-output" @click="jsonMode = 'event'"><span>Unsigned event</span></button>
            </div>
            <p class="json-explanation">{{ jsonMode === 'authoring' ? 'The typed publication draft. Facts remain exact strings; omitted values are not invented.' : 'Generated by toEventTemplate(). A signer must supply created_at, pubkey, id and sig before publication.' }}</p>
            <div class="json-actions"><button :disabled="!ready" @click="copyJson">Copy JSON <SiteIcon name="copy" /></button><button :disabled="!ready" @click="downloadSelected">Download selected <SiteIcon name="diagonal" /></button></div>
            <p class="copy-status" role="status" aria-live="polite">{{ notice }}</p>
            <pre id="json-output" role="tabpanel" :aria-labelledby="jsonMode === 'authoring' ? 'authoring-tab' : 'event-tab'" tabindex="0"><code>{{ json }}</code></pre>
            <p class="json-footnote">Same draft as the preview. No signature, no relay submission, no external image requests.</p>
          </aside>
        </div>
      </section>

      <section class="subtype-section" aria-labelledby="subtype-title">
        <div class="catalogue-intro"><p class="eyebrow">03 / Beyond the collection</p><h2 id="subtype-title">Eight examples.<br />A much wider vocabulary.</h2><p>A houseboat is not a warehouse. A building plot is not a woodland. Browse the registry's subtype vocabulary without mistaking it for a catalogue of fully worked examples.</p><NuxtLink :to="`${prefix}/specification`" class="text-link">Read the field specification <SiteIcon name="arrow" /></NuxtLink></div>
        <div class="catalogue-browser">
          <label for="catalogue-category">Browse category</label><select id="catalogue-category" v-model="catalogueCategory" :disabled="!ready"><option v-for="category in publicationCategories" :key="category" :value="category">{{ categoryLabels[category] ?? formatLabel(category) }}</option></select>
          <p class="vocabulary-count">{{ publicationSubtypes[catalogueCategory].length }} suggested subtypes / open vocabulary</p>
          <div class="subtype-chips" aria-label="Suggested subtypes"><button v-for="subtype in publicationSubtypes[catalogueCategory]" :key="subtype" :aria-pressed="catalogueSubtype === subtype" @click="catalogueSubtype = catalogueSubtype === subtype ? '' : subtype">{{ formatLabel(subtype) }}</button></div>
          <div v-if="catalogueSubtype" class="subtype-result" role="status"><p><strong>{{ formatLabel(catalogueSubtype) }}</strong></p><template v-if="matchingExamples.length"><p>Curated examples for this subtype:</p><button v-for="example in matchingExamples" :key="example.id" @click="selectExample(example.id)">{{ example.label }} <span aria-hidden="true">↗</span></button></template><p v-else>No curated example for this subtype. The vocabulary supports more property types than these eight drafts demonstrate.</p></div>
          <details class="catalogue-fields"><summary>Category fields &amp; condition notes <span>{{ catalogueFields.length }}</span></summary><p>Registry guidance, not a subtype-specific legal checklist. Conditions depend on the actual property, transaction and jurisdiction.</p><div v-for="field in catalogueFields" :key="field.key" class="catalogue-field"><h4>{{ field.label }} <small v-if="field.unit">/ {{ field.unit }}</small></h4><code>{{ field.key }}</code><p v-if="field.options">Vocabulary: {{ field.options.join(' / ') }}</p><p v-if="field.requirement">{{ field.requirement }}</p><p v-if="field.appliesWhen">Applies when {{ describeCondition(field.appliesWhen) }}.</p><p v-if="field.transaction">Transaction: {{ field.transaction }}.</p><p v-if="field.jurisdictions">Jurisdictions: {{ field.jurisdictions.join(', ') }}.</p></div></details>
        </div>
      </section>
      <footer class="examples-footer"><NuxtLink :to="home" aria-label="Vastgoed.org home"><BrandMark /></NuxtLink><p>An open foundation for property information.</p><nav :aria-label="t.nav.language"><NuxtLink v-for="item in locales" :key="item.code" :to="{ path: pathFor(item.code), query: route.query }" :lang="item.code" :aria-current="locale === item.code ? 'page' : undefined">{{ item.code.toUpperCase() }}</NuxtLink></nav></footer>
    </main>
  </div>
</template>

<style scoped>
.examples-page { --example-muted: #596552; }
.examples-container { width: calc(100% - 112px); max-width: 1600px; margin-inline: auto; }
.examples-header { display: flex; align-items: center; justify-content: space-between; min-height: 100px; gap: 24px; }
.header-links { display: flex; gap: 32px; font-size: 13px; }
.header-links a:hover, .bundle-link:hover, .examples-footer nav a:hover { text-decoration: underline; text-underline-offset: 5px; }
.examples-hero { display: grid; grid-template-columns: 1.65fr 1fr; gap: 70px; padding: 100px 0 90px; align-items: end; }
h1 { font-size: clamp(52px, 5.7vw, 91px); line-height: 1.07; letter-spacing: -.065em; font-weight: 550; }
h1 > span { color: #788369; }
.hero-intro { max-width: 550px; font-size: 18px; line-height: 1.8; margin-top: 32px; color: var(--example-muted); }
.bundle-link { display: inline-flex; align-items: center; flex-wrap: wrap; gap: 13px; margin-top: 32px; font-size: 13px; font-weight: 600; }
.bundle-link > span { color: var(--example-muted); font-weight: 400; }
.collection-index { border-top: 1px solid var(--ink); padding-top: 10px; max-width: 360px; width: 100%; justify-self: end; }
.giant-count { display: flex; justify-content: space-between; font-family: var(--heading); font-size: clamp(120px, 16vw, 250px); font-weight: 400; line-height: 1.12; letter-spacing: -.09em; }
.giant-count > span { color: #8d9e67; font-size: .43em; padding-top: 22px; letter-spacing: 0; }
.count-caption { display: flex; justify-content: space-between; font-size: 12px; line-height: 1.7; padding-top: 18px; border-top: 1px solid var(--line); }
.count-caption > span:last-child { color: var(--example-muted); }
.collection { border-top: 1px solid var(--line); padding-top: 28px; }
.section-topline, .workspace-heading { display: flex; align-items: start; justify-content: space-between; gap: 24px; }
.section-topline > p:last-child { font-size: 12px; }
.collection-controls { display: flex; align-items: center; flex-wrap: wrap; gap: 24px 48px; margin: 20px 0 30px; }
fieldset { margin: 0; padding: 0; border: 0; min-width: 0; }
legend { font-size: 11px; color: var(--example-muted); margin-bottom: 10px; }
.transaction-control { display: flex; flex-wrap: wrap; gap: 4px; }
.transaction-control button { padding: 11px 22px; background: var(--soft); border-radius: 3px; font-size: 13px; }
.transaction-control button[aria-pressed="true"] { background: var(--ink); color: var(--paper); }
.category-control { display: flex; flex-wrap: wrap; gap: 6px; }
.category-control button { padding: 10px 20px; font-size: 13px; border: 1px solid var(--line); background: transparent; border-radius: 30px; }
.category-control button[aria-pressed="true"] { border-color: var(--ink); background: var(--lime); }
.example-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.example-card { text-align: left; padding: 22px; border: 1px solid var(--line); background: transparent; min-height: 165px; display: flex; flex-direction: column; transition: background .15s, border-color .15s; border-radius: 3px; }
.example-card:hover { background: var(--soft); border-color: #9da88d; }
.example-card.is-selected { background: var(--lime); border-color: var(--ink); }
.card-top { display: flex; gap: 12px; align-items: center; font-size: 10px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 28px; width: 100%; }
.card-top > span:nth-child(2) { margin-left: auto; }
.selection-dot { width: 7px; height: 7px; border: 1px solid #879375; border-radius: 100%; }
.is-selected .selection-dot { background: var(--ink); border-color: var(--ink); }
.card-label { font-family: var(--heading); font-size: 17px; font-weight: 600; letter-spacing: -.5px; }
.card-subtype { font-size: 12px; display: flex; justify-content: space-between; gap: 10px; color: #55604d; margin-top: auto; padding-top: 8px; width: 100%; }
.workspace-section { padding-top: 100px; }
.workspace-heading h2, .catalogue-intro h2 { font-size: clamp(30px, 3vw, 44px); font-weight: 500; letter-spacing: -.05em; }
.workspace-heading .eyebrow { margin-bottom: 18px; }
.selection-status { font-size: 12px; text-align: right; padding-top: 4px; }
.curator-note { font-size: 14px; max-width: 780px; margin: 22px 0 32px; color: var(--example-muted); }
.workspace { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); align-items: start; border: 1px solid var(--line); border-radius: 5px; }
.listing-preview { min-width: 0; background: #fcfcf7; border-radius: 5px 0 0 5px; }
.architectural-scene { height: 330px; background: #e7ebdc; position: relative; overflow: hidden; border-radius: 5px 0 0 0; isolation: isolate; }
.architectural-scene::before { content: ""; position: absolute; inset: 0; background-image: linear-gradient(#7680600a 1px, transparent 1px), linear-gradient(90deg, #7680600a 1px, transparent 1px); background-size: 28px 28px; }
.scene-orbit { position: absolute; width: 170px; height: 170px; border-radius: 50%; background: #d3dda9; top: 30px; right: 15%; }
.scene-ground { position: absolute; left: 8%; right: 8%; bottom: 76px; height: 1px; background: #7e8d6a; transform: rotate(-8deg); }
.scene-building { position: absolute; display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; width: 190px; height: 148px; padding: 35px 25px 20px; background: #f7f6e8; border: 1px solid #52634b; bottom: 82px; left: 29%; transform: skewY(-8deg); box-shadow: 23px 15px 0 #bac6a3; }
.scene-building::before { content: ""; position: absolute; height: 68px; width: 136px; border-left: 1px solid #52634b; border-top: 1px solid #52634b; background: #f7f6e8; transform: rotate(45deg) skew(-19deg, -19deg); top: -34px; left: 26px; z-index: -1; }
.scene-building i { display: block; border: 1px solid #68755a; background: #c9d4b8; }
.scene-tree { position: absolute; bottom: 70px; left: 17%; height: 100px; border-left: 1px solid #52634b; }
.scene-tree::before { content: ""; position: absolute; width: 50px; height: 75px; border: 1px solid #7d8d64; border-radius: 50%; left: -26px; top: -32px; background: #b7c99599; }
.scene-label, .scene-caption { position: absolute; left: 24px; right: 24px; font-size: 9px; text-transform: uppercase; letter-spacing: 1.5px; }
.scene-label { top: 22px; }.scene-caption { bottom: 18px; color: #536247; }
.scene-commercial { background: #e5e8e0; }.scene-commercial .scene-building { width: 210px; height: 188px; bottom: 65px; padding: 20px; gap: 12px; }.scene-commercial .scene-building::before { display: none; }.scene-commercial .scene-building i { background: #b7c4b8; }.scene-commercial .scene-orbit { background: #d8dfc7; }
.scene-industrial { background: #e5e6db; }.scene-industrial .scene-building { width: 240px; height: 125px; left: 24%; grid-template-columns: 2fr 2fr 1fr; padding: 26px 18px 0; gap: 14px; background: repeating-linear-gradient(90deg, #e4e6d7 0 7px, #d6dac8 7px 8px); }.scene-industrial .scene-building::before { display: none; }.scene-industrial .scene-building i:nth-child(n+4) { display: none; }.scene-industrial .scene-building i { background: #b4bfa7; }.scene-industrial .scene-tree { display: none; }
.scene-land .scene-building { display: none; }.scene-land .scene-plot { position: absolute; width: 230px; height: 140px; left: 26%; bottom: 80px; border: 1px dashed #65784c; transform: rotate(-17deg) skew(20deg); background: repeating-linear-gradient(0deg, #a6bb7c44 0 15px, #a6bb7c77 15px 16px); }.scene-land .scene-tree { left: 71%; bottom: 100px; }.scene-land .scene-orbit { width: 125px; height: 125px; right: 24%; }
.preview-body { padding: 36px clamp(22px, 3vw, 48px); }
.preview-body > .eyebrow { font-size: 10px; margin-bottom: 15px; }
.listing-title { font-size: clamp(27px, 2.8vw, 39px); line-height: 1.22; font-weight: 500; letter-spacing: -1.5px; }
.listing-location { margin-top: 12px; font-size: 13px; }
.listing-price { color: var(--ink); margin: 24px 0; font-size: 15px; }.listing-price > span:first-child { font-family: var(--heading); font-size: 30px; letter-spacing: -1px; }.listing-price .price-period { color: var(--example-muted); font-size: 13px; }
.listing-summary { font-size: 15px; color: var(--ink); margin-bottom: 20px; }
.listing-description { margin-bottom: 30px; }.listing-description p, .translation-text { white-space: pre-line; font-size: 14px; line-height: 1.85; }.listing-description h4 { margin: 24px 0 10px; font-size: 17px; }.listing-description p + p { margin-top: 15px; }
.fact-group, .component-details { border-top: 1px solid var(--line); padding-top: 22px; margin-top: 26px; }
h4 { font-family: var(--heading); font-weight: 600; margin: 0 0 15px; font-size: 14px; }h5 { font: 600 13px var(--font); margin: 0 0 12px; }
dl { margin: 0; }dl > div { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 18px; padding: 10px 0; border-bottom: 1px solid #e6e8dd; font-size: 12px; }dt { color: var(--example-muted); }dd { margin: 0; text-align: right; overflow-wrap: anywhere; }.fact-value { display: block; }.fact-value + .fact-value { margin-top: 5px; }small { color: var(--example-muted); font-size: 11px; }
.supporting-details { margin-top: 28px; border-top: 1px solid var(--line); padding-top: 18px; font-size: 12px; }.supporting-details summary { cursor: pointer; margin-bottom: 16px; }.supporting-details p { margin-block: 12px; }.media-reference { display: grid; gap: 5px; margin-top: 15px; }.media-reference code { overflow-wrap: anywhere; }
.fiction-notice { background: var(--soft); padding: 20px; margin-top: 32px; font-size: 11px; line-height: 1.8; color: #526047; }.fiction-notice > span { font-size: 22px; margin-right: 5px; }
.json-panel { min-width: 0; padding: 30px; background: var(--ink); color: var(--paper); border-radius: 0 4px 4px 0; position: sticky; top: 100px; }
.json-heading { display: flex; justify-content: space-between; align-items: start; gap: 12px; }.json-heading .eyebrow { color: #dae5ce; margin-bottom: 25px; }.json-heading > span { border: 1px solid #6c7d65; border-radius: 20px; font-size: 10px; padding: 2px 9px; color: #e1edcd; }
.json-tabs { display: flex; gap: 22px; border-bottom: 1px solid #52654e; }.json-tabs button { background: transparent; padding: 0 0 14px; color: #bccbb2; font-size: 12px; border-bottom: 2px solid transparent; }.json-tabs button[aria-selected="true"] { color: var(--lime); border-color: var(--lime); }
.json-explanation { color: #ced7c7; font-size: 12px; line-height: 1.8; margin-top: 22px; min-height: 65px; }
.json-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 20px; }.json-actions button { background: #ffffff0b; border: 1px solid #7c8d70; color: var(--paper); padding: 10px 13px; display: inline-flex; gap: 15px; align-items: center; font-size: 11px; border-radius: 3px; }.json-actions button:hover { background: #ffffff16; }.json-actions .icon { width: 14px; height: 14px; }
.copy-status { color: var(--lime); font-size: 11px; min-height: 26px; margin-top: 10px; }
.json-panel pre { margin: 8px 0 0; padding: 24px 0; max-height: 720px; overflow: auto; font-size: 11px; line-height: 1.9; tab-size: 2; border-block: 1px solid #52654e; scrollbar-color: #7a8a6e var(--ink); }.json-panel code { font-family: "SFMono-Regular", Consolas, monospace; color: #e1ebcc; }.json-footnote { font-size: 10px; color: #ced7c7; margin-top: 18px; }
.subtype-section { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr); gap: 12%; padding: 100px 0; border-bottom: 1px solid var(--line); }.catalogue-intro > p:not(.eyebrow) { margin: 25px 0; font-size: 15px; max-width: 420px; color: var(--example-muted); }.catalogue-intro .text-link { font-size: 13px; }
.catalogue-browser { min-width: 0; }.catalogue-browser > label { display: block; font-size: 12px; margin-bottom: 10px; }.catalogue-browser select { font: inherit; color: var(--ink); width: 100%; border: 1px solid #b5bda8; border-radius: 3px; background: transparent; padding: 14px; }.catalogue-browser select:focus-visible { outline: 2px solid #67803c; outline-offset: 3px; }.vocabulary-count { font-size: 11px; margin: 15px 0; }.subtype-chips { display: flex; flex-wrap: wrap; gap: 7px; }.subtype-chips button { padding: 8px 13px; border-radius: 3px; background: var(--soft); font-size: 12px; }.subtype-chips button[aria-pressed="true"] { background: var(--ink); color: var(--paper); }.subtype-result { border-left: 2px solid #8e9e71; padding-left: 18px; margin-top: 24px; font-size: 12px; }.subtype-result p { margin-bottom: 8px; }.subtype-result button { display: block; background: transparent; text-align: left; padding: 7px 0; text-decoration: underline; text-underline-offset: 4px; }
.catalogue-fields { border-block: 1px solid var(--line); margin-top: 28px; font-size: 12px; }.catalogue-fields summary { cursor: pointer; padding: 18px 0; }.catalogue-fields summary > span { float: right; }.catalogue-field { padding: 20px 0; border-top: 1px solid var(--line); }.catalogue-field h4 { margin-bottom: 5px; }.catalogue-field code { font-size: 11px; }.catalogue-field p { margin-top: 8px; }.catalogue-fields > p { padding-bottom: 18px; }
.examples-footer { padding: 35px 0 45px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 24px; }.examples-footer :deep(.brand) { font-size: 23px; }.examples-footer :deep(.brand svg) { width: 25px; height: 30px; }.examples-footer p { font-size: 12px; }.examples-footer nav { display: flex; gap: 20px; font-size: 11px; }.examples-footer nav [aria-current="page"] { text-decoration: underline; text-underline-offset: 5px; }
button, p, h1, h2, h3, h4, h5, a, summary { overflow-wrap: anywhere; }
@media (min-width: 1600px) { .examples-hero { padding-block: 120px; }.example-card { min-height: 185px; }.architectural-scene { height: 380px; } }
@media (max-width: 1050px) { .examples-container { width: calc(100% - 64px); }.examples-hero { gap: 40px; padding-block: 70px; }.example-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }.json-panel { padding: 24px; }.preview-body { padding: 30px 24px; }.subtype-section { gap: 7%; }.scene-building { left: 23%; }.scene-industrial .scene-building { left: 18%; width: 200px; }.scene-land .scene-plot { left: 19%; width: 200px; } }
@media (max-width: 760px) { .examples-container { width: calc(100% - 40px); }.examples-header { min-height: 85px; }.header-links { gap: 16px; font-size: 11px; }.examples-header :deep(.brand) { font-size: 24px; }.examples-header :deep(.brand svg) { width: 27px; height: 32px; }.examples-hero { grid-template-columns: 1fr; gap: 44px; padding: 55px 0 50px; }h1 { font-size: clamp(45px, 9.5vw, 68px); }.hero-intro { font-size: 16px; margin-top: 24px; }.collection-index { display: flex; align-items: center; max-width: none; gap: 30px; padding-top: 15px; }.giant-count { font-size: 105px; min-width: 150px; }.giant-count > span { padding-top: 8px; }.count-caption { flex: 1; border-top: 0; gap: 15px; padding-top: 0; }.section-topline { display: block; }.section-topline .eyebrow { margin-bottom: 8px; }.collection-controls { margin-top: 25px; gap: 20px; }.category-control { gap: 5px; }.category-control button { padding: 9px 13px; font-size: 12px; }.example-card { padding: 18px; min-height: 160px; }.card-top { font-size: 9px; gap: 6px; }.card-label { font-size: 16px; }.workspace-section { padding-top: 65px; }.workspace-heading { display: block; }.selection-status { text-align: left; margin-top: 20px; }.curator-note { font-size: 13px; }.workspace { grid-template-columns: minmax(0, 1fr); }.listing-preview { border-radius: 5px 5px 0 0; }.architectural-scene { border-radius: 4px 4px 0 0; height: 300px; }.scene-building { left: 30%; }.scene-industrial .scene-building { left: 24%; width: 230px; }.scene-land .scene-plot { left: 28%; }.preview-body { padding: 30px 24px; }.listing-title { font-size: 32px; }.json-panel { position: static; border-radius: 0 0 4px 4px; padding: 28px 24px; }.json-panel pre { max-height: 540px; }.subtype-section { grid-template-columns: minmax(0, 1fr); gap: 35px; padding-block: 65px; }.catalogue-intro > p:not(.eyebrow) { max-width: 560px; }.examples-footer p { flex-basis: 100%; order: 2; }.bundle-link { font-size: 12px; } }
@media (max-width: 380px) { .examples-container { width: calc(100% - 32px); }.examples-header { gap: 12px; }.header-links { gap: 12px; font-size: 10px; }.header-links > a:first-child { display: none; }.examples-header :deep(.brand) { font-size: 23px; }h1 { font-size: 43px; }.giant-count { min-width: 115px; font-size: 88px; }.collection-index { gap: 18px; }.count-caption { font-size: 10px; gap: 10px; }.example-grid { gap: 8px; }.example-card { padding: 13px; }.card-label { font-size: 14px; }.card-top { letter-spacing: .3px; font-size: 8px; }.card-subtype { font-size: 10px; }.preview-body, .json-panel { padding: 25px 18px; }.json-tabs { gap: 18px; }.json-tabs button { font-size: 11px; }.listing-title { font-size: 28px; }.scene-building { left: 24%; width: 160px; }.scene-building::before { width: 113px; left: 23px; }.scene-industrial .scene-building { width: 190px; left: 18%; }.scene-land .scene-plot { width: 170px; left: 20%; }.scene-tree { left: 12%; }.scene-label, .scene-caption { left: 18px; font-size: 8px; }dl > div { gap: 10px; font-size: 11px; } }
@media (prefers-reduced-motion: reduce) { .example-card { transition: none; } }
</style>
