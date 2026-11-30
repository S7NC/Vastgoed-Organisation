export const categories = ["residential", "commercial", "industrial", "plot"] as const;
export type Category = typeof categories[number];
export type Field = {
  key: string;
  label: string;
  type: "text" | "decimal" | "integer" | "boolean" | "date" | "url" | "select";
  group: string;
  categories?: readonly Category[];
  transaction?: "rent" | "sale";
  unit?: string;
  options?: readonly string[];
  repeat?: boolean;
  requirement?: string;
  evidence: "proposal" | "immoweb" | "funda";
};

export const specVersion = "0.1.0-draft";
export const fields: Field[] = [
  { key: "category", label: "Property category", type: "select", group: "Identity", options: categories, requirement: "Required by this publishing profile", evidence: "proposal" },
  { key: "subtype", label: "Property subtype", type: "text", group: "Identity", requirement: "Recommended; open vocabulary, see subtype examples", evidence: "immoweb" },
  { key: "transaction", label: "Transaction", type: "select", group: "Identity", options: ["sale", "rent"], requirement: "Required by this publishing profile", evidence: "immoweb" },
  { key: "reference", label: "Publisher's internal public reference", type: "text", group: "Identity", evidence: "proposal" },
  { key: "availability", label: "Availability", type: "select", group: "Identity", options: ["available", "under-offer", "reserved", "sold", "let", "withdrawn"], evidence: "funda" },
  { key: "available_from", label: "Available from", type: "date", group: "Identity", evidence: "proposal" },
  { key: "acceptance", label: "Acceptance / handover terms", type: "text", group: "Identity", evidence: "funda" },
  { key: "country", label: "Country (ISO 3166-1 alpha-2)", type: "text", group: "Location", requirement: "Required by profile; uppercase two-letter code", evidence: "proposal" },
  ...["region", "municipality", "postal_code", "street", "house_number", "unit"].map(key => ({ key, label: key.replaceAll("_", " "), type: "text" as const, group: "Location", evidence: "proposal" as const })),
  { key: "location_precision", label: "Published location precision", type: "select", group: "Location", options: ["exact", "street", "neighbourhood", "municipality"], requirement: "Required if publishing coordinates", evidence: "proposal" },
  { key: "latitude", label: "Public latitude", type: "decimal", group: "Location", unit: "degrees WGS84, -90..90", evidence: "proposal" },
  { key: "longitude", label: "Public longitude", type: "decimal", group: "Location", unit: "degrees WGS84, -180..180", evidence: "proposal" },
  { key: "price_basis", label: "Basis of standard price", type: "select", group: "Price", options: ["total"], requirement: "Standard price is always the total for the offered scope", evidence: "proposal" },
  { key: "price_mode", label: "Price presentation", type: "select", group: "Price", options: ["fixed", "from", "offers-from", "on-request", "auction"], evidence: "proposal" },
  { key: "rate_amount", label: "Additional area-based rate", type: "decimal", group: "Price", unit: "same currency as price; per m2", evidence: "funda" },
  { key: "rate_area", label: "Area used to compute total", type: "decimal", group: "Price", unit: "m2", evidence: "proposal" },
  { key: "vat", label: "VAT treatment", type: "select", group: "Price", options: ["included", "excluded", "exempt", "unknown"], evidence: "proposal" },
  { key: "sale_costs", label: "Purchaser/vendor cost convention", type: "text", group: "Price", transaction: "sale", evidence: "funda" },
  ...["deposit", "service_charges", "association_fees"].map(key => ({ key, label: key.replaceAll("_", " "), type: "decimal" as const, group: "Price", unit: "listing currency", evidence: "proposal" as const })),
  { key: "charges_frequency", label: "Recurring charges frequency", type: "select", group: "Price", options: ["month", "year"], evidence: "proposal" },
  { key: "utilities_included", label: "Included utilities", type: "text", group: "Rental", transaction: "rent", repeat: true, evidence: "immoweb" },
  { key: "furnishing", label: "Furnishing", type: "select", group: "Rental", transaction: "rent", options: ["unfurnished", "part-furnished", "furnished"], evidence: "immoweb" },
  { key: "minimum_lease_months", label: "Minimum lease duration", type: "integer", group: "Rental", transaction: "rent", unit: "months", evidence: "immoweb" },
  { key: "lease_terms", label: "Lease terms", type: "text", group: "Rental", transaction: "rent", evidence: "proposal" },
  { key: "pets_policy", label: "Pets policy", type: "select", group: "Rental", transaction: "rent", options: ["allowed", "by-agreement", "not-allowed", "unknown"], evidence: "immoweb" },
  ...["living_area", "usable_area", "lettable_area", "gross_area", "plot_area", "terrace_area", "garden_area"].map(key => ({ key, label: key.replaceAll("_", " "), type: "decimal" as const, group: "Areas", unit: "m2", evidence: (key === "living_area" || key === "plot_area" ? "immoweb" : "proposal") as Field["evidence"] })),
  { key: "measurement_standard", label: "Area measurement standard / source", type: "text", group: "Areas", requirement: "Recommended with area; do not equate BE living area and NL NEN 2580", evidence: "proposal" },
  ...["rooms", "bedrooms", "bathrooms", "toilets"].map(key => ({ key, label: key, type: "integer" as const, group: "Residential", categories: ["residential"] as const, evidence: (key === "bedrooms" || key === "bathrooms" ? "immoweb" : "proposal") as Field["evidence"] })),
  { key: "floor", label: "Unit floor", type: "integer", group: "Residential", categories: ["residential", "commercial"], unit: "ground=0; basements negative", evidence: "immoweb" },
  { key: "floors", label: "Number of building floors", type: "integer", group: "Building", categories: ["residential", "commercial", "industrial"], evidence: "funda" },
  { key: "construction_year", label: "Construction year", type: "integer", group: "Building", categories: ["residential", "commercial", "industrial"], evidence: "funda" },
  { key: "renovation_year", label: "Last renovation year", type: "integer", group: "Building", evidence: "proposal" },
  { key: "construction_stage", label: "Construction stage", type: "select", group: "Building", options: ["existing", "new-build", "off-plan", "under-construction"], evidence: "funda" },
  { key: "condition", label: "Condition", type: "select", group: "Building", options: ["new", "good", "renovation-needed", "demolition", "unknown"], evidence: "proposal" },
  ...["garden", "terrace", "balcony", "lift", "wheelchair_access", "pool", "cellar", "attic", "solar_panels", "heat_pump", "double_glazing"].map(key => ({ key, label: key.replaceAll("_", " "), type: "boolean" as const, group: "Amenities", categories: ["residential", "commercial"] as const, evidence: "proposal" as const })),
  { key: "parking_spaces", label: "Parking spaces", type: "integer", group: "Amenities", evidence: "funda" },
  { key: "garage_spaces", label: "Garage spaces", type: "integer", group: "Amenities", evidence: "proposal" },
  { key: "heating", label: "Heating systems", type: "text", group: "Energy", repeat: true, evidence: "proposal" },
  { key: "energy_scheme", label: "Energy certificate jurisdiction / scheme", type: "text", group: "Energy", requirement: "Required with label or score; e.g. BE-VLG-EPC, BE-WAL-PEB, NL-energylabel", evidence: "proposal" },
  { key: "energy_label", label: "Energy label", type: "text", group: "Energy", evidence: "funda" },
  { key: "energy_score", label: "Energy consumption score", type: "decimal", group: "Energy", unit: "kWh/m2/year", evidence: "proposal" },
  { key: "energy_reference", label: "Public certificate reference", type: "text", group: "Energy", evidence: "proposal" },
  { key: "energy_valid_until", label: "Certificate valid until", type: "date", group: "Energy", evidence: "proposal" },
  ...["office_area", "retail_area", "storage_area", "production_area", "warehouse_area", "yard_area"].map(key => ({ key, label: key.replaceAll("_", " "), type: "decimal" as const, group: "Business", categories: ["commercial", "industrial"] as const, unit: "m2", evidence: (key === "office_area" ? "funda" : "proposal") as Field["evidence"] })),
  { key: "frontage", label: "Street / shop frontage", type: "decimal", group: "Business", categories: ["commercial", "plot"], unit: "m", evidence: "proposal" },
  { key: "permitted_use", label: "Permitted uses", type: "text", group: "Planning", repeat: true, evidence: "funda" },
  { key: "occupancy", label: "Occupancy", type: "select", group: "Business", options: ["vacant", "owner-occupied", "tenanted", "part-tenanted", "unknown"], evidence: "proposal" },
  { key: "annual_rental_income", label: "Current annual rental income", type: "decimal", group: "Business", categories: ["commercial", "industrial"], transaction: "sale", unit: "listing currency/year", evidence: "proposal" },
  ...[ ["clear_height", "m"], ["floor_load", "kg/m2"], ["power_capacity", "kVA"], ["contracted_power", "kW"], ["crane_capacity", "kg"] ].map(([key, unit]) => ({ key: key!, label: key!.replaceAll("_", " "), type: "decimal" as const, group: "Industrial", categories: ["industrial"] as const, unit, evidence: (key === "floor_load" ? "proposal" : "funda") as Field["evidence"] })),
  ...["loading_docks", "overhead_doors"].map(key => ({ key, label: key.replaceAll("_", " "), type: "integer" as const, group: "Industrial", categories: ["industrial"] as const, evidence: "proposal" as const })),
  { key: "truck_access", label: "Truck access", type: "boolean", group: "Industrial", categories: ["industrial"], evidence: "proposal" },
  { key: "environmental_class", label: "Permitted environmental activity class", type: "text", group: "Industrial", categories: ["industrial"], evidence: "funda" },
  ...["zoning", "planning_authority", "cadastral_reference", "tenure", "easements", "building_permit", "subdivision_permit", "preemption_right", "heritage_status", "soil_status", "flood_risk", "flood_p_score", "flood_g_score", "asbestos_status", "electrical_inspection", "renovation_obligation"].map(key => ({ key, label: key.replaceAll("_", " "), type: "text" as const, group: "Regional disclosures", requirement: "Jurisdiction-dependent; verify local legal obligations, not a legal compliance guarantee", evidence: "proposal" as const })),
  ...["buildable_area", "maximum_footprint"].map(key => ({ key, label: key.replaceAll("_", " "), type: "decimal" as const, group: "Plot", categories: ["plot"] as const, unit: "m2", evidence: (key === "maximum_footprint" ? "immoweb" : "proposal") as Field["evidence"] })),
  ...["plot_depth", "building_depth", "maximum_height"].map(key => ({ key, label: key.replaceAll("_", " "), type: "decimal" as const, group: "Plot", categories: ["plot"] as const, unit: "m", evidence: (key === "building_depth" ? "immoweb" : "proposal") as Field["evidence"] })),
  { key: "utilities", label: "Available utility connections", type: "text", group: "Plot", categories: ["plot"], repeat: true, evidence: "proposal" },
  { key: "road_access", label: "Legal road access", type: "text", group: "Plot", categories: ["plot"], evidence: "proposal" },
  { key: "floor_plan", label: "Public floor-plan URL", type: "url", group: "Media", repeat: true, evidence: "funda" },
  { key: "video", label: "Public video URL", type: "url", group: "Media", repeat: true, evidence: "funda" },
  { key: "virtual_tour", label: "Virtual / 360 tour URL", type: "url", group: "Media", repeat: true, evidence: "immoweb" },
  { key: "brochure", label: "Public brochure URL", type: "url", group: "Media", repeat: true, evidence: "funda" },
  { key: "contact_url", label: "Public publisher contact page", type: "url", group: "Contact", evidence: "proposal" },
];

