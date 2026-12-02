import { expect, test } from "@playwright/test";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { listingExampleBundle } from "../app/data/listing-examples";
import { parseEventTemplate, toEventTemplate } from "../app/data/publication-codec";
import { clientFields, publicationCategories, publicationVersion } from "../app/data/publication-fields";
import { jurisdictionCodes, publicationRules } from "../app/data/publication-rules";
import { publicationContract, publicationExamples, publicationSchema, samplePublication } from "../app/data/publication-spec";
import { compareDecimals, evaluateCondition, isDate, isDecimal, multiplyRounded, validatePublication } from "../app/data/publication-validation";
import type { Condition, PublicationDraft, Stage } from "../app/data/publication-types";

const asOf = "2026-12-01";
const assess = (draft: unknown, stages?: Stage[]) => validatePublication(draft, { asOf, stages });
const diagnostics = (draft: unknown, ruleId: string) => assess(draft).diagnostics.filter(item => item.ruleId === ruleId);
const componentProject = () => {
  const draft = samplePublication("BE-VLG", "commercial");
  draft.facts.offered_scope = "project";
  draft.facts.building_use = ["office", "residential"];
  draft.components = [
    { id: "dwelling", facts: { category: "residential", has_building: "true", building_use: ["residential"], energy_applicability: "not-assessed" } },
    { id: "office", facts: { category: "commercial", has_building: "true", building_use: ["office"], energy_applicability: "not-assessed" } },
  ];
  return draft;
};

test("the downloadable JSON Schema compiles and validates all 32 exact-string drafts", () => {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  const validate = ajv.compile(publicationSchema);
  for (const { draft } of publicationExamples().examples) expect(validate(draft), JSON.stringify(validate.errors)).toBe(true);
  for (const patch of [{ summary: 42 }, { images: {} }, { images: [{ url: "https://user:secret@example.com/photo.jpg" }] }, { geohashes: "u1" }, { publishedAt: "yesterday" }, { components: [] }, { facts: { ...samplePublication().facts, energy_issued_on: "2026-02-30" } }]) {
    expect(validate({ ...samplePublication(), ...patch }), JSON.stringify(patch)).toBe(false);
  }
});

test("runtime validation rejects malformed optional values, language aliases and component score inheritance", () => {
  for (const patch of [{ language: { toString: null } }, { price: { amount: "1000", currency: "EUR", frequency: { toString: null } } }, { summary: 42 }, { images: {} }, { images: [{ url: "https://user:secret@example.com/photo.jpg" }] }, { images: [{ url: "https://" }] }, { geohashes: "u1" }, { publishedAt: "yesterday" }, { components: [] }, { translations: [{ language: "fr", title: "Titre", summary: 3, description: "Texte" }] }]) {
    const input = { ...samplePublication(), ...patch };
    expect(() => assess(input)).not.toThrow();
    expect(assess(input).profileConformant).toBe(false);
    expect(assess(input, ["contract"]).publicationChecks).toBe("blocked");
  }
  const alias = samplePublication();
  alias.language = "he";
  alias.translations = [{ language: "iw", title: "Title", description: "Description" }];
  expect(diagnostics(alias, "profile-translation-conflict")).toHaveLength(1);
  const parts = componentProject();
  parts.facts.flood_g_score = "A";
  const scores = diagnostics(parts, "vlg-flood-building");
  expect(scores).toHaveLength(2);
  expect(scores.every(item => item.severity === "error")).toBe(true);
});

test("Flemish rental publicity collects rent and costs without borrowing long-lease flood scope", () => {
  const draft = samplePublication("BE-VLG", "residential", "rent");
  expect(diagnostics(draft, "vlg-rental-price")).toEqual([]);
  expect(diagnostics(draft, "vlg-rental-charges")).toEqual([]);
  delete draft.facts.charges_details;
  expect(diagnostics(draft, "vlg-rental-charges")).toMatchObject([{ severity: "error" }]);
  delete draft.price;
  expect(diagnostics(draft, "vlg-rental-price")).toMatchObject([{ severity: "error" }]);
  expect(diagnostics(draft, "vlg-flood-parcel")).toEqual([]);
});

