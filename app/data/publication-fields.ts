import { fields as originalFields, subtypes as originalSubtypes, type Field } from "./property-spec";
import { jurisdictionCodes } from "./publication-rules";
import type { Condition } from "./publication-types";

export const publicationVersion = "0.2.0-draft";
export const publicationCategories = ["land", "residential", "commercial", "industrial"] as const;
export type PublicationCategory = typeof publicationCategories[number];
export const publicationSubtypes: Record<PublicationCategory, readonly string[]> = {
  land: [...originalSubtypes.plot.filter(value => value !== "other"), "allotment", "equestrian-land", "garage-box", "indoor-space", "outdoor-space", "parking-building", "other"],
  residential: [...originalSubtypes.residential],
  commercial: [...originalSubtypes.commercial.filter(value => value !== "mixed-use" && value !== "other"), "restaurant", "cafe", "showroom", "other"],
  industrial: [...originalSubtypes.industrial.filter(value => value !== "other"), "cold-storage", "data-centre", "other"],
};
export type ClientField = Omit<Field, "categories" | "evidence"> & {
  categories?: readonly PublicationCategory[];
  scope?: "listing" | "building";
  sourceIds?: string[];
  appliesWhen?: Condition;
  jurisdictions?: readonly string[];
  privacy?: "public";
  minimum?: string;
  maximum?: string;
  example?: string | string[];
};
const housing: PublicationCategory[] = ["residential"];
const built: PublicationCategory[] = [...publicationCategories];
const parkingSubtypes = ["garage-box", "indoor-space", "outdoor-space", "parking-building"];
const subtypeConditions: Record<string, Condition> = Object.fromEntries([
  ...["buildable_area", "maximum_footprint", "building_depth", "maximum_height"].map(key => [key, { field: "subtype", op: "in", value: ["building-land", "industrial-land"] }]),
  ...["parking_width", "parking_length", "parking_clearance", "parking_access"].map(key => [key, { field: "subtype", op: "in", value: parkingSubtypes }]),
  ...["agricultural_tenancy"].map(key => [key, { field: "subtype", op: "in", value: ["agricultural", "equestrian-land", "allotment"] }]),
  ...["temperature_min", "temperature_max"].map(key => [key, { field: "subtype", op: "in", value: ["cold-storage"] }]),
  ...["hospitality_type", "seating_capacity", "extraction"].map(key => [key, { field: "subtype", op: "in", value: ["hospitality", "restaurant", "cafe", "hotel"] }]),
] as [string, Condition][]);