export const subtypes: Record<Category, string[]> = {
  residential: ["house", "apartment", "studio", "villa", "penthouse", "duplex", "bungalow", "farmhouse", "castle", "chalet", "static-caravan", "student-room", "service-flat", "holiday-home", "houseboat", "apartment-block", "other"],
  commercial: ["office", "retail", "hospitality", "practice", "mixed-use", "hotel", "leisure", "care", "education", "other"],
  industrial: ["warehouse", "production", "logistics", "workshop", "business-unit", "outdoor-storage", "other"],
  plot: ["building-land", "agricultural", "industrial-land", "woodland", "recreational", "other"],
};

export const sources = [
  { id: "nip99", label: "NIP-99: classified listings", url: "https://github.com/nostr-protocol/nips/blob/master/99.md", note: "Verified standard: event kinds, Markdown content, standard tags, recurring price, image and geohash conventions." },
  { id: "nip01", label: "NIP-01: events, tags and relay filters", url: "https://github.com/nostr-protocol/nips/blob/master/01.md", note: "Verified standard: strings in tags, signatures, addressable identity, exact-match single-letter tag filters." },
  { id: "immoweb", label: "Immoweb: house for sale, Lier", url: "https://www.immoweb.be/en/classified/house/for-sale/lier/2500/22030009", note: "Observed public listing: bedrooms, bathrooms, living/plot area, tour, and regional disclosures in description. Not a publishing-form audit." },
  { id: "rent", label: "Immoweb: apartment for rent, Antwerpen", url: "https://www.immoweb.be/en/classified/apartment/for-rent/antwerpen-2018/2018/22030001", note: "Observed: monthly rent, floor, furnishing, utilities, minimum term, deposit and pets policy (some in description)." },
  { id: "plot", label: "Immoweb: building plot, Wielsbeke", url: "https://www.immoweb.be/en/classified/building-land/for-sale/wielsbeke/8710/22030004", note: "Observed: plot area, per-area price, maximum footprint and building depths. Legal/tax claims are not adopted by this profile." },
  { id: "funda", label: "Funda in Business: industrial premises, Heijen", url: "https://www.fundainbusiness.nl/bedrijfshal/heijen/object-44529374-de-groote-heeze-37/", note: "Observed: EUR/m2/year, office/hall/plot areas, year, floors, energy label, power, cranes, doors and environmental class. Source has conflicting clear-height values: never silently resolve conflicting data." },
  { id: "funda-home", label: "Funda: residential categories", url: "https://www.funda.nl/", note: "Homepage inspected; residential search blocked (403). No claim of exhaustive residential input coverage." },
  { id: "zimmo", label: "Zimmo: verification outstanding", url: "https://www.zimmo.be/nl/", note: "Homepage, search and blog requests blocked (403). No fields marked verified against Zimmo; obtain publishing screenshots/export documentation before claiming parity." },
];

