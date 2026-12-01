import { expect, test } from "@playwright/test";
import { applyFactEdits, parseEventTemplate, selectPresentation, toEventTemplate } from "../app/data/publication-codec";
import { publicationVersion } from "../app/data/publication-fields";
import { exampleEvent, specVersion } from "../app/data/property-spec";
import type { Facts, PublicationDraft } from "../app/data/publication-types";

const draft = (): PublicationDraft => ({
  version: publicationVersion, kind: 30402, identifier: "house", language: "en", title: "House",
  summary: "Default summary", description: "Default description", facts: {},
});
const translation = (lang: string, title = "Titre", summary = "Resume", content = "Description") => ["vastgoed-i18n", lang, title, summary, content];

test("unsigned authoring maps standard tags, repeated facts and multiple components without coercion", () => {
  const source: PublicationDraft = {
    ...draft(), status: "active", publishedAt: "1796083200", location: "Genk", price: { amount: "000.00", currency: "EUR", frequency: "month" },
    images: [{ url: "https://example.com/image", dimensions: "100x200" }], geohashes: ["u", "u1"],
    facts: { garden: "false", bedrooms: "0", living_area: "9007199254740993.0001", heating: ["gas", "electric"] },
    components: [{ id: "a", facts: { bedrooms: "0", heating: ["gas", "wood"] } }, { id: "b", facts: { living_area: "000.01" } }],
    translations: [{ language: "fr", title: "Maison", summary: "Bref", description: "Texte" }],
  };
  const before = structuredClone(source);
  const event = toEventTemplate(source);
  expect(Object.keys(event).sort()).toEqual(["content", "kind", "tags"]);
  expect(event.tags).toContainEqual(["t", "real-estate"]);
  expect(event.tags).toContainEqual(["status", "active"]);
  expect(event.tags).toContainEqual(["vastgoed-component", "b", "living_area", "000.01"]);
  expect(event.tags).toContainEqual(["vastgoed-i18n", "fr", "Maison", "Bref", "Texte"]);
  const parsed = parseEventTemplate(event);
  expect(parsed).toEqual({ draft: source, diagnostics: [], readOnly: false });
  expect(source).toEqual(before);
});

test("generic NIP99 and recognized 0.1 remain readable without new profile requirements", () => {
  const plain = { kind: 30402, content: "Old offer", tags: [["price", "0", "EUR"]] };
  expect(parseEventTemplate(plain)).toMatchObject({ readOnly: false, draft: { version: "", language: "", title: "", facts: {}, price: { amount: "0" } } });
  const old = exampleEvent("residential", "sale");
  expect(parseEventTemplate(old)).toMatchObject({ readOnly: false, draft: { version: specVersion } });
  expect(() => applyFactEdits(old, { bedrooms: "2" })).toThrow();
  expect(() => toEventTemplate({ ...draft(), version: specVersion })).toThrow();
  expect(parseEventTemplate({ ...plain, tags: [["vastgoed-language", "und"]] }).readOnly).toBe(false);
});

test("raw targeted edits preserve unknown and repeated tags including extra elements and never mutate input", () => {
  const event = {
    ...toEventTemplate(draft()), id: "signed-id", pubkey: "key", sig: "signature", created_at: 1,
  };
  event.tags.push(["vastgoed", "future", "a", "extra"], ["vastgoed", "future", "b"], ["x", "one", "extra"], ["x", "one", "extra"], ["image", "url", "dimensions", "future"], ["vastgoed", "bedrooms", "0"], ["vastgoed-component", "a", "bedrooms", "1"]);
  const before = structuredClone(event);
  const edited = applyFactEdits(event, { bedrooms: "2", heating: ["wood", "gas"] });
  expect(edited.tags).toEqual([...event.tags.filter(tag => !(tag[0] === "vastgoed" && tag[1] === "bedrooms")), ["vastgoed", "bedrooms", "2"], ["vastgoed", "heating", "wood"], ["vastgoed", "heating", "gas"]]);
  expect(Object.keys(edited).sort()).toEqual(["content", "kind", "tags"]);
  expect(event).toEqual(before);
  edited.tags[0]![1] = "changed";
  expect(event).toEqual(before);
  parseEventTemplate(event);
  selectPresentation(event, "fr");
  expect(event).toEqual(before);
});