// Existing 0.1 keys keep their meaning. New constraints belong to 0.2 authoring,
// never to acceptance of an older signed event.
const additionalFields: ClientField[] = [
  { key: "jurisdiction", label: "Publication jurisdiction", type: "select", group: "Location", options: jurisdictionCodes, requirement: "Required by the 0.2 authoring profile", scope: "listing" },
  { key: "offered_scope", label: "Offered scope", type: "select", group: "Identity", options: ["unit", "building", "project", "portfolio"], scope: "listing" },
  { key: "has_building", label: "Includes an existing building", type: "boolean", group: "Identity", requirement: "Required; bare plots and off-plan offers need an explicit answer" },
  { key: "building_use", label: "Actual building functions", type: "select", group: "Building", repeat: true, options: ["residential", "office", "retail", "hospitality", "industrial", "storage", "education", "healthcare", "sport", "religious", "parking", "other"], scope: "building" },
  { key: "independent_dwelling", label: "Self-contained dwelling", type: "boolean", group: "Residential", categories: housing, scope: "building" },
  { key: "shared_facilities", label: "Shared room facilities", type: "text", repeat: true, group: "Residential", categories: housing, scope: "building", appliesWhen: { field: "independent_dwelling", op: "eq", value: "false" } },
  { key: "building_attachment", label: "Building attachment", type: "select", group: "Building", options: ["detached", "semi-detached", "terraced", "end-terrace", "other"], categories: built },
  { key: "orientation", label: "Principal outdoor orientation", type: "select", group: "Amenities", options: ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] },
  { key: "roof_type", label: "Roof type", type: "text", group: "Building", categories: built },
  { key: "roof_condition", label: "Roof condition", type: "text", group: "Building", categories: built },
  { key: "facade_width", label: "Facade width", type: "decimal", group: "Building", unit: "m", categories: built },
  { key: "building_volume", label: "Building volume", type: "decimal", group: "Building", unit: "m3", categories: built },
  { key: "habitable_area", label: "Jurisdiction-defined habitable area", type: "decimal", group: "Areas", unit: "m2", sourceIds: ["bru-housing"], categories: housing, minimum: "0" },
  { key: "energy_applicability", label: "Assessed energy certificate applicability", type: "select", group: "Energy", options: ["required", "exempt", "not-assessed"], scope: "building", requirement: "Required for built offers; an exemption always requires review" },
  { key: "energy_exemption_reason", label: "Energy exemption legal/factual basis", type: "text", group: "Energy", scope: "building" },
  { key: "energy_issued_on", label: "Energy certificate issue date", type: "date", group: "Energy", scope: "building" },
  { key: "energy_total_consumption", label: "Total theoretical primary energy consumption", type: "decimal", group: "Energy", unit: "kWh/year", scope: "building", sourceIds: ["wal-peb"] },
  { key: "energy_indicator_method", label: "Energy indicator method", type: "text", group: "Energy", scope: "building", requirement: "Identify regional certificate method; do not compare incompatible indicators as identical" },
  { key: "energy_certificate_status", label: "Energy certificate status", type: "select", group: "Energy", options: ["registered", "pending", "expired", "not-assessed"], scope: "building" },
  { key: "energy_certificate_url", label: "Redacted public energy certificate", type: "url", group: "Energy", scope: "building" },
  { key: "co2_emissions", label: "Certificate CO2 indicator", type: "decimal", group: "Energy", unit: "kgCO2/m2/year", scope: "building" },
  { key: "insulation", label: "Insulated building parts", type: "text", group: "Energy", repeat: true, categories: built },
  { key: "ventilation", label: "Ventilation system", type: "text", group: "Energy", categories: built },
  { key: "cooling", label: "Cooling system", type: "text", group: "Energy", categories: built },
  { key: "full_address_public", label: "Complete unit address is in the public advertisement", type: "boolean", group: "Location", requirement: "A declaration is checked against address facts; never a substitute for actually rendering the address" },
  { key: "lease_months", label: "Actual offered lease duration", type: "integer", group: "Rental", transaction: "rent", unit: "months", requirement: "Not minimum_lease_months; needed to determine over-nine-year duties" },
  { key: "lease_type", label: "Lease regime/type", type: "text", group: "Rental", transaction: "rent" },
  ...["indexation_terms", "termination_terms", "renewal_terms", "maintenance_terms", "fitout_terms"].map(key => ({ key, label: key.replaceAll("_", " "), type: "text" as const, group: "Rental", transaction: "rent" as const, requirement: "Optional offered rental terms; verify enforceability under the applicable lease regime" })),
  { key: "base_rent_excludes_charges", label: "Standard price is base rent excluding charges", type: "boolean", group: "Rental", transaction: "rent" },
  { key: "reference_rent", label: "Applicable reference rent", type: "decimal", group: "Rental", unit: "listing currency/month", transaction: "rent", sourceIds: ["bru-housing"] },
  { key: "previous_rent", label: "Last tenant's rent where disclosure applies", type: "decimal", group: "Rental", unit: "listing currency/month", transaction: "rent", sourceIds: ["bru-housing"] },
  { key: "previous_rent_paid_on", label: "Date of last disclosed rent payment", type: "date", group: "Rental", transaction: "rent", sourceIds: ["bru-housing"] },
  { key: "individual_meters", label: "Individual utility meters", type: "text", group: "Rental", transaction: "rent", sourceIds: ["bru-housing"] },
  { key: "charges_details", label: "Nature and itemisation of charges", type: "text", group: "Rental", transaction: "rent", sourceIds: ["bru-housing", "wal-rental"] },
  { key: "charges_basis", label: "Overall charges basis", type: "select", group: "Rental", transaction: "rent", options: ["actual", "provision", "fixed", "mixed", "none"] },
  { key: "charges_allocation", label: "Charges allocation / co-ownership shares", type: "text", group: "Rental", transaction: "rent", sourceIds: ["bru-housing"] },
  { key: "common_charges", label: "Common charges", type: "decimal", group: "Rental", transaction: "rent", unit: "listing currency per charges_frequency" },
  { key: "private_charges", label: "Private charges", type: "decimal", group: "Rental", transaction: "rent", unit: "listing currency per charges_frequency" },
  ...["common_charges_basis", "private_charges_basis"].map(key => ({ key, label: key.replaceAll("_", " "), type: "select" as const, group: "Rental", transaction: "rent" as const, options: ["fixed", "provision", "actual", "none"] })),
  { key: "management_mode", label: "Building management mode", type: "text", group: "Rental", sourceIds: ["bru-housing"] },
  { key: "wws_system", label: "Dutch rental valuation system", type: "select", group: "Rental", transaction: "rent", jurisdictions: ["NL"], options: ["WWS", "WWSO", "not-assessed"], sourceIds: ["nl-wws", "nl-wwso"] },
  { key: "wws_points", label: "Validated rental valuation points", type: "decimal", group: "Rental", transaction: "rent", jurisdictions: ["NL"], sourceIds: ["nl-wws", "nl-wwso"] },
  { key: "wws_calculated_on", label: "Valuation effective date", type: "date", group: "Rental", transaction: "rent", jurisdictions: ["NL"] },
  { key: "wws_calculation_url", label: "Public redacted points calculation (optional public copy)", type: "url", group: "Rental", transaction: "rent", jurisdictions: ["NL"], requirement: "Contract-stage delivery does not require making the private document public" },
  { key: "maximum_base_rent", label: "Validated maximum base rent", type: "decimal", group: "Rental", transaction: "rent", jurisdictions: ["NL"], unit: "listing currency/month", requirement: "Use effective tables and lawful supplements; no fixed thresholds in the profile" },
  { key: "selection_policy_url", label: "Public tenant-selection policy", type: "url", group: "Contact", transaction: "rent", jurisdictions: ["NL"], sourceIds: ["nl-landlord"] },
  { key: "local_rental_permit", label: "Local letting permit applicability/status", type: "text", group: "Regional disclosures", transaction: "rent" },
  { key: "designated_flood_area", label: "Designated flood area", type: "boolean", group: "Regional disclosures", jurisdictions: ["BE-VLG"], sourceIds: ["vlg-flood"] },
  { key: "designated_riparian_zone", label: "Designated riparian zone", type: "boolean", group: "Regional disclosures", jurisdictions: ["BE-VLG"], sourceIds: ["vlg-flood"] },
  { key: "planning_enforcement", label: "Planning enforcement / proceedings", type: "text", group: "Regional disclosures", sourceIds: ["vlg-planning"] },
  { key: "water_sensitive_area", label: "Water-sensitive open-space designation", type: "text", group: "Regional disclosures", jurisdictions: ["BE-VLG"], sourceIds: ["vlg-planning"] },
  { key: "planning_extract_status", label: "Planning information workflow status", type: "select", group: "Regional disclosures", options: ["available", "requested", "not-assessed"] },
  { key: "planning_requested_on", label: "Planning information request date", type: "date", group: "Regional disclosures" },
  { key: "planning_information_url", label: "Complete public planning information", type: "url", group: "Regional disclosures" },
  { key: "planning_paper_copy_available", label: "Free paper planning information available", type: "boolean", group: "Regional disclosures", sourceIds: ["bru-planning"] },
  { key: "lawful_use", label: "Precise lawful planning designation/use", type: "text", group: "Regional disclosures", sourceIds: ["bru-planning"] },
  { key: "permit_advertised", label: "Advertisement concerns a permis d'urbanisation", type: "boolean", group: "Regional disclosures", jurisdictions: ["BE-WAL"], sourceIds: ["wal-codt"] },
  { key: "permit_municipality", label: "Advertised permit municipality", type: "text", group: "Regional disclosures", sourceIds: ["wal-codt"] },
  { key: "permit_date", label: "Advertised permit issue date", type: "date", group: "Regional disclosures", sourceIds: ["wal-codt"] },
  { key: "permit_reference", label: "Advertised permit number", type: "text", group: "Regional disclosures", sourceIds: ["wal-codt"] },
  { key: "soil_certificate_status", label: "Soil certificate availability and findings", type: "text", group: "Regional disclosures" },
  { key: "soil_certificate_date", label: "Soil certificate date", type: "date", group: "Regional disclosures" },
  { key: "asbestos_certificate_date", label: "Asbestos certificate date", type: "date", group: "Regional disclosures", sourceIds: ["vlg-asbestos"] },
  { key: "asbestos_certificate_reference", label: "Public asbestos certificate reference", type: "text", group: "Regional disclosures", sourceIds: ["vlg-asbestos"] },
  { key: "common_parts_asbestos_status", label: "Common-parts asbestos certificate status", type: "text", group: "Association", sourceIds: ["vlg-asbestos"] },
  { key: "electrical_inspection_date", label: "Electrical inspection date", type: "date", group: "Regional disclosures" },
  { key: "environmental_permit", label: "Environmental activity permit/status", type: "text", group: "Regional disclosures" },
  { key: "public_use_restrictions", label: "Restrictions on occupation, letting or development", type: "text", repeat: true, group: "Regional disclosures" },
  { key: "tenure_type", label: "Structured tenure", type: "select", group: "Ownership", options: ["freehold", "leasehold", "superficies", "usufruct", "bare-ownership", "other", "not-assessed"] },
  { key: "leasehold_payment", label: "Leasehold ground rent", type: "decimal", group: "Ownership", unit: "listing currency per leasehold_frequency" },
  { key: "leasehold_frequency", label: "Ground-rent payment period", type: "select", group: "Ownership", options: ["month", "year"] },
  { key: "leasehold_bought_off_until", label: "Ground rent bought off until", type: "date", group: "Ownership" },
  { key: "leasehold_ends_on", label: "Leasehold right end date", type: "date", group: "Ownership" },
  { key: "leasehold_terms", label: "Leasehold review/transfer conditions", type: "text", group: "Ownership" },
  { key: "association_active", label: "Active VvE / VME / co-ownership association", type: "boolean", group: "Association" },
  { key: "association_reserve", label: "Association reserve balance", type: "decimal", group: "Association", unit: "listing currency" },
  { key: "association_plan_date", label: "Long-term maintenance plan date", type: "date", group: "Association" },
  { key: "association_extra_contribution", label: "Approved extraordinary contribution", type: "decimal", group: "Association", unit: "listing currency" },
  { key: "association_restrictions", label: "Co-ownership use/letting restrictions", type: "text", repeat: true, group: "Association" },
  ...["loading_door_width", "loading_door_height", "shop_ceiling_height"].map(key => ({ key, label: key.replaceAll("_", " "), type: "decimal" as const, group: "Business", unit: "m", categories: ["commercial", "industrial"] as const })),
  { key: "fire_safety", label: "Fire-safety provisions / inspection", type: "text", group: "Business", categories: built },
  { key: "sprinklers", label: "Sprinkler installation", type: "boolean", group: "Business", categories: ["commercial", "industrial"] },
  { key: "business_transfer_included", label: "Operating business included", type: "boolean", group: "Business", categories: ["commercial"] },
  { key: "agricultural_tenancy", label: "Agricultural tenancy / pacht rights", type: "text", group: "Plot", categories: ["land"] },
  { key: "soil_type", label: "Plot soil type / ground conditions", type: "text", group: "Plot", categories: ["land"] },
  { key: "plot_boundary_source", label: "Boundary and area source", type: "text", group: "Plot", categories: ["land"] },
  { key: "parking_width", label: "Parking-space width", type: "decimal", group: "Parking", unit: "m", categories: ["land"] },
  { key: "parking_length", label: "Parking-space length", type: "decimal", group: "Parking", unit: "m", categories: ["land"] },
  { key: "parking_clearance", label: "Vehicle height clearance", type: "decimal", group: "Parking", unit: "m", categories: ["land"] },
  { key: "parking_access", label: "Vehicle access / opening conditions", type: "text", group: "Parking", categories: ["land"] },
  { key: "ev_charging", label: "EV charging available", type: "boolean", group: "Parking" },
  ...["temperature_min", "temperature_max"].map(key => ({ key, label: key === "temperature_min" ? "Minimum operating temperature" : "Maximum operating temperature", type: "decimal" as const, group: "Industrial", unit: "degC", minimum: "-273.15", categories: ["industrial"] as const, scope: "building" as const })),
  { key: "sanitary_facilities", label: "Private/shared sanitary facilities", type: "text", group: "Building", categories: built },
  { key: "kitchen_facilities", label: "Private/shared kitchen facilities", type: "text", group: "Building", categories: built },
  { key: "fitout", label: "Included fit-out and exclusions", type: "text", group: "Building", categories: built },
  { key: "hospitality_type", label: "Hospitality function", type: "select", group: "Business", options: ["restaurant", "cafe", "hotel", "other"], categories: ["commercial"] },
  { key: "seating_capacity", label: "Illustrative seat count (not licensed capacity)", type: "integer", group: "Business", categories: ["commercial"] },
  { key: "extraction", label: "Kitchen extraction installation", type: "text", group: "Business", categories: ["commercial"] },
  { key: "completion_expected_on", label: "Expected completion (not a guarantee)", type: "date", group: "Development" },
  { key: "project_units_total", label: "Total project units", type: "integer", group: "Development" },
  { key: "project_units_available", label: "Available project units", type: "integer", group: "Development" },
  { key: "project_reference", label: "Public project reference", type: "text", group: "Development" },
  { key: "publisher_role", label: "Publisher role", type: "select", group: "Contact", options: ["owner", "agent", "notary", "developer", "other"] },
  { key: "publisher_organisation", label: "Publisher's public organisation name", type: "text", group: "Contact" },
  { key: "professional_registration", label: "Public professional registration", type: "text", group: "Contact" },
  { key: "mandate_statement", label: "Public authority-to-market statement", type: "text", group: "Contact", requirement: "Do not publish private mandates or infer authority from a Nostr signature" },
];