test("registry keys, sources, rule references and nested condition fields are declared", () => {
  const contract = publicationContract();
  const keys = clientFields.map(field => field.key);
  const sources = contract.sources.map(source => source.id);
  const ruleIds = publicationRules.map(rule => rule.id);
  for (const ids of [keys, sources, ruleIds]) expect(new Set(ids).size).toBe(ids.length);
  const declared = new Set([...keys, "has_price", "price_amount", "price_currency", "price_frequency"]);
  const visit = (condition: Condition): string[] => {
    if ("all" in condition) return condition.all.flatMap(visit);
    if ("any" in condition) return condition.any.flatMap(visit);
    if ("not" in condition) return visit(condition.not);
    expect(declared.has(condition.field), condition.field).toBe(true);
    return [condition.field];
  };
  for (const rule of publicationRules) {
    for (const key of rule.fields) expect(declared.has(key), `${rule.id}: ${key}`).toBe(true);
    for (const condition of [rule.when, rule.require]) {
      if (condition) visit(condition);
    }
    for (const id of rule.sourceIds) expect(sources, rule.id).toContain(id);
  }
  for (const field of contract.fields) {
    for (const id of field.sourceIds ?? []) expect(sources, field.key).toContain(id);
    for (const id of field.ruleIds) expect(ruleIds, field.key).toContain(id);
    if (field.appliesWhen) visit(field.appliesWhen);
  }
});

test("every field example obeys its registered value syntax and appears in the schema", () => {
  const properties = publicationSchema.$defs.facts.properties;
  expect(Object.keys(properties).sort()).toEqual(clientFields.map(field => field.key).sort());
  for (const field of clientFields) {
    expect(Array.isArray(field.example), field.key).toBe(!!field.repeat);
    const values = Array.isArray(field.example) ? field.example : [field.example];
    for (const value of values) {
      expect(typeof value, field.key).toBe("string");
      expect(value!.trim(), field.key).not.toBe("");
      if (field.options) expect(field.options, field.key).toContain(value);
      if (field.type === "boolean") expect(["true", "false"], field.key).toContain(value);
      if (field.type === "date") expect(isDate(value!), field.key).toBe(true);
      if (field.type === "url") {
        expect.soft(URL.canParse(value!), `${field.key}: ${value}`).toBe(true);
        if (URL.canParse(value!)) expect(new URL(value!).protocol, field.key).toBe("https:");
      }
      if (["decimal", "integer"].includes(field.type)) {
        expect(isDecimal(value!), field.key).toBe(true);
        if (field.type === "integer") expect(value, field.key).not.toContain(".");
        if (field.minimum !== undefined) expect(compareDecimals(value!, field.minimum), field.key).toBeGreaterThanOrEqual(0);
        if (field.maximum !== undefined) expect(compareDecimals(value!, field.maximum), field.key).toBeLessThanOrEqual(0);
      }
      // Text examples are illustrative, not country codes, certificate IDs or legal assertions.
    }
    expect(properties[field.key]).toHaveProperty("type", field.repeat ? "array" : "string");
  }
});

test("all 32 jurisdiction/category/transaction samples round-trip meaningful exact strings", () => {
  const examples = publicationExamples();
  expect(examples.version).toBe(publicationVersion);
  expect(examples.examples).toHaveLength(32);
  expect(new Set(examples.examples.map(item => `${item.jurisdiction}/${item.category}/${item.transaction}`)).size).toBe(32);
  for (const { draft, event, assessment, jurisdiction } of examples.examples) {
    expect(toEventTemplate(draft)).toEqual(event);
    expect(parseEventTemplate(event)).toEqual({ draft, diagnostics: [], readOnly: false });
    expect(event.content).toContain("not a real offer");
    expect(event.tags).toContainEqual(["price", draft.price!.amount, "EUR", ...(draft.price!.frequency ? [draft.price!.frequency] : [])]);
    expect(draft.title).toContain(jurisdiction);
    expect(assessment.legalCompliance).toBe("not-certified");
    expect(assessment.coverageGaps.length).toBeGreaterThan(0);
  }
  expect(publicationCategories).toEqual(["land", "residential", "commercial", "industrial"]);
  expect(jurisdictionCodes).toHaveLength(4);
});

