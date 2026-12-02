import { clientFields, publicationCategories, publicationVersion } from "./publication-fields";
import { coverageGaps, jurisdictionCodes, publicationRules } from "./publication-rules";
import type { Condition, Diagnostic, Facts, PublicationDraft, Stage } from "./publication-types";

export const decimalPattern = /^-?(?:0|[1-9]\d*)(?:\.\d*[1-9])?$/;
export function isDecimal(value: string) {
  return typeof value === "string" && value.length <= 100 && decimalPattern.test(value) && value !== "-0";
}
function scaled(value: string, places: number) {
  const [whole, fraction = ""] = value.replace(/^-/, "").split(".");
  return BigInt(`${whole}${fraction.padEnd(places, "0")}`) * BigInt(value.startsWith("-") ? -1 : 1);
}
export function compareDecimals(a: string, b: string) {
  const places = Math.max(a.split(".")[1]?.length ?? 0, b.split(".")[1]?.length ?? 0);
  const left = scaled(a, places), right = scaled(b, places);
  return left < right ? -1 : left > right ? 1 : 0;
}
export function multiplyRounded(a: string, b: string, minorUnits: number) {
  if (!isDecimal(a) || !isDecimal(b) || a.startsWith("-") || b.startsWith("-") || !Number.isInteger(minorUnits) || minorUnits < 0 || minorUnits > 18) throw new Error("Invalid nonnegative decimal multiplication");
  const places = (a.split(".")[1]?.length ?? 0) + (b.split(".")[1]?.length ?? 0);
  let value = scaled(a, a.split(".")[1]?.length ?? 0) * scaled(b, b.split(".")[1]?.length ?? 0);
  if (places > minorUnits) {
    const divisor = BigInt(10) ** BigInt(places - minorUnits);
    value = (value + divisor / BigInt(2)) / divisor;
  } else value *= BigInt(10) ** BigInt(minorUnits - places);
  const digits = value.toString().padStart(minorUnits + 1, "0");
  return minorUnits ? `${digits.slice(0, -minorUnits)}.${digits.slice(-minorUnits)}`.replace(/0+$/, "").replace(/\.$/, "") : digits;
}
export function isDate(value: string) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
export function evaluateCondition(condition: Condition, facts: Facts): boolean | undefined {
  if ("all" in condition || "any" in condition) {
    const all = "all" in condition;
    const results = (all ? condition.all : condition.any).map(item => evaluateCondition(item, facts));
    if (results.includes(all ? false : true)) return !all;
    return results.includes(undefined) ? undefined : all;
  }
  if ("not" in condition) {
    const result = evaluateCondition(condition.not, facts);
    return result === undefined ? undefined : !result;
  }
  const value = facts[condition.field];
  if (condition.op === "exists") return Array.isArray(value) ? value.length > 0 : typeof value === "string" && value.trim().length > 0;
  if (value === undefined || value === "" || Array.isArray(value) && !value.length) return undefined;
  const values = Array.isArray(value) ? value : [value];
  if (condition.op === "eq") return values.includes(condition.value as string);
  if (condition.op === "in") return values.some(item => (condition.value as string[]).includes(item));
  if (Array.isArray(value) || typeof condition.value !== "string") return undefined;
  const target = condition.value;
  let comparison: number;
  if (isDate(value) && isDate(target)) comparison = value.localeCompare(target);
  else if (isDecimal(value) && isDecimal(target)) comparison = compareDecimals(value, target);
  else return undefined;
  return condition.op === "gt" ? comparison > 0 : comparison < 0;
}

const currencyMinorUnits: Record<string, number> = { EUR: 2, USD: 2, GBP: 2, JPY: 0, KWD: 3, btc: 8, eth: 18 };

