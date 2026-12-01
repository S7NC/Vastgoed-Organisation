import { clientFields, publicationVersion } from "./publication-fields";
import { specVersion } from "./property-spec";
import type { Diagnostic, Facts, PublicationDraft } from "./publication-types";

type EventTemplate = { kind: number; content: string; tags: string[][] };
const fields = new Map(clientFields.map(field => [field.key, field]));

function error(path: string, message: string): Diagnostic {
  return { ruleId: "publication-codec", stage: "advertisement", severity: "error", path, message, sourceIds: [] };
}

function language(value: string): string | undefined {
  try { return Intl.getCanonicalLocales(value)[0]; } catch { return undefined; }
}

// New authoring templates are not a lossless serialization of imported events.
// The caller's signer supplies created_at, pubkey, id and sig.
export function toEventTemplate(draft: PublicationDraft): EventTemplate {
  if (draft.version !== publicationVersion) throw new Error("Only the current publication version can be authored");
  const tags: string[][] = [
    ["d", draft.identifier], ["title", draft.title],
    ["t", "real-estate"],
    ["vastgoed-schema", publicationVersion], ["vastgoed-language", draft.language],
  ];
  if (draft.summary !== undefined) tags.push(["summary", draft.summary]);
  if (draft.status !== undefined) tags.push(["status", draft.status]);
  if (draft.location !== undefined) tags.push(["location", draft.location]);
  if (draft.publishedAt !== undefined) tags.push(["published_at", draft.publishedAt]);
  if (draft.price) tags.push(["price", draft.price.amount, draft.price.currency, ...(draft.price.frequency !== undefined ? [draft.price.frequency] : [])]);
  for (const image of draft.images ?? []) tags.push(["image", image.url, ...(image.dimensions !== undefined ? [image.dimensions] : [])]);
  for (const hash of draft.geohashes ?? []) tags.push(["g", hash]);
  for (const [key, values] of Object.entries(draft.facts)) {
    for (const value of Array.isArray(values) ? values : [values]) tags.push(["vastgoed", key, value]);
  }
  for (const component of draft.components ?? []) {
    for (const [key, values] of Object.entries(component.facts)) {
      for (const value of Array.isArray(values) ? values : [values]) tags.push(["vastgoed-component", component.id, key, value]);
    }
  }
  for (const translation of draft.translations ?? []) {
    tags.push(["vastgoed-i18n", translation.language, translation.title, translation.summary ?? "", translation.description]);
  }
  return { kind: draft.kind, content: draft.description, tags };
}

type Bundle = { language: string; title: string; summary: string; description: string };

function presentationBundles(event: EventTemplate) {
  const diagnostics: Diagnostic[] = [];
  const defaults = event.tags.filter(tag => tag[0] === "vastgoed-language");
  const defaultLanguages = new Set(defaults.map(tag => tag.length === 2 ? language(tag[1]!)?.toLowerCase() : undefined));
  const defaultLanguage = defaults.length && defaultLanguages.size === 1 && !defaultLanguages.has(undefined)
    ? language(defaults[0]![1]!) : undefined;
  if (defaults.length && !defaultLanguage) diagnostics.push(error("language", "Invalid or conflicting default language declarations"));
  const groups = new Map<string, { bundle?: Bundle; texts?: string; invalid: boolean }>();
  for (const tag of event.tags) {
    if (tag[0] !== "vastgoed-i18n") continue;
    const lang = language(tag[1] ?? "");
    const key = lang?.toLowerCase();
    const valid = tag.length === 5 && !!lang && !!tag[2]?.trim() && !!tag[4]?.trim();
    if (!valid) diagnostics.push(error(`translations.${tag[1] ?? ""}`, "Translation requires a valid language and a complete title/description bundle"));
    if (!key || !lang) continue;
    const group = groups.get(key) ?? { invalid: false };
    const texts = JSON.stringify(tag.slice(2));
    if (group.texts !== undefined && group.texts !== texts) {
      group.invalid = true;
      diagnostics.push(error(`translations.${key}`, "Conflicting translations for the same language"));
    }
    if (!valid) group.invalid = true;
    group.texts ??= texts;
    if (valid) group.bundle ??= { language: lang, title: tag[2]!, summary: tag[3]!, description: tag[4]! };
    groups.set(key, group);
  }
  const bundles: Bundle[] = [];
  for (const [key, group] of groups) {
    if (key === defaultLanguage?.toLowerCase()) {
      diagnostics.push(error(`translations.${key}`, "Translation repeats the default language"));
      continue;
    }
    if (!group.invalid && group.bundle) bundles.push(group.bundle);
  }
  return { defaultLanguage, bundles, diagnostics };
}