test("modern Flemish residential/kNR certificates allow score OR label and reference OR complete address", () => {
  for (const scheme of ["BE-VLG-EPC", "BE-VLG-EPC-kNR"]) {
    for (const retained of ["energy_score", "energy_label"]) {
      const draft = samplePublication();
      draft.facts.energy_scheme = scheme;
      delete draft.facts[retained === "energy_score" ? "energy_label" : "energy_score"];
      expect(diagnostics(draft, "vlg-epc-residential-knr-modern")).toEqual([]);
      expect(diagnostics(draft, "vlg-epc-identification")).toEqual([]);
      delete draft.facts[retained];
      expect(diagnostics(draft, "vlg-epc-residential-knr-modern")).toMatchObject([{ severity: "error" }]);
    }
  }
  const draft = samplePublication();
  delete draft.facts.energy_reference;
  expect(diagnostics(draft, "vlg-epc-identification")).toHaveLength(1);
  Object.assign(draft.facts, { full_address_public: "true", street: "Example Street", house_number: "12", postal_code: "3600" });
  expect(diagnostics(draft, "vlg-epc-identification")).toEqual([]);
  expect(diagnostics(draft, "profile-public-address")).toEqual([]);
  delete draft.facts.house_number;
  expect(diagnostics(draft, "profile-public-address")).toHaveLength(1);
});

test("Flemish NR requires both indicators while pre-2019 residential EPC requires a score", () => {
  const draft = samplePublication("BE-VLG", "commercial");
  draft.facts.energy_scheme = "BE-VLG-EPC-NR";
  expect(diagnostics(draft, "vlg-epc-nr")).toEqual([]);
  for (const key of ["energy_label", "energy_score"]) {
    const missing = structuredClone(draft);
    delete missing.facts[key];
    expect(diagnostics(missing, "vlg-epc-nr")).toMatchObject([{ severity: "error" }]);
  }
  Object.assign(draft.facts, { energy_scheme: "BE-VLG-EPC", energy_issued_on: "2018-12-31" });
  delete draft.facts.energy_label;
  expect(diagnostics(draft, "vlg-epc-residential-knr-legacy")).toEqual([]);
  delete draft.facts.energy_score;
  expect(diagnostics(draft, "vlg-epc-residential-knr-legacy")).toHaveLength(1);
});

test("Flemish flood rules distinguish 12/108/109 months, unknown duration, and bare plots", () => {
  const draft = samplePublication("BE-VLG", "residential", "rent");
  for (const months of ["12", "108", "109", undefined]) {
    if (months === undefined) delete draft.facts.lease_months;
    else draft.facts.lease_months = months;
    const result = assess(draft);
    const flood = result.diagnostics.filter(item => item.ruleId.startsWith("vlg-flood-"));
    if (months === "12" || months === "108") {
      expect(flood).toEqual([]);
      expect(result.checkedRuleIds.some(id => id.startsWith("vlg-flood-"))).toBe(false);
    } else {
      expect(flood).toHaveLength(2);
      expect(flood.every(item => item.severity === (months ? "error" : "review"))).toBe(true);
      if (!months) expect(flood.every(item => item.message.startsWith("Applicability unresolved:"))).toBe(true);
    }
  }
  const plot = samplePublication("BE-VLG", "land");
  expect(diagnostics(plot, "vlg-flood-building")).toEqual([]);
  expect(assess(plot).checkedRuleIds).not.toContain("vlg-flood-building@facts");
  delete plot.facts.flood_p_score;
  expect(diagnostics(plot, "vlg-flood-parcel")).toMatchObject([{ severity: "error" }]);
});

test("Brussels housing rental requires base rent and public details, not office rental", () => {
  const draft = samplePublication("BE-BRU", "residential", "rent");
  Object.assign(draft.facts, { full_address_public: "true", street: "Example Street", house_number: "12", postal_code: "1000" });
  expect(diagnostics(draft, "bru-rental-housing-information")).toEqual([]);
  for (const key of ["full_address_public", "habitable_area", "reference_rent", "individual_meters", "management_mode", "lease_type"]) {
    const missing = structuredClone(draft);
    delete missing.facts[key];
    expect(diagnostics(missing, "bru-rental-housing-information"), key).toHaveLength(1);
  }
  delete draft.facts.base_rent_excludes_charges;
  expect(diagnostics(draft, "profile-base-rent")).toHaveLength(1);
  delete draft.price;
  draft.facts.price_mode = "on-request";
  expect(diagnostics(draft, "bru-wal-rental-base-price")).toMatchObject([{ severity: "error" }]);
  const office = samplePublication("BE-BRU", "commercial", "rent");
  delete office.facts.base_rent_excludes_charges;
  delete office.price;
  office.facts.price_mode = "on-request";
  for (const id of ["profile-base-rent", "bru-wal-rental-base-price", "bru-rental-housing-information", "bru-rental-charges"]) expect(diagnostics(office, id), id).toEqual([]);
});