export function validatePublication(input: unknown, options: { asOf: string; stages?: Stage[]; minorUnits?: Record<string, number> }) {
  const diagnostics: Diagnostic[] = [];
  const checkedRuleIds: string[] = [];
  const add = (ruleId: string, path: string, message: string, severity: Diagnostic["severity"] = "error", stage: Stage = "advertisement", sourceIds: string[] = []) => diagnostics.push({ ruleId, path, message, severity, stage, sourceIds });
  const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
  const stages = options.stages ?? ["advertisement", "pre-contract", "review"];
  const validAsOf = isDate(options.asOf);
  if (!validAsOf) add("profile-as-of", "asOf", "Supply a real YYYY-MM-DD assessment date.");
  const draft = record(input) ? input : {};
  if (!record(input)) add("profile-shape", "", "Authoring input must be an object.");
  for (const key of ["identifier", "title", "description", "language"]) {
    if (typeof draft[key] !== "string" || !(draft[key] as string).trim()) add("profile-required", key, `${key} must be nonempty text.`);
  }
  if (draft.kind !== 30402) add("profile-kind", "kind", "New published profile offers use kind 30402. Inactive-kind handling is a separate lifecycle.");
  if (draft.version !== publicationVersion) add("profile-version", "version", "This authoring validator only validates 0.2.0-draft; older events remain readable without upgrade.");
  if (draft.status !== undefined && draft.status !== "active" && draft.status !== "sold") add("profile-status", "status", "Use standard active/sold status; detailed availability is separate.");
  const languageValid = (value: unknown) => {
    if (typeof value !== "string" || !value) return false;
    try { return Intl.getCanonicalLocales(value).length === 1; } catch { return false; }
  };
  if (!languageValid(draft.language)) add("profile-language", "language", "Use a valid BCP 47 default language.");
  for (const key of ["summary", "location"]) if (draft[key] !== undefined && (typeof draft[key] !== "string" || key === "location" && !(draft[key] as string).trim())) add("profile-text", key, `${key} must be a string${key === "location" ? " containing public location text" : ""}.`);
  if (draft.publishedAt !== undefined && (typeof draft.publishedAt !== "string" || !/^(0|[1-9]\d*)$/.test(draft.publishedAt))) add("profile-published-at", "publishedAt", "Use a nonnegative integer Unix timestamp string.");
  const facts: Facts = Object.create(null);
  const validateFacts = (raw: unknown, path: string): Facts => {
    const result: Facts = Object.create(null);
    if (!record(raw)) { add("profile-facts", path, "Facts must be an object of strings or repeatable string arrays."); return result; }
    for (const [key, value] of Object.entries(raw)) {
      const field = clientFields.find(field => field.key === key);
      const values = Array.isArray(value) ? value : [value];
      if (!values.length || values.some(item => typeof item !== "string" || !item.trim())) {
        add("profile-value", `${path}.${key}`, "Values must be nonempty strings, never numbers, booleans, null or empty arrays."); continue;
      }
      if (!field) { add("profile-unknown-field", `${path}.${key}`, "Unknown fact retained; review its meaning before new publication.", "review"); result[key] = value as string | string[]; continue; }
      if (!!field.repeat !== Array.isArray(value)) { add("profile-cardinality", `${path}.${key}`, field.repeat ? "Use an array for this repeatable field." : "Use one scalar string."); continue; }
      if (Array.isArray(value) && new Set(value).size !== value.length) add("profile-cardinality", `${path}.${key}`, "Repeatable authoring inputs must contain distinct values; raw event repetitions are preserved separately.");
      let valid = true;
      for (const item of values as string[]) {
        let error = "";
        if (field.type === "boolean" && !["true", "false"].includes(item)) error = "Use exactly true or false as a string.";
        if (["decimal", "integer"].includes(field.type)) {
          if (!isDecimal(item) || field.type === "integer" && item.includes(".")) error = "Use a canonical decimal/integer string, without exponent, separators, leading or trailing zeros.";
          else if (field.minimum && compareDecimals(item, field.minimum) < 0 || field.maximum && compareDecimals(item, field.maximum) > 0) error = "Value is outside the registered range.";
        }
        if (field.type === "date" && !isDate(item)) error = "Use a real Gregorian YYYY-MM-DD date.";
        if (field.type === "url") {
          try { const url = new URL(item); if (url.protocol !== "https:" || url.username || url.password) error = "Use an absolute HTTPS URL without credentials."; }
          catch { error = "Use an absolute HTTPS URL."; }
        }
        if (field.options && !field.options.includes(item)) error = "Unknown enumeration value; preserve it on read, but review before publishing under this version.";
        if (error) { valid = false; add("profile-value", `${path}.${key}`, error); }
      }
      if (valid) result[key] = value as string | string[];
    }
    return result;
  };
  Object.assign(facts, validateFacts(draft.facts, "facts"));
  for (const key of ["category", "transaction", "country", "jurisdiction", "has_building"]) if (!facts[key]) add("profile-required", `facts.${key}`, `${key} is required by 0.2 authoring.`);
  const jurisdiction = typeof facts.jurisdiction === "string" && jurisdictionCodes.includes(facts.jurisdiction as typeof jurisdictionCodes[number]) ? facts.jurisdiction as typeof jurisdictionCodes[number] : undefined;
  if (jurisdiction && facts.country !== (jurisdiction === "NL" ? "NL" : "BE")) add("profile-country-jurisdiction", "facts.country", "Country must agree with the publication jurisdiction.");

  const price = record(draft.price) ? draft.price : undefined;
  if (draft.price !== undefined && !price) add("profile-price", "price", "Price must be an amount/currency/optional frequency object.");
  const validAmount = typeof price?.amount === "string" && isDecimal(price.amount) && compareDecimals(price.amount, "0") >= 0;
  if (price) {
    if (!validAmount) add("profile-price", "price.amount", "Price must be a nonnegative canonical decimal string.");
    if (typeof price.currency !== "string" || !/^[A-Za-z][A-Za-z0-9]{2,11}$/.test(price.currency)) add("profile-currency", "price.currency", "Use a currency code, never a compound EUR/m2 or EUR/year unit.");
    if ((facts.transaction === "rent" || price.frequency !== undefined) && (typeof price.frequency !== "string" || !["hour", "day", "week", "month", "year"].includes(price.frequency))) add("profile-frequency", "price.frequency", "Use a supported recurrence; rental price requires an explicit period.");
    if (facts.price_basis !== "total") add("profile-price-basis", "facts.price_basis", "Standard price is the total for the offered scope; set price_basis=total.");
    if (facts.price_mode === "on-request") add("profile-on-request", "price", "An on-request offer must omit price, not use a zero placeholder.");
  } else if (!["on-request", "auction"].includes(String(facts.price_mode))) add("profile-price", "price", "Provide a price, or explicitly declare on-request/auction terms in the description.");
  if (!price && ["price_basis", "rate_amount", "rate_area", "deposit", "service_charges", "association_fees", "reference_rent", "previous_rent", "private_charges", "common_charges", "leasehold_payment", "association_reserve", "association_extra_contribution", "annual_rental_income", "maximum_base_rent"].some(key => facts[key] !== undefined)) add("profile-currency-context", "facts", "Monetary facts and rates need a standard price currency; do not infer currency from country.");
  if (facts.rate_amount !== undefined || facts.rate_area !== undefined) {
    if (typeof facts.rate_amount !== "string" || typeof facts.rate_area !== "string" || compareDecimals(facts.rate_area, "0") <= 0 || !validAmount) add("profile-rate", "facts.rate_area", "A rate needs a positive priced area and a valid standard total price.");
    else {
      const units = typeof price?.currency === "string" ? { ...currencyMinorUnits, ...options.minorUnits }[price.currency] : undefined;
      if (units === undefined || !Number.isInteger(units) || units < 0 || units > 18) add("profile-currency-precision", "price.currency", "Maintain an explicit currency minor-unit policy before computing rates.", "review");
      else if (compareDecimals(multiplyRounded(facts.rate_amount, facts.rate_area, units), price!.amount as string) !== 0) add("profile-rate-total", "price.amount", "Total must equal area × rate, rounded half-up once to the currency minor unit.");
    }
  }
  if (facts.latitude !== undefined || facts.longitude !== undefined) {
    if (!facts.latitude || !facts.longitude || !facts.location_precision) add("profile-coordinates", "facts.latitude", "Both coordinates and public precision are required when either coordinate is supplied.");
  }
  if ((facts.energy_label || facts.energy_score) && !facts.energy_scheme) add("profile-energy-scheme", "facts.energy_scheme", "Energy values require an explicit certificate scheme.");
  if (["service_charges", "association_fees", "common_charges", "private_charges"].some(key => facts[key] !== undefined) && !facts.charges_frequency) add("profile-charges-frequency", "facts.charges_frequency", "Declare the period of recurring charges.");
  if (facts.transaction === "rent" && ["BE-BRU", "BE-WAL"].includes(String(jurisdiction)) && facts.building_use?.includes("residential") && facts.base_rent_excludes_charges !== "true") add("profile-base-rent", "facts.base_rent_excludes_charges", "Explicitly confirm that the published rent excludes separately disclosed charges.");
  if (jurisdiction === "NL" && facts.transaction === "rent" && facts.building_use?.includes("residential") && typeof facts.deposit === "string" && validAmount) {
    if (price?.frequency !== "month") add("profile-nl-deposit-period", "price.frequency", "Check the deposit against monthly base rent; do not compare different periods.", "review", "pre-contract", ["nl-landlord"]);
    else if (compareDecimals(facts.deposit, multiplyRounded(price!.amount as string, "2", 18)) > 0) add("profile-nl-deposit", "facts.deposit", "For a new housing contract, verify the deposit does not exceed two months of base rent.", "error", "pre-contract", ["nl-landlord"]);
  }

  const contexts: { path: string; facts: Facts }[] = [];
  if (draft.components !== undefined && !Array.isArray(draft.components)) add("profile-components", "components", "Components must be an array.");
  if (Array.isArray(draft.components) && !draft.components.length) add("profile-components", "components", "Omit components or supply at least one scoped part.");
  const ids = new Set<string>();
  for (const [index, raw] of (Array.isArray(draft.components) ? draft.components : []).entries()) {
    const path = `components.${index}`;
    if (!record(raw) || typeof raw.id !== "string" || !/^[A-Za-z0-9._-]{1,64}$/.test(raw.id) || ids.has(raw.id)) { add("profile-component-id", `${path}.id`, "Each component needs a unique stable ID (letters, digits, dot, underscore or hyphen)."); continue; }
    ids.add(raw.id);
    const componentFacts = validateFacts(raw.facts, `${path}.facts`);
    for (const key of ["country", "jurisdiction", "transaction"]) if (componentFacts[key] !== undefined && componentFacts[key] !== facts[key]) add("profile-component-context", `${path}.facts.${key}`, "Components cannot change listing jurisdiction, country or transaction; use separate listings.");
    if (!componentFacts.has_building || !componentFacts.category) add("profile-component-required", `${path}.facts`, "Each component must declare its category and has_building; do not inherit an exemption from another part.");
    const inherited = Object.fromEntries(Object.entries(facts).filter(([key]) => clientFields.find(field => field.key === key)?.scope === "listing"));
    contexts.push({ path: `${path}.facts`, facts: { ...inherited, ...componentFacts } });
  }
  if (["project", "portfolio"].includes(String(facts.offered_scope)) && !contexts.length) add("profile-components-required", "components", "Project and portfolio offers require explicit components with separate functions and certificate scopes.");
  if (facts.has_building === "false" && contexts.some(context => context.facts.has_building === "true")) add("profile-building-scope", "facts.has_building", "The listing cannot declare no building while a component includes one.");
  if (!contexts.length) contexts.push({ path: "facts", facts });
  for (const context of contexts) {
    if (typeof context.facts.temperature_min === "string" && typeof context.facts.temperature_max === "string" && compareDecimals(context.facts.temperature_min, context.facts.temperature_max) > 0) add("profile-temperature-range", `${context.path}.temperature_max`, "Maximum operating temperature must not be below the minimum.");
    if ((context.facts.energy_label || context.facts.energy_score) && !context.facts.energy_scheme) add("profile-energy-scheme", `${context.path}.energy_scheme`, "Component energy values require their certificate scheme.");
    if (context.facts.full_address_public === "true" && ["street", "house_number", "postal_code", "municipality"].some(key => !context.facts[key])) add("profile-public-address", `${context.path}.full_address_public`, "A full-address declaration requires street, house number, postal code and municipality, plus unit where relevant.");
    if (context.facts.energy_applicability === "required" && !context.facts.energy_valid_until) add("profile-certificate-validity", `${context.path}.energy_valid_until`, "Record and verify certificate validity before claiming publication readiness.", "review");
    if (validAsOf && typeof context.facts.energy_valid_until === "string" && context.facts.energy_valid_until < options.asOf) add("profile-certificate-expired", `${context.path}.energy_valid_until`, "Certificate has expired at the assessment date.");
    for (const field of clientFields) {
      if (context.facts[field.key] === undefined) continue;
      if (field.categories && !field.categories.includes(String(context.facts.category) as typeof publicationCategories[number]) || field.transaction && field.transaction !== context.facts.transaction || field.jurisdictions && !field.jurisdictions.includes(String(jurisdiction)) || field.appliesWhen && evaluateCondition(field.appliesWhen, context.facts) === false) add("profile-applicability", `${context.path}.${field.key}`, "Review a field outside its authoring applicability; never silently delete it from an imported event.", "warning");
    }
  }
  const componentUses = contexts.flatMap(context => Array.isArray(context.facts.building_use) ? context.facts.building_use : []);
  const listingContext: Facts = { ...facts, ...(componentUses.length ? { building_use: [...new Set(componentUses)] } : {}) };
  const synthetic: Facts = { has_price: price ? "true" : "false", ...(typeof price?.amount === "string" && validAmount ? { price_amount: price.amount } : {}), ...(typeof price?.currency === "string" ? { price_currency: price.currency } : {}), ...(typeof price?.frequency === "string" ? { price_frequency: price.frequency } : {}) };
  for (const rule of publicationRules) {
    if (!jurisdiction || rule.jurisdictions && !rule.jurisdictions.includes(jurisdiction) || validAsOf && (rule.effectiveFrom && rule.effectiveFrom > options.asOf || rule.effectiveUntil && rule.effectiveUntil < options.asOf)) continue;
    for (const context of rule.scope === "building" ? contexts : [{ path: "facts", facts: listingContext }]) {
      const values = { ...context.facts, ...synthetic };
      const applies = rule.when ? evaluateCondition(rule.when, values) : true;
      if (applies === false) continue;
      checkedRuleIds.push(`${rule.id}@${context.path}`);
      const passes = rule.require ? evaluateCondition(rule.require, values) : false;
      if (applies === true && passes === true) continue;
      add(rule.id, context.path, applies === undefined ? `Applicability unresolved: ${rule.message}` : rule.message, applies === undefined ? "review" : rule.severity, rule.stage, rule.sourceIds);
    }
  }
  if (draft.translations !== undefined && !Array.isArray(draft.translations)) add("profile-translations", "translations", "Translations must be complete language bundles.");
  const languages = new Set<string>(languageValid(draft.language) ? [Intl.getCanonicalLocales(draft.language as string)[0]!.toLowerCase()] : []);
  for (const [index, translation] of (Array.isArray(draft.translations) ? draft.translations : []).entries()) {
    if (!record(translation) || !languageValid(translation.language) || typeof translation.title !== "string" || !translation.title.trim() || typeof translation.description !== "string" || !translation.description.trim()) { add("profile-translation", `translations.${index}`, "Each translation needs a valid language, title and description."); continue; }
    if (translation.summary !== undefined && typeof translation.summary !== "string") add("profile-translation", `translations.${index}.summary`, "Translation summary must be a string.");
    const language = Intl.getCanonicalLocales(translation.language as string)[0]!.toLowerCase();
    if (languages.has(language)) add("profile-translation-conflict", `translations.${index}.language`, "Do not repeat a translation language or duplicate the default language.");
    languages.add(language);
  }
  if (draft.images !== undefined && !Array.isArray(draft.images)) add("profile-images", "images", "Images must be an array of URL/dimensions objects.");
  for (const [index, image] of (Array.isArray(draft.images) ? draft.images : []).entries()) {
    let safe = false;
    if (record(image) && typeof image.url === "string") {
      try { const url = new URL(image.url); safe = url.protocol === "https:" && !url.username && !url.password; } catch { /* Invalid URL is reported below. */ }
    }
    if (!safe) add("profile-image", `images.${index}`, "Use an absolute HTTPS image URL without credentials.");
    if (record(image) && image.dimensions !== undefined && (typeof image.dimensions !== "string" || !/^[1-9]\d*x[1-9]\d*$/.test(image.dimensions))) add("profile-image-dimensions", `images.${index}.dimensions`, "Dimensions use widthxheight pixels.");
  }
  if (draft.geohashes !== undefined && !Array.isArray(draft.geohashes)) add("profile-geohash", "geohashes", "Geohashes must be an array.");
  if (Array.isArray(draft.geohashes) && (new Set(draft.geohashes).size !== draft.geohashes.length || draft.geohashes.some(hash => typeof hash !== "string" || !/^[0123456789bcdefghjkmnpqrstuvwxyz]{1,12}$/.test(hash)))) add("profile-geohash", "geohashes", "Use distinct lowercase standard geohashes; ensure precision matches public disclosure.");
  const gaps = coverageGaps.filter(gap => gap.jurisdiction === jurisdiction);
  const active = diagnostics.filter(item => stages.includes(item.stage));
  return {
    version: publicationVersion, asOf: options.asOf,
    profileConformant: !diagnostics.some(item => item.ruleId.startsWith("profile-") && item.severity === "error"),
    publicationChecks: active.some(item => item.severity === "error") || diagnostics.some(item => item.severity === "error" && item.ruleId.startsWith("profile-") && item.stage === "advertisement") ? "blocked" : active.some(item => item.severity === "review") || gaps.length ? "needs-review" : "no-known-blockers",
    legalCompliance: "not-certified" as const,
    diagnostics, checkedRuleIds, coverageGaps: gaps,
  };
}