export function selectPresentation(event: EventTemplate, requestedLanguage: string): {
  language: string | undefined; title: string; summary: string; description: string;
  fallback: "exact" | "base" | "default" | "unresolved"; diagnostics: Diagnostic[];
} {
  const { defaultLanguage, bundles, diagnostics } = presentationBundles(event);
  const raw = {
    title: event.tags.find(tag => tag[0] === "title")?.[1] ?? "",
    summary: event.tags.find(tag => tag[0] === "summary")?.[1] ?? "",
    description: event.content,
  };
  if (!defaultLanguage) return { ...raw, language: undefined, fallback: "unresolved", diagnostics };
  const requested = language(requestedLanguage)?.toLowerCase();
  const defaultKey = defaultLanguage.toLowerCase();
  if (requested === defaultKey) return { ...raw, language: defaultLanguage, fallback: "exact", diagnostics };
  const exact = bundles.find(bundle => bundle.language.toLowerCase() === requested);
  if (exact) return { ...exact, fallback: "exact", diagnostics };
  const primary = requested?.split("-")[0];
  const bare = bundles.find(bundle => bundle.language.toLowerCase() === primary);
  if (bare) return { ...bare, fallback: "base", diagnostics };
  if (primary && defaultKey.split("-")[0] === primary) return { ...raw, language: defaultLanguage, fallback: "base", diagnostics };
  const base = bundles.find(bundle => bundle.language.toLowerCase().split("-")[0] === primary);
  if (base) return { ...base, fallback: "base", diagnostics };
  return { ...raw, language: defaultLanguage, fallback: "default", diagnostics };
}