export function exampleEvent(category: Category, transaction: "sale" | "rent", extended = true) {
  const title = `${category === "plot" ? "Building plot" : category === "industrial" ? "Warehouse" : category === "commercial" ? "Office" : "House with garden"} in Genk`;
  const content = `## ${title}\n\nIllustrative ${transaction === "rent" ? "rental" : "sale"} listing. Contact the publisher to verify the details. This is not a real offer.`;
  const tags: string[][] = [
    ["d", "example-genk-001"], ["title", title], ["summary", "An illustrative property listing"],
    ["published_at", "1796083200"], ["t", "real-estate"], ["location", "Genk, Limburg, BE"],
    ["price", transaction === "rent" ? "1500" : "395000", "EUR", ...(transaction === "rent" ? ["month"] : [])],
    ["status", "active"], ["image", "https://vastgoed.org/images/brick-house.webp", "1672x941"],
    ["g", "u"], ["g", "u1"], ["g", "u15"],
  ];
  if (extended) {
    tags.push(["vastgoed-schema", specVersion], ["vastgoed-language", "en"]);
    const values: Record<string, string> = {
      category, subtype: subtypes[category][0]!, transaction, country: "BE", availability: "available",
      price_basis: "total", location_precision: "municipality", contact_url: "https://vastgoed.org/contact",
      ...(category === "residential" ? { living_area: "140", bedrooms: "3", bathrooms: "1", garden: "true" } : {}),
      ...(category === "commercial" ? { lettable_area: "250", office_area: "250", parking_spaces: "4" } : {}),
      ...(category === "industrial" ? { lettable_area: "1000", warehouse_area: "800", office_area: "200", clear_height: "6", loading_docks: "2", power_capacity: "250" } : {}),
      ...(category === "plot" ? { plot_area: "1000", maximum_footprint: "250", building_depth: "20" } : {}),
      ...(transaction === "rent" ? { deposit: "3000", minimum_lease_months: "12" } : {}),
    };
    for (const [key, value] of Object.entries(values)) tags.push(["vastgoed", key, value]);
    tags.push(["vastgoed-i18n", "nl-BE", "Vastgoed in Genk", "Een voorbeeldadvertentie", "## Vastgoed in Genk\n\nDit is een voorbeeld, geen echt aanbod. Controleer de gegevens bij de uitgever."]);
    tags.push(["vastgoed-i18n", "fr-BE", "Bien immobilier à Genk", "Une annonce illustrative", "## Bien immobilier à Genk\n\nCeci est un exemple, pas une offre réelle. Vérifiez les informations auprès de l'annonceur."]);
  }
  return { kind: 30402, created_at: 1796083200, content, tags };
}