for (const tags of [
  [["title", "Conflict"]],
  [["vastgoed", "bedrooms", "1"], ["vastgoed", "bedrooms", "2"]],
  [["vastgoed-component", "a", "bedrooms", "1"], ["vastgoed-component", "a", "bedrooms", "1"]],
  [["vastgoed", "bedrooms", "1", "extra"]],
  [["vastgoed-component", "a", "bedrooms", "1", "extra"]],
  [["vastgoed-language", "en", "extra"]],
  [["vastgoed-schema", publicationVersion, "extra"]],
  [["vastgoed", "transaction", "future"]],
  [translation("fr"), translation("FR", "Conflicting")],
]) {
  test(`conflicts and malformed known fields are read-only: ${JSON.stringify(tags)}`, () => {
    const event = toEventTemplate(draft());
    event.tags.push(...tags);
    const parsed = parseEventTemplate(event);
    expect(parsed.readOnly).toBe(true);
    expect(parsed.diagnostics.length).toBeGreaterThan(0);
    for (const diagnostic of parsed.diagnostics) expect(diagnostic).toMatchObject({ severity: "error", stage: "advertisement", sourceIds: [], path: expect.any(String) });
    expect(() => applyFactEdits(event, {})).toThrow();
  });
}

test("future version and unknown enum stay raw; unknown root fields are not interpreted", () => {
  const event = { kind: 30402, content: "Future", tags: [["vastgoed-schema", "9.0"], ["vastgoed", "transaction", "barter"], ["vastgoed", "new-key", "false"]] };
  const before = structuredClone(event);
  expect(parseEventTemplate(event)).toMatchObject({ readOnly: true, draft: { version: "9.0", facts: { transaction: "barter" } } });
  expect(parseEventTemplate(event).draft.facts).not.toHaveProperty("new-key");
  expect(event).toEqual(before);
  expect(() => applyFactEdits(event, {})).toThrow();
});

test("edits reject unknown keys, invalid enums and scalar arrays", () => {
  const event = toEventTemplate(draft());
  const invalidEdits: Facts[] = [{ future: "x" }, { transaction: "barter" }, { garden: "0" }, { bedrooms: ["1", "2"] }];
  for (const edits of invalidEdits) expect(() => applyFactEdits(event, edits)).toThrow();
});

test("presentation selects a complete bundle in exact, bare, default-base, regional order", () => {
  const event = toEventTemplate({ ...draft(), language: "nl-BE" });
  event.tags.push(translation("fr-CA", "Canadian", "CA", "CA body"), translation("fr", "French", "FR", "FR body"), translation("fr-BE", "Belgian", "BE", "BE body"), translation("de-DE", "German", "DE", "DE body"));
  expect(selectPresentation(event, "FR-be")).toMatchObject({ language: "fr-BE", title: "Belgian", summary: "BE", description: "BE body", fallback: "exact" });
  expect(selectPresentation(event, "fr-CH")).toMatchObject({ language: "fr", title: "French", description: "FR body", fallback: "base" });
  expect(selectPresentation(event, "nl-NL")).toMatchObject({ language: "nl-BE", description: "Default description", fallback: "base" });
  expect(selectPresentation(event, "de-AT")).toMatchObject({ language: "de-DE", description: "DE body", fallback: "base" });
  expect(selectPresentation(event, "es")).toMatchObject({ language: "nl-BE", fallback: "default" });
  event.tags = event.tags.filter(tag => !(tag[0] === "vastgoed-i18n" && tag[1] === "fr"));
  expect(selectPresentation(event, "fr-CH").title).toBe("Canadian");
  event.tags.push(translation("nl", "Bare Dutch"));
  expect(selectPresentation(event, "nl-NL").title).toBe("Bare Dutch");
});

test("invalid and conflicting translations are skipped; identical case-insensitive duplicates collapse", () => {
  const event = toEventTemplate(draft());
  event.tags.push(translation("fr", "First"), translation("FR", "Conflict"), translation("fr-BE", "Valid"), translation("de", "", "", "body"), translation("bad_language"), [...translation("es"), "extra"], translation("it", "Italian"), translation("IT", "Italian"));
  expect(selectPresentation(event, "fr")).toMatchObject({ title: "Valid", fallback: "base", diagnostics: expect.any(Array) });
  expect(selectPresentation(event, "de").title).toBe("House");
  expect(selectPresentation(event, "es").title).toBe("House");
  expect(selectPresentation(event, "it")).toMatchObject({ title: "Italian", fallback: "exact" });
  expect(parseEventTemplate(event).draft.translations?.map(item => item.language)).toEqual(["fr-BE", "it"]);
});

test("default language ambiguity or invalidity leaves raw default text unresolved", () => {
  for (const extra of [["vastgoed-language", "fr"], ["vastgoed-language", "bad_language"], ["vastgoed-language", "en", "extra"]]) {
    const event = toEventTemplate(draft());
    event.tags.push(extra, translation("nl"));
    expect(selectPresentation(event, "nl")).toMatchObject({ language: undefined, title: "House", description: "Default description", fallback: "unresolved" });
  }
  const generic = { kind: 30402, content: "Raw", tags: [] };
  expect(selectPresentation(generic, "en")).toMatchObject({ title: "", summary: "", description: "Raw", fallback: "unresolved" });
  const event = toEventTemplate(draft());
  event.tags.push(["vastgoed-language", "EN"]);
  expect(selectPresentation(event, "en").fallback).toBe("exact");
});