export function parseEventTemplate(event: EventTemplate): { draft: PublicationDraft; diagnostics: Diagnostic[]; readOnly: boolean } {
  const diagnostics: Diagnostic[] = [];
  const draft: PublicationDraft = {
    version: "", kind: 30402, identifier: "", language: "", title: "", description: event.content, facts: {},
  };
  if (event.kind !== 30402) diagnostics.push(error("kind", "Unsupported event kind"));
  const singletons = new Map<string, string[]>();
  const components = new Map<string, Facts>();
  const standard = new Set(["d", "title", "summary", "status", "location", "published_at", "price", "vastgoed-schema", "vastgoed-language"]);
  for (const tag of event.tags) {
    const name = tag[0];
    if (!name) continue;
    if (standard.has(name)) {
      const path = name === "vastgoed-schema" ? "version" : name === "vastgoed-language" ? "language" : name;
      if (tag.length < (name === "price" ? 3 : 2) || (name.startsWith("vastgoed-") && tag.length !== 2)) {
        diagnostics.push(error(path, "Malformed singleton tag"));
        continue;
      }
      const previous = singletons.get(name);
      const values = tag.slice(1);
      const normalized = name === "vastgoed-language" ? language(values[0]!)?.toLowerCase() : undefined;
      const sameLanguage = normalized && normalized === language(previous?.[0] ?? "")?.toLowerCase();
      if (previous && !sameLanguage && JSON.stringify(previous) !== JSON.stringify(values)) diagnostics.push(error(path, "Conflicting singleton tags"));
      if (!previous) singletons.set(name, values);
    } else if (name === "vastgoed" || name === "vastgoed-component") {
      const component = name === "vastgoed-component";
      const key = tag[component ? 2 : 1] ?? "";
      const field = fields.get(key);
      if (!field) continue; // Unknown wire data stays in the original event, not in this projection.
      const path = component ? `components.${tag[1] ?? ""}.facts.${key}` : `facts.${key}`;
      if (tag.length !== (component ? 4 : 3) || (component && !tag[1])) {
        diagnostics.push(error(path, "Malformed known fact tag"));
        continue;
      }
      const value = tag[component ? 3 : 2]!;
      if ((field.options && !field.options.includes(value)) || (field.type === "boolean" && !["true", "false"].includes(value))) {
        diagnostics.push(error(path, "Unknown field value; retain the original raw event"));
      }
      let facts = draft.facts;
      if (component) {
        facts = components.get(tag[1]!) ?? {};
        components.set(tag[1]!, facts);
      }
      const previous = Object.hasOwn(facts, key) ? facts[key] : undefined;
      if (field.repeat) facts[key] = [...(Array.isArray(previous) ? previous : []), value];
      else if (previous !== undefined) {
        if (component || previous !== value) diagnostics.push(error(path, "Duplicate or conflicting scalar fact"));
      } else Object.defineProperty(facts, key, { value, enumerable: true, writable: true, configurable: true });
    } else if (name === "image" && tag[1] !== undefined) {
      (draft.images ??= []).push({ url: tag[1], ...(tag[2] !== undefined ? { dimensions: tag[2] } : {}) });
    } else if (name === "g" && tag[1] !== undefined) (draft.geohashes ??= []).push(tag[1]);
  }
  draft.version = singletons.get("vastgoed-schema")?.[0] ?? "";
  draft.identifier = singletons.get("d")?.[0] ?? "";
  draft.title = singletons.get("title")?.[0] ?? "";
  draft.language = singletons.get("vastgoed-language")?.[0] ?? "";
  const status = singletons.get("status")?.[0];
  if (status === "active" || status === "sold") draft.status = status;
  else if (status !== undefined) diagnostics.push(error("status", "Unknown standard status; preserve raw data and review before editing"));
  for (const [tag, key] of [["summary", "summary"], ["location", "location"], ["published_at", "publishedAt"]] as const) {
    const value = singletons.get(tag)?.[0];
    if (value !== undefined) draft[key] = value;
  }
  const price = singletons.get("price");
  if (price) draft.price = { amount: price[0]!, currency: price[1]!, ...(price[2] !== undefined ? { frequency: price[2] } : {}) };
  if (draft.version && draft.version !== publicationVersion && draft.version !== specVersion) diagnostics.push(error("version", "Unsupported publication version"));
  const presentation = presentationBundles(event);
  diagnostics.push(...presentation.diagnostics);
  if (presentation.bundles.length) draft.translations = presentation.bundles.map(bundle => ({ ...bundle }));
  if (components.size) draft.components = Array.from(components, ([id, facts]) => ({ id, facts }));
  return { draft, diagnostics, readOnly: diagnostics.length > 0 };
}

// Unlike draft serialization, targeted edits retain unrecognized wire data verbatim.
export function applyFactEdits(event: EventTemplate, edits: Facts): EventTemplate {
  const parsed = parseEventTemplate(event);
  if (parsed.readOnly || parsed.draft.version !== publicationVersion) throw new Error("Cannot edit an unsupported, malformed or conflicting publication");
  const replacement: string[][] = [];
  for (const [key, values] of Object.entries(edits)) {
    const field = fields.get(key);
    if (!field) throw new Error(`Unknown fact key: ${key}`);
    if (!field.repeat && Array.isArray(values)) throw new Error(`Scalar fact requires a string: ${key}`);
    for (const value of Array.isArray(values) ? values : [values]) {
      if (typeof value !== "string" || (field.options && !field.options.includes(value)) || (field.type === "boolean" && !["true", "false"].includes(value))) throw new Error(`Invalid fact value: ${key}`);
      replacement.push(["vastgoed", key, value]);
    }
  }
  const tags = event.tags.filter(tag => !(tag[0] === "vastgoed" && tag.length === 3 && Object.hasOwn(edits, tag[1]!))).map(tag => [...tag]);
  return { kind: event.kind, content: event.content, tags: [...tags, ...replacement] };
}
