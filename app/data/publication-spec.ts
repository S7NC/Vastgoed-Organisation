import { sources as originalSources } from "./property-spec";
import { clientFields, publicationCategories, publicationSubtypes, publicationVersion, type PublicationCategory } from "./publication-fields";
import { coverageGaps, jurisdictionCodes, publicationRules, regulatorySources, type Jurisdiction } from "./publication-rules";
import { evaluateCondition, validatePublication } from "./publication-validation";
import { toEventTemplate } from "./publication-codec";
import type { PublicationDraft } from "./publication-types";

export const standardInputs = [
  { key: "identifier", wire: "d", required: true, description: "Stable publisher-owned listing ID; do not derive it from a mutable title or price." },
  { key: "language", wire: "vastgoed-language", required: true, description: "BCP 47 language of the default title, summary and Markdown description." },
  { key: "title", wire: "title", required: true, description: "Default-language title." },
  { key: "summary", wire: "summary", required: false, description: "Default-language short summary." },
  { key: "description", wire: "content", required: true, description: "Default-language Markdown: what is offered and by whom. Never replace with a JSON translation map." },
  { key: "status", wire: "status", required: false, description: "Standard NIP-99 active or sold. Detailed availability does not redefine these values; withdrawal needs a separate lifecycle." },
  { key: "price", wire: "price", required: false, description: "Total amount, currency and rental recurrence. Conditional requirements are separate from base NIP-99 guidance." },
  { key: "location", wire: "location", required: false, description: "Human-readable public location; a country or coarse locality does not satisfy every exact-address disclosure." },
  { key: "publishedAt", wire: "published_at", required: false, description: "Original publication timestamp in Unix seconds, encoded as a string." },
  { key: "images", wire: "image", required: false, description: "Ordered HTTPS URLs with optional widthxheight dimensions; first is cover under this profile." },
  { key: "geohashes", wire: "g", required: false, description: "Explicit lowercase public-resolution geohashes/prefixes for exact-match discovery." },
  { key: "translations", wire: "vastgoed-i18n", required: false, description: "Complete language/title/summary/Markdown bundles on the same listing address." },
  { key: "components", wire: "vastgoed-component", required: false, description: "Scoped building/unit facts, including separate certificate scopes; repeat [tag,id,key,stringValue]." },
];

const text = { type: "string", minLength: 1, pattern: "\\S" };
const url = { type: "string", format: "uri", pattern: "^https://[^/?#@]+(?:[/?#]|$)" };
const decimal = { type: "string", maxLength: 100, pattern: "^-?(?:0|[1-9][0-9]*)(?:\\.[0-9]*[1-9])?$", not: { const: "-0" } };
const factProperties = Object.fromEntries(clientFields.map(field => {
  const scalar = {
    ...(field.type === "decimal" ? decimal : field.type === "integer" ? { ...decimal, pattern: "^-?(?:0|[1-9][0-9]*)$" } : field.type === "url" ? url : text),
    ...(field.type === "boolean" ? { enum: ["true", "false"] } : {}),
    ...(field.type === "date" ? { format: "date", pattern: "^[0-9]{4}-[0-9]{2}-[0-9]{2}$" } : {}),
    ...(field.options ? { enum: field.options } : {}),
    description: `${field.label}${field.unit ? `; ${field.unit}` : ""}. ${field.requirement ?? "Optional unless a conditional rule requires it."}`,
    ...(field.minimum !== undefined ? { "x-minimumDecimal": field.minimum } : {}),
    ...(field.maximum !== undefined ? { "x-maximumDecimal": field.maximum } : {}),
    ...(field.appliesWhen ? { "x-appliesWhen": field.appliesWhen } : {}),
  };
  return [field.key, field.repeat ? { type: "array", minItems: 1, uniqueItems: true, items: scalar } : scalar];
}));