test("Walloon PEB requires class, reference, specific and total energy plus rendering review", () => {
  const draft = samplePublication("BE-WAL");
  expect(diagnostics(draft, "wal-residential-peb")).toEqual([]);
  expect(diagnostics(draft, "wal-peb-presentation-review")).toMatchObject([{ severity: "review", stage: "advertisement" }]);
  for (const key of ["energy_label", "energy_reference", "energy_score", "energy_total_consumption"]) {
    const missing = structuredClone(draft);
    delete missing.facts[key];
    expect(diagnostics(missing, "wal-residential-peb"), key).toMatchObject([{ severity: "error" }]);
  }
  const rental = samplePublication("BE-WAL", "residential", "rent");
  delete rental.facts.base_rent_excludes_charges;
  expect(diagnostics(rental, "profile-base-rent")).toHaveLength(1);
});

test("Dutch modern energy needs label and numeric indicator; legacy and exempt remain review", () => {
  const draft = samplePublication("NL");
  for (const [key, id] of [["energy_label", "nl-energy-label"], ["energy_score", "nl-energy-numeric-indicator"]]) {
    const missing = structuredClone(draft);
    delete missing.facts[key!];
    expect(diagnostics(missing, id!)).toMatchObject([{ severity: "error" }]);
  }
  draft.facts.energy_issued_on = "2020-12-31";
  delete draft.facts.energy_score;
  expect(diagnostics(draft, "nl-energy-numeric-indicator")).toEqual([]);
  expect(diagnostics(draft, "nl-energy-legacy-review")).toMatchObject([{ severity: "review" }]);
  for (const jurisdiction of jurisdictionCodes) {
    const exempt = samplePublication(jurisdiction);
    Object.assign(exempt.facts, { energy_applicability: "exempt", energy_exemption_reason: "Requires document verification" });
    expect(diagnostics(exempt, "energy-exemption-review")).toMatchObject([{ severity: "review" }]);
    expect(assess(exempt).publicationChecks).toMatch(/blocked|needs-review/);
  }
});

test("office components cannot inherit an industrial energy exemption or change jurisdiction", () => {
  const draft = samplePublication("NL", "industrial");
  Object.assign(draft.facts, { energy_applicability: "exempt", energy_exemption_reason: "Industrial process" });
  draft.components = [
    { id: "factory", facts: { category: "industrial", has_building: "true", building_use: ["industrial"], energy_applicability: "exempt" } },
    { id: "office", facts: { category: "commercial", has_building: "true", building_use: ["office"], energy_applicability: "required" } },
  ];
  expect(diagnostics(draft, "nl-energy-label")).toContainEqual(expect.objectContaining({ path: "components.1.facts", severity: "error" }));
  expect(diagnostics(draft, "energy-exemption-review").map(item => item.path)).toEqual(["components.0.facts"]);
  draft.components[1]!.facts.jurisdiction = "BE-VLG";
  expect(diagnostics(draft, "profile-component-context")).toHaveLength(1);
  for (const jurisdiction of jurisdictionCodes) {
    const conflict = samplePublication(jurisdiction);
    conflict.facts.country = jurisdiction === "NL" ? "BE" : "NL";
    expect(diagnostics(conflict, "profile-country-jurisdiction")).toHaveLength(1);
  }
});