export const clientFields: ClientField[] = [...originalFields.map(({ evidence, categories, ...field }): ClientField => ({
  ...field,
  sourceIds: evidence === "proposal" ? [] : [evidence],
  ...(categories ? { categories: categories.map(category => category === "plot" ? "land" : category) } : {}),
  ...(field.key === "category" ? { options: publicationCategories } : {}),
  ...(["solar_panels", "heat_pump", "double_glazing"].includes(field.key) ? { categories: built } : {}),
  ...(field.key === "flood_g_score" ? { scope: "building" } : {}),
  ...(field.key === "construction_year" ? { categories: built } : {}),
  ...(["furnishing", "pets_policy"].includes(field.key) ? { categories: housing } : {}),
  ...(field.key === "deposit" ? { transaction: "rent", requirement: "Rental security deposit in listing currency; not a purchase security payment" } : {}),
})), ...additionalFields].map(field => ({
  ...field,
  ...(["reference_rent", "previous_rent", "previous_rent_paid_on", "individual_meters", "management_mode", "wws_system", "wws_points", "wws_calculated_on", "wws_calculation_url", "maximum_base_rent"].includes(field.key) ? { categories: housing } : {}),
  ...(subtypeConditions[field.key] ? { appliesWhen: subtypeConditions[field.key] } : {}),
  privacy: "public",
  scope: field.scope ?? (["Energy", "Building", "Residential", "Industrial", "Business", "Amenities", "Areas"].includes(field.group) ? "building" : "listing"),
  minimum: field.minimum ?? (["decimal", "integer"].includes(field.type) ? field.key === "latitude" ? "-90" : field.key === "longitude" ? "-180" : field.key === "floor" ? "-100" : "0" : undefined),
  maximum: field.maximum ?? (field.key === "latitude" ? "90" : field.key === "longitude" ? "180" : undefined),
  example: field.example ?? (field.repeat ? [field.options?.[0] ?? (field.type === "url" ? "https://example.com/public/details" : "example")] : field.options?.[0] ?? (field.type === "boolean" ? "false" : field.type === "date" ? "2026-12-01" : field.type === "url" ? "https://example.com/public/details" : ["decimal", "integer"].includes(field.type) ? "1" : field.key === "country" ? "BE" : "example")),
}));

export function applicableFields(context: { category: string; transaction: string; jurisdiction: string; subtype?: string; independent_dwelling?: string }) {
  return clientFields.filter(field => (!field.categories || field.categories.includes(context.category as PublicationCategory))
    && (!field.transaction || field.transaction === context.transaction)
    && (!field.jurisdictions || field.jurisdictions.includes(context.jurisdiction))
    && (!context.subtype || !field.appliesWhen || !("field" in field.appliesWhen) || field.appliesWhen.field !== "subtype" || field.appliesWhen.op !== "in" || (field.appliesWhen.value as string[]).includes(context.subtype))
    && (context.independent_dwelling === undefined || !field.appliesWhen || !("field" in field.appliesWhen) || field.appliesWhen.field !== "independent_dwelling" || field.appliesWhen.op !== "eq" || context.independent_dwelling === field.appliesWhen.value));
}