export const publicationSchema = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  $id: "https://vastgoed.org/specification/publication.schema.json",
  title: "Vastgoed 0.2 authoring draft (exact string values, not a signed Nostr event)",
  $comment: "Run the separate conditional rules and decimal range checks as well. Format assertions require validator support. Signature, authenticity, presentation and legal compliance are not validated by this schema.",
  type: "object", additionalProperties: true,
  required: ["version", "kind", "identifier", "language", "title", "description", "facts"],
  properties: {
    version: { const: publicationVersion }, kind: { const: 30402 }, identifier: text, language: text, title: text,
    summary: { type: "string" }, description: text, location: text, status: { enum: ["active", "sold"] },
    publishedAt: { type: "string", pattern: "^(0|[1-9][0-9]*)$" },
    facts: { allOf: [{ $ref: "#/$defs/facts" }, { required: ["category", "transaction", "country", "jurisdiction", "has_building"] }],
      dependentRequired: { latitude: ["longitude", "location_precision"], longitude: ["latitude", "location_precision"], energy_label: ["energy_scheme"], energy_score: ["energy_scheme"], rate_amount: ["rate_area"] } },
    price: { type: "object", required: ["amount", "currency"], properties: { amount: { ...decimal, pattern: "^(?:0|[1-9][0-9]*)(?:\\.[0-9]*[1-9])?$" }, currency: { type: "string", pattern: "^[A-Za-z][A-Za-z0-9]{2,11}$" }, frequency: { enum: ["hour", "day", "week", "month", "year"] } } },
    translations: { type: "array", items: { type: "object", required: ["language", "title", "description"], properties: { language: text, title: text, summary: { type: "string" }, description: text } } },
    images: { type: "array", items: { type: "object", required: ["url"], properties: { url, dimensions: { type: "string", pattern: "^[1-9][0-9]*x[1-9][0-9]*$" } } } },
    geohashes: { type: "array", uniqueItems: true, items: { type: "string", pattern: "^[0123456789bcdefghjkmnpqrstuvwxyz]{1,12}$" } },
    components: { type: "array", minItems: 1, items: { type: "object", required: ["id", "facts"], properties: { id: { type: "string", pattern: "^[A-Za-z0-9._-]{1,64}$" }, facts: { allOf: [{ $ref: "#/$defs/facts" }, { required: ["category", "has_building"] }] } } } },
  },
  $defs: { facts: { type: "object", properties: factProperties, additionalProperties: { anyOf: [text, { type: "array", minItems: 1, items: text }] } } },
  allOf: [
    { if: { properties: { facts: { properties: { jurisdiction: { const: "NL" } }, required: ["jurisdiction"] } } }, then: { properties: { facts: { properties: { country: { const: "NL" } } } } } },
    { if: { properties: { facts: { properties: { jurisdiction: { enum: ["BE-VLG", "BE-BRU", "BE-WAL"] } }, required: ["jurisdiction"] } } }, then: { properties: { facts: { properties: { country: { const: "BE" } } } } } },
    { if: { properties: { facts: { properties: { offered_scope: { enum: ["project", "portfolio"] } }, required: ["offered_scope"] } } }, then: { required: ["components"] } },
  ],
};

export function samplePublication(jurisdiction: Jurisdiction = "BE-VLG", category: PublicationCategory = "residential", transaction: "sale" | "rent" = "sale"): PublicationDraft {
  const hasBuilding = category !== "land";
  const buildingUse = category === "residential" ? "residential" : category === "commercial" ? "office" : "industrial";
  const title = `Illustrative ${category} offer (${jurisdiction})`;
  const facts: PublicationDraft["facts"] = {
    category, subtype: publicationSubtypes[category][0]!, transaction,
    country: jurisdiction === "NL" ? "NL" : "BE", jurisdiction,
    has_building: String(hasBuilding), offered_scope: "unit", price_basis: "total",
    municipality: jurisdiction === "NL" ? "Utrecht" : jurisdiction === "BE-BRU" ? "Brussels" : jurisdiction === "BE-WAL" ? "Namur" : "Genk",
    full_address_public: "false", location_precision: "municipality",
    ...(hasBuilding ? { building_use: [buildingUse], energy_applicability: category === "industrial" ? "not-assessed" : "required", energy_scheme: jurisdiction === "NL" ? "NL-energylabel" : jurisdiction === "BE-BRU" ? "BE-BRU-PEB" : jurisdiction === "BE-WAL" ? "BE-WAL-PEB" : "BE-VLG-EPC", energy_label: "B", energy_score: "100", energy_reference: "EXAMPLE-NOT-A-CERTIFICATE", energy_issued_on: "2026-01-01", energy_valid_until: "2036-01-01", construction_year: "1990" } : { plot_area: "1000" }),
    ...(jurisdiction === "BE-WAL" ? { permit_advertised: "false", ...(hasBuilding ? { energy_total_consumption: "10000" } : {}) } : {}),
    ...(jurisdiction === "BE-VLG" && transaction === "sale" ? { flood_p_score: "A", ...(hasBuilding ? { flood_g_score: "A" } : {}), designated_flood_area: "false", designated_riparian_zone: "false", planning_extract_status: "requested", planning_requested_on: "2026-12-01" } : {}),
    ...(transaction === "rent" ? { lease_months: "12", minimum_lease_months: "12", lease_type: "example-needs-review", deposit: "3000", base_rent_excludes_charges: "true", common_charges_basis: "none", private_charges_basis: "none", charges_basis: "none", charges_details: "Illustration: no additional charges", charges_allocation: "Not applicable: no shared charges", ...(category === "residential" ? { individual_meters: "Requires publisher verification", management_mode: "Requires publisher verification", reference_rent: "1500", habitable_area: "100" } : {}) } : {}),
  };
  const draft: PublicationDraft = {
    version: publicationVersion, kind: 30402, identifier: `example-${jurisdiction.toLowerCase()}-${category}-${transaction}`,
    language: "en", title, status: "active", summary: "Fictional template; never publish as a real offer",
    description: `## ${title}\n\nIllustrative ${transaction === "rent" ? "rental" : "sale"} listing, not a real offer. Published by the Vastgoed.org documentation project. Verify every fact and all applicable duties before publishing a real listing.`,
    location: `${facts.municipality}, ${facts.country}`,
    price: { amount: transaction === "rent" ? "1500" : "395000", currency: "EUR", ...(transaction === "rent" ? { frequency: "month" } : {}) },
    facts,
    translations: [{ language: "nl-BE", title: "Voorbeeldadvertentie", summary: "Geen echt aanbod", description: "## Voorbeeldadvertentie\n\nDit is een voorbeeld, geen echt aanbod. Controleer alle gegevens en publicatieverplichtingen." }, { language: "fr-BE", title: "Annonce illustrative", summary: "Pas une offre réelle", description: "## Annonce illustrative\n\nCeci est un exemple, pas une offre réelle. Vérifiez toutes les données et obligations de publication." }],
  };
  return draft;
}