test("prices stay exact, on-request omits rather than fabricates zero, and rounding uses BigInt", () => {
  for (const [rate, area, total] of [["46", "3800", "174800"], ["1.005", "1", "1.01"], ["9007199254740993", "3", "27021597764222979"]]) {
    expect(multiplyRounded(rate!, area!, 2)).toBe(total);
    const draft = samplePublication("NL", "industrial");
    Object.assign(draft.facts, { rate_amount: rate, rate_area: area });
    draft.price!.amount = total!;
    expect(diagnostics(draft, "profile-rate-total")).toEqual([]);
    draft.price!.amount = "1";
    expect(diagnostics(draft, "profile-rate-total")).toHaveLength(1);
  }
  expect(multiplyRounded("0.00000001", "3", 8)).toBe("0.00000003");
  const draft = samplePublication("NL", "land");
  delete draft.price;
  delete draft.facts.price_basis;
  draft.facts.price_mode = "on-request";
  expect(diagnostics(draft, "profile-price")).toEqual([]);
  expect(toEventTemplate(draft).tags.some(tag => tag[0] === "price")).toBe(false);
  draft.price = { amount: "0", currency: "EUR" };
  expect(diagnostics(draft, "profile-on-request")).toHaveLength(1);
});

test("authoring rejects invalid strings, ranges and missing context, without upgrading old readable events", () => {
  for (const value of ["01", "1.0", "NaN", "-0", "1e3"]) {
    expect(isDecimal(value)).toBe(false);
    const draft = samplePublication();
    draft.facts.living_area = value;
    expect(diagnostics(draft, "profile-value")).toContainEqual(expect.objectContaining({ path: "facts.living_area" }));
  }
  const draft = samplePublication();
  Object.assign(draft.facts, { floor: "-1", latitude: "91", longitude: "181", energy_issued_on: "2026-02-30" });
  const invalid = diagnostics(draft, "profile-value").map(item => item.path);
  expect(invalid).toEqual(expect.arrayContaining(["facts.latitude", "facts.longitude", "facts.energy_issued_on"]));
  expect(invalid).not.toContain("facts.floor");
  expect(isDate("2026-02-30")).toBe(false);
  expect(isDate("2024-02-29")).toBe(true);
  for (const key of ["category", "transaction", "country", "jurisdiction", "has_building"]) {
    const missing = samplePublication();
    delete missing.facts[key];
    expect(diagnostics(missing, "profile-required")).toContainEqual(expect.objectContaining({ path: `facts.${key}` }));
  }
  expect(publicationSchema.properties.facts.allOf[1]!.required).toEqual(["category", "transaction", "country", "jurisdiction", "has_building"]);
  expect(publicationSchema.properties.version.const).toBe(publicationVersion);
  const old = toEventTemplate(samplePublication());
  old.tags.find(tag => tag[0] === "vastgoed-schema")![1] = "0.1.0-draft";
  const before = structuredClone(old);
  const parsed = parseEventTemplate(old);
  expect(parsed.readOnly).toBe(false);
  expect(parsed.draft.version).toBe("0.1.0-draft");
  expect(diagnostics(parsed.draft, "profile-version")).toHaveLength(1);
  expect(() => toEventTemplate(parsed.draft)).toThrow();
  expect(old).toEqual(before);
});

test("stage selection keeps WWS contract diagnostics but excludes other-stage errors from ad status", () => {
  const draft = samplePublication("NL", "residential", "rent");
  draft.facts.deposit = "3001";
  const advertisement = assess(draft, ["advertisement"]);
  expect(advertisement.diagnostics).toContainEqual(expect.objectContaining({ ruleId: "nl-rental-points-calculation", stage: "contract", severity: "review" }));
  expect(advertisement.diagnostics).toContainEqual(expect.objectContaining({ ruleId: "profile-nl-deposit", stage: "pre-contract", severity: "error" }));
  expect(advertisement.diagnostics.filter(item => item.stage === "advertisement" && item.severity === "error")).toEqual([]);
  expect(advertisement.coverageGaps.length).toBeGreaterThan(0);
  expect(advertisement.publicationChecks).toBe("needs-review");
  expect(assess(draft, ["advertisement", "pre-contract"]).publicationChecks).toBe("blocked");
  expect(evaluateCondition({ field: "lease_months", op: "gt", value: "108" }, {})).toBeUndefined();
});