export function selectDescription(event: { content: string; tags: string[][] }, language: string) {
  const defaults = [...new Set(event.tags.filter(tag => tag[0] === "vastgoed-language" && tag.length === 2).map(tag => tag[1]!.toLowerCase()))];
  if (defaults.length !== 1 || defaults[0] === language.toLowerCase()) return event.content;
  const translations = event.tags.filter(tag => {
    if (tag[0] !== "vastgoed-i18n" || tag.length !== 5 || !tag[2] || !tag[4]) return false;
    try { Intl.getCanonicalLocales(tag[1]!); } catch { return false; }
    if (tag[1]!.toLowerCase() === defaults[0]) return false;
    // Conflicting translations are not safe automatic fallbacks.
    return !event.tags.some(other => other[0] === "vastgoed-i18n" && other[1]?.toLowerCase() === tag[1]!.toLowerCase() && JSON.stringify(other.slice(2)) !== JSON.stringify(tag.slice(2)));
  });
  const exact = translations.find(tag => tag[1]?.toLowerCase() === language.toLowerCase());
  if (exact) return exact[4]!;
  const primary = language.toLowerCase().split("-")[0]!;
  const bare = translations.find(tag => tag[1]?.toLowerCase() === primary);
  if (bare) return bare[4]!;
  if (defaults[0]?.split("-")[0] === primary) return event.content;
  const base = translations.find(tag => tag[1]?.toLowerCase().split("-")[0] === primary);
  return base?.[4] ?? event.content;
}