export function publicationContract() {
  return {
    version: publicationVersion, status: "Independent optional draft; not an accepted NIP or legal certification", verifiedOn: "2026-12-01",
    previousVersion: { version: "0.1.0-draft", registry: "/specification/registry.json", document: "/specification/property-profile.md", note: "Existing keys/tags remain readable. Components and strict authoring rules require explicit 0.2 handling; never silently upgrade signed events." },
    categories: publicationCategories, subtypes: publicationSubtypes, jurisdictions: jurisdictionCodes, discoveryTag: ["t", "real-estate"],
    taxonomy: { revisedOn: "2026-12-01", note: "Unreleased 0.2 authoring taxonomy: choose one primary category. Land includes parking and garages; retain secondary functions in building_use and scope separate units/certificates with components. No mixed-use authoring category. The 0.1 registry is unchanged." },
    subtypeCatalogue: {
      vocabulary: "open", notice: "Suggested subtypes and potentially relevant registered fields, not an exhaustive legal checklist. Apply transaction, jurisdiction and fact conditions before authoring; null means unrestricted. Unknown subtypes remain readable and authorable.",
      categories: publicationCategories.map(category => ({ category, subtypes: publicationSubtypes[category].map(subtype => ({
        subtype,
        fields: clientFields.filter(field => (!field.categories || field.categories.includes(category)) && (!field.appliesWhen || evaluateCondition(field.appliesWhen, { category, subtype }) !== false))
          .map(field => ({ key: field.key, transaction: field.transaction ?? null, jurisdictions: field.jurisdictions ?? null, appliesWhen: field.appliesWhen ?? null })),
      })) })),
    },
    standardInputs,
    fields: clientFields.map(field => ({ ...field, wire: ["vastgoed", field.key, "<string value>"], componentWire: ["vastgoed-component", "<stable component id>", field.key, "<string value>"], inputControl: field.type === "boolean" ? "tri-state" : field.type === "select" ? field.repeat ? "multi-select" : "select" : field.type === "decimal" || field.type === "integer" ? "decimal-text" : field.type,
      ruleIds: publicationRules.filter(rule => rule.fields.includes(field.key)).map(rule => rule.id),
      requiredByProfile: ["category", "transaction", "country", "jurisdiction", "has_building"].includes(field.key),
    })),
    conditions: { operators: ["all", "any", "not", "eq", "in", "exists", "gt", "lt"], missing: "unknown except exists=false; unknown applicability creates a review, not a pass", dates: "Gregorian ISO YYYY-MM-DD compared chronologically", decimals: "exact canonical strings, never binary floating-point", arrays: "eq/in match at least one member" },
    rules: publicationRules, sources: [...regulatorySources, ...originalSources], coverageGaps,
    schema: "/specification/publication.schema.json", examples: "/specification/publication-examples.json", listingExamples: "/specification/listing-examples.json", document: "/specification/client-publication.md",
    referenceImplementation: { validation: "app/data/publication-validation.ts", codec: "app/data/publication-codec.ts", license: "See repository license; no implied legal certification" },
  };
}

export function publicationExamples() {
  return { version: publicationVersion, notice: "32 fictional authoring drafts and unsigned event templates. Review diagnostics are deliberate. Never publish these as real offers or claim legal clearance.",
    examples: jurisdictionCodes.flatMap(jurisdiction => publicationCategories.flatMap(category => (["sale", "rent"] as const).map(transaction => {
      const draft = samplePublication(jurisdiction, category, transaction);
      return { jurisdiction, category, transaction, draft, event: toEventTemplate(draft), assessment: validatePublication(draft, { asOf: "2026-12-01" }) };
    }))),
  };
}