test("malformed runtime drafts produce diagnostics without throwing, and synthetic price cannot be spoofed", () => {
  const malformed: unknown[] = [null, [], "draft", 42, { ...samplePublication(), facts: null },
    { ...samplePublication(), facts: { category: 1, transaction: false, building_use: {}, energy_score: [null] } },
    { ...samplePublication(), price: { amount: {}, currency: [] }, components: [null, { id: "office", facts: false }], translations: [null], images: [null] },
    { ...samplePublication(), components: {}, translations: {} }];
  for (const input of malformed) {
    expect(() => assess(input), JSON.stringify(input)).not.toThrow();
    expect(assess(input).diagnostics.length).toBeGreaterThan(0);
    expect(assess(input).profileConformant).toBe(false);
  }
  const draft = samplePublication("BE-BRU", "residential", "rent");
  delete draft.price;
  Object.assign(draft.facts, { price_mode: "on-request", has_price: "true", price_amount: "1500", price_currency: "EUR", price_frequency: "month" });
  Object.assign(draft, { has_price: "true", price_amount: "1500" });
  expect(diagnostics(draft, "bru-wal-rental-base-price")).toMatchObject([{ severity: "error" }]);
  const priced = samplePublication("BE-BRU", "residential", "rent");
  Object.assign(priced.facts, { has_price: "false", price_amount: "" });
  expect(diagnostics(priced, "bru-wal-rental-base-price")).toEqual([]);
});

test("publication UI exposes context, raw JSON, sources, rule controls and date at all target widths", async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/en/specification/publication");
  const checker = page.getByRole("region", { name: "Conditional publication requirements" });
  const editor = page.getByLabel("Editable publication draft (JSON)");
  await expect(editor).toBeVisible();
  await page.getByRole("combobox", { name: "Publication jurisdiction", exact: true }).selectOption("NL");
  await page.getByRole("combobox", { name: "Publication category", exact: true }).selectOption("residential");
  await page.getByRole("combobox", { name: "Publication transaction", exact: true }).selectOption("rent");
  await expect(editor).toHaveValue(/"jurisdiction": "NL"/);
  await page.getByLabel("Assessment stages", { exact: true }).selectOption("advertisement");
  await page.getByLabel("Assessment date", { exact: true }).fill(asOf);
  const catalogue = checker.locator("details.rule-catalogue");
  await catalogue.locator("summary").first().click();
  const numeric = catalogue.locator("article").filter({ has: page.getByRole("heading", { name: "nl-energy-numeric-indicator", exact: true }) });
  await expect(numeric.getByRole("link", { name: /nl-energy-housing:/ })).toHaveAttribute("href", /^https:\/\//);
  await numeric.getByText("Applicability and requirement JSON (when / require)", { exact: true }).click();
  await expect(numeric.locator("pre")).toContainText('"energy_issued_on"');
  await editor.fill("{");
  await expect(editor).toHaveAttribute("aria-invalid", "true");
  await expect(checker.getByRole("alert")).toContainText("Invalid JSON:");
  await page.getByRole("button", { name: "Reset sample JSON" }).click();
  await expect(editor).toHaveAttribute("aria-invalid", "false");
  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(editor).toBeVisible();
    await expect(page.getByLabel("Assessment date", { exact: true })).toHaveValue(asOf);
    await expect(checker.getByRole("alert")).toBeEmpty();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `overflow at ${width}`).toBe(true);
  }
  expect(errors).toEqual([]);
  await page.screenshot({ path: testInfo.outputPath("publication-desktop.png"), fullPage: true });
  await page.setViewportSize({ width: 320, height: 900 });
  await page.screenshot({ path: testInfo.outputPath("publication-mobile.png"), fullPage: true });
});

test("download endpoints expose the current version, complete counts and matching authoring schema", async ({ request }) => {
  for (const [path, expected] of [
    ["publication.json", publicationContract()],
    ["publication.schema.json", publicationSchema],
    ["publication-examples.json", publicationExamples()],
    ["listing-examples.json", listingExampleBundle()],
  ] as const) {
    const response = await request.get(`/specification/${path}`);
    expect(response.ok(), path).toBe(true);
    expect(response.headers()["content-type"]).toContain("application/json");
    expect(await response.json(), path).toEqual(expected);
  }
  const contract = await (await request.get("/specification/publication.json")).json();
  expect(contract.version).toBe(publicationVersion);
  expect(contract.fields).toHaveLength(clientFields.length);
  expect(contract.rules).toHaveLength(publicationRules.length);
  expect(contract.jurisdictions).toEqual([...jurisdictionCodes]);
  expect(contract.coverageGaps).toHaveLength(4);
});
