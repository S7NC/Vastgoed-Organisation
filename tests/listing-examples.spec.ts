import { expect, test } from "@playwright/test";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { listingExampleBundle, listingExamples } from "../app/data/listing-examples";
import { parseEventTemplate, toEventTemplate } from "../app/data/publication-codec";
import { applicableFields, clientFields, publicationCategories, publicationSubtypes, publicationVersion } from "../app/data/publication-fields";
import { publicationExamples, publicationSchema, samplePublication } from "../app/data/publication-spec";
import { validatePublication } from "../app/data/publication-validation";

test("eight curated examples cover exactly four categories and two transactions", () => {
  expect(listingExamples).toHaveLength(8);
  expect(new Set(listingExamples.map(item => item.id)).size).toBe(8);
  expect(new Set(listingExamples.map(item => item.draft.identifier)).size).toBe(8);
  expect(listingExamples.map(item => `${item.draft.facts.category}-${item.draft.facts.transaction}`)).toEqual(publicationCategories.flatMap(category => ["sale", "rent"].map(transaction => `${category}-${transaction}`)));
  expect(listingExamples.map(item => item.draft.facts.subtype)).toEqual(["building-land", "indoor-space", "house", "student-room", "practice", "hospitality", "workshop", "cold-storage"]);
  expect(listingExamples[0]!.draft.price).toEqual({ amount: "240000", currency: "EUR" });
  expect(listingExamples[0]!.draft.facts.plot_area).toBe("800");
  expect(listingExamples[1]!.draft.price).toEqual({ amount: "120", currency: "EUR", frequency: "month" });
  expect(listingExamples[1]!.draft.facts.has_building).toBe("true");
  expect(listingExamples[2]!.draft.price!.amount).toBe("425000");
  expect(listingExamples[5]!.draft.facts.hospitality_type).toBe("restaurant");
});

test("examples are schema-valid, registered, exact-string, image-free and round-trip", () => {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  const validate = ajv.compile(publicationSchema);
  const bundle = listingExampleBundle();
  expect(bundle.version).toBe(publicationVersion);
  expect(bundle.notice).toContain("fictional");
  expect(bundle.examples).toHaveLength(8);
  for (const { id, label, note, draft, event, assessment } of bundle.examples) {
    expect(label.length).toBeGreaterThan(0);
    expect(note.length).toBeGreaterThan(0);
    expect(validate(draft), `${id}: ${JSON.stringify(validate.errors)}`).toBe(true);
    expect(draft.images ?? []).toEqual([]);
    expect(draft.description).toContain("not a real offer");
    expect(publicationSubtypes[draft.facts.category as keyof typeof publicationSubtypes]).toContain(draft.facts.subtype);
    for (const key of Object.keys(draft.facts)) expect(clientFields.some(field => field.key === key), `${id}: ${key}`).toBe(true);
    expect(event).toEqual(toEventTemplate(draft));
    expect(parseEventTemplate(event)).toEqual({ draft, diagnostics: [], readOnly: false });
    expect(assessment).toEqual(validatePublication(draft, { asOf: "2026-12-01" }));
    expect(assessment.profileConformant, id).toBe(true);
    expect(assessment.legalCompliance).toBe("not-certified");
    expect(assessment.publicationChecks).not.toBe("no-known-blockers");
    expect(assessment.diagnostics.filter(item => ["profile-unknown-field", "profile-applicability"].includes(item.ruleId)), id).toEqual([]);
  }
});

test("subtype contexts filter niche fields without hiding them when subtype is unknown", () => {
  const keys = (category: string, subtype?: string) => applicableFields({ category, subtype, transaction: "rent", jurisdiction: "NL" }).map(field => field.key);
  expect(keys("land", "indoor-space")).toContain("parking_clearance");
  expect(keys("land", "building-land")).not.toContain("parking_clearance");
  expect(keys("land", "garage-box")).toContain("parking_access");
  expect(keys("industrial", "cold-storage")).toContain("temperature_min");
  expect(keys("industrial", "workshop")).not.toContain("temperature_min");
  expect(keys("industrial")).toContain("temperature_min");
  expect(keys("commercial", "hospitality")).toContain("seating_capacity");
  expect(keys("commercial", "practice")).not.toContain("seating_capacity");
  expect(keys("residential", "student-room")).toContain("shared_facilities");
});

test("cold storage validates negative temperatures, physical bounds and ordered ranges", () => {
  const draft = structuredClone(listingExamples[7]!.draft);
  const assess = () => validatePublication(draft, { asOf: "2026-12-01" });
  expect(assess().profileConformant).toBe(true);
  draft.facts.temperature_min = "-274";
  expect(assess().diagnostics).toContainEqual(expect.objectContaining({ ruleId: "profile-value", path: "facts.temperature_min" }));
  draft.facts.temperature_min = "-10";
  expect(assess().diagnostics).toContainEqual(expect.objectContaining({ ruleId: "profile-temperature-range" }));
});

test("taxonomy rejects removed categories, retains secondary functions and requires scoped projects", () => {
  const ajv = new Ajv2020({ strict: false });
  addFormats(ajv);
  const validate = ajv.compile(publicationSchema);
  for (const category of ["plot", "parking", "mixed-use"]) {
    const draft = samplePublication();
    draft.facts.category = category;
    expect(validate(draft)).toBe(false);
    expect(validatePublication(draft, { asOf: "2026-12-01" }).profileConformant).toBe(false);
  }
  for (const scope of ["project", "portfolio"]) {
    const draft = samplePublication("NL", "industrial");
    draft.facts.offered_scope = scope;
    draft.facts.building_use = ["industrial", "office"];
    expect(validate(draft)).toBe(false);
    expect(validatePublication(draft, { asOf: "2026-12-01" }).diagnostics).toContainEqual(expect.objectContaining({ ruleId: "profile-components-required" }));
    draft.components = [
      { id: "workshop", facts: { category: "industrial", has_building: "true", building_use: ["industrial"], energy_applicability: "not-assessed" } },
      { id: "office", facts: { category: "commercial", has_building: "true", building_use: ["office"], energy_applicability: "not-assessed" } },
    ];
    expect(validate(draft)).toBe(true);
    expect(validatePublication(draft, { asOf: "2026-12-01" }).profileConformant).toBe(true);
    expect(parseEventTemplate(toEventTemplate(draft)).draft.facts.building_use).toEqual(["industrial", "office"]);
  }
  for (const { draft } of publicationExamples().examples.filter(item => item.transaction === "rent" && item.category !== "residential")) {
    for (const key of ["habitable_area", "reference_rent", "individual_meters", "management_mode"]) expect(draft.facts).not.toHaveProperty(key);
  }
});