export const fieldSchema = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  $id: "https://vastgoed.org/specification/fields.schema.json",
  title: "Vastgoed optional property-field values (draft, NOT a signed Nostr event schema)",
  type: "object",
  required: ["category", "transaction", "country"],
  additionalProperties: true,
  properties: Object.fromEntries(fields.map(field => {
    const value = {
      type: field.type === "boolean" ? "boolean" : field.type === "integer" ? "integer" : field.type === "decimal" ? "number" : "string",
      description: `${field.label}${field.unit ? ` (${field.unit})` : ""}. ${field.requirement ?? "Optional"}`,
      ...(field.options ? { enum: field.options } : {}),
      ...(field.type === "date" ? { format: "date" } : {}),
      ...(field.type === "url" ? { format: "uri", pattern: "^https://" } : {}),
      ...(field.type === "decimal" || field.type === "integer" ? { minimum: field.key === "latitude" ? -90 : field.key === "longitude" ? -180 : field.key === "floor" ? -100 : 0 } : {}),
      ...(field.key === "latitude" ? { maximum: 90 } : field.key === "longitude" ? { maximum: 180 } : {}),
      ...(field.key === "country" ? { pattern: "^[A-Z]{2}$" } : {}),
    };
    return [field.key, field.repeat ? { type: "array", items: value, uniqueItems: true } : value];
  })),
  dependentRequired: { latitude: ["longitude", "location_precision"], longitude: ["latitude", "location_precision"], energy_label: ["energy_scheme"], energy_score: ["energy_scheme"], rate_amount: ["rate_area"] },
};
