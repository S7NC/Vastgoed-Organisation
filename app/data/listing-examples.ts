import { toEventTemplate } from "./publication-codec";
import { publicationVersion } from "./publication-fields";
import { validatePublication } from "./publication-validation";
import type { PublicationDraft } from "./publication-types";

export const listingExamples: { id: string; label: string; note: string; draft: PublicationDraft }[] = [
  {
    id: "land-sale", label: "Building land for sale", note: "Bare land; development potential is illustrative, not a planning permission.",
    draft: {
      version: publicationVersion, kind: 30402, identifier: "illustration-land-sale-001", language: "en",
      title: "800 m2 building plot near Genk", summary: "Illustrative rectangular plot with street frontage",
      description: "## Room for a future home\n\nFictional 800 m2 plot offered for EUR 240,000. The sketch assumes a 20 m frontage and 40 m depth, with utility connections at the street. No building is included. Boundaries, soil conditions, access rights and development permissions require independent verification. This is not a real offer.",
      location: "Genk, BE", status: "active", price: { amount: "240000", currency: "EUR" },
      facts: { category: "land", subtype: "building-land", transaction: "sale", country: "BE", jurisdiction: "BE-VLG", offered_scope: "unit", has_building: "false", price_basis: "total", municipality: "Genk", location_precision: "municipality", plot_area: "800", frontage: "20", plot_depth: "40", measurement_standard: "Fictional sketch, not a survey", plot_boundary_source: "Illustrative rectangle; cadastral survey outstanding", utilities: ["Electricity at street (illustration)", "Water at street (illustration)"], road_access: "Street access assumed; rights unverified", soil_status: "Not assessed", planning_extract_status: "not-assessed", tenure_type: "not-assessed" },
    },
  },
  {
    id: "land-rent", label: "Indoor parking space to rent", note: "Parking belongs to land, even inside an existing building.",
    draft: {
      version: publicationVersion, kind: 30402, identifier: "illustration-land-rent-002", language: "en",
      title: "Covered parking with gated access", summary: "One indoor space, EUR 120 per month",
      description: "## A sheltered place to park\n\nFictional indoor parking bay in Utrecht with remote-operated entry. The example bay is 2.5 by 5 m with 2.1 m vehicle clearance. No EV charger is included. Access hours, insurance, association rules and any additional costs must be checked. This is not a real offer.",
      location: "Utrecht, NL", status: "active", price: { amount: "120", currency: "EUR", frequency: "month" },
      facts: { category: "land", subtype: "indoor-space", transaction: "rent", country: "NL", jurisdiction: "NL", offered_scope: "unit", has_building: "true", building_use: ["parking"], energy_applicability: "not-assessed", price_basis: "total", municipality: "Utrecht", location_precision: "municipality", parking_spaces: "1", parking_width: "2.5", parking_length: "5", parking_clearance: "2.1", parking_access: "Remote-operated gate; opening conditions to verify", ev_charging: "false", lease_months: "12", deposit: "120",
        vat: "unknown", base_rent_excludes_charges: "true", charges_basis: "none", charges_details: "Illustrative base rent has no separate service charge; VAT treatment unassessed",
        indexation_terms: "Illustration: annual review proposed; formula and legal basis to agree", termination_terms: "Illustration: one month notice proposed after initial term; enforceability unverified", renewal_terms: "Illustration: monthly continuation proposed after twelve months", maintenance_terms: "Illustration: operator maintains gate; user keeps bay clear", fitout_terms: "Illustration: no alterations or charging equipment without written consent",
      },
    },
  },
  {
    id: "residential-sale", label: "House for sale", note: "A family home with unassessed certificates, not a legally cleared advertisement.",
    draft: {
      version: publicationVersion, kind: 30402, identifier: "illustration-residential-sale-003", language: "en",
      title: "Three-bedroom house with a south-facing garden", summary: "Illustrative home with separate study and terrace",
      description: "## Space indoors and out\n\nFictional semi-detached house in Namur offered for EUR 425,000. The layout includes three bedrooms, a study and a garden terrace. Area figures are illustrative and not certified measurements. Energy, planning, inspection and ownership documents remain unverified. This is not a real offer.",
      location: "Namur, BE", status: "active", price: { amount: "425000", currency: "EUR" },
      facts: { category: "residential", subtype: "house", transaction: "sale", country: "BE", jurisdiction: "BE-WAL", offered_scope: "building", has_building: "true", building_use: ["residential"], energy_applicability: "not-assessed", price_basis: "total", municipality: "Namur", location_precision: "municipality", living_area: "155", plot_area: "460", bedrooms: "3", bathrooms: "1", toilets: "2", rooms: "6", construction_year: "1998", building_attachment: "semi-detached", independent_dwelling: "true", garden: "true", terrace: "true", terrace_area: "24", orientation: "S", heating: ["Gas central heating (illustration)"], kitchen_facilities: "Private fitted kitchen", sanitary_facilities: "Private bathroom and two toilets", measurement_standard: "Illustrative floor areas; measurement pending", permit_advertised: "false" },
    },
  },
  {
    id: "residential-rent", label: "Student room to rent", note: "Non-self-contained housing with shared facilities; WWSO assessment outstanding.",
    draft: {
      version: publicationVersion, kind: 30402, identifier: "illustration-residential-rent-004", language: "en",
      title: "Furnished student room with shared kitchen", summary: "18 m2 private room in an illustrative shared home",
      description: "## A room for study and rest\n\nFictional furnished student room in Utrecht. The private room has a desk, bed and wardrobe; kitchen and sanitary facilities are shared with three other residents. EUR 550 is monthly base rent, with an illustrative EUR 90 utility provision separately stated. Rental points, lawful rent, permits and contract terms require review. This is not a real offer.",
      location: "Utrecht, NL", status: "active", price: { amount: "550", currency: "EUR", frequency: "month" },
      facts: { category: "residential", subtype: "student-room", transaction: "rent", country: "NL", jurisdiction: "NL", offered_scope: "unit", has_building: "true", building_use: ["residential"], energy_applicability: "not-assessed", price_basis: "total", municipality: "Utrecht", location_precision: "municipality", independent_dwelling: "false", living_area: "18", rooms: "1", bedrooms: "1", floor: "1", furnishing: "furnished", shared_facilities: ["Kitchen shared by four residents", "Shower and toilet shared by four residents"], kitchen_facilities: "Shared fitted kitchen", sanitary_facilities: "Shared shower and toilet", lease_months: "12", lease_type: "Student letting; legal regime unverified", deposit: "1100", base_rent_excludes_charges: "true", service_charges: "90", charges_frequency: "month", charges_basis: "provision", charges_details: "EUR 90 monthly utility provision; reconciliation terms to verify", wws_system: "WWSO", measurement_standard: "Illustrative private room area, excluding shared rooms",
        vat: "unknown", pets_policy: "by-agreement", indexation_terms: "Illustration: any increase subject to applicable housing limits and required notice", termination_terms: "Illustration: tenant notice and any student-status clause require housing-law review", renewal_terms: "Illustration: twelve-month planning horizon does not establish a lawful fixed-term exception", maintenance_terms: "Illustration: shared cleaning rota; landlord repair duties remain subject to law", fitout_terms: "Illustration: furnished inventory checked at handover; no structural alterations",
      },
    },
  },
  {
    id: "commercial-sale", label: "Practice premises for sale", note: "Practice fit-out is described separately from unverified lawful healthcare use.",
    draft: {
      version: publicationVersion, kind: 30402, identifier: "illustration-commercial-sale-005", language: "en",
      title: "Ground-floor practice with three consultation rooms", summary: "Illustrative 140 m2 premises with reception",
      description: "## A welcoming practice layout\n\nFictional Brussels premises with three consultation rooms, reception, staff kitchenette and sanitary facilities. The example includes fixed cabinetry but no medical equipment or operating business. Accessibility, healthcare authorisations, lawful use and co-ownership conditions remain to be verified. This is not a real offer.",
      location: "Brussels, BE", status: "active", price: { amount: "365000", currency: "EUR" },
      facts: { category: "commercial", subtype: "practice", transaction: "sale", country: "BE", jurisdiction: "BE-BRU", offered_scope: "unit", has_building: "true", building_use: ["healthcare", "office"], energy_applicability: "not-assessed", price_basis: "total", municipality: "Brussels", location_precision: "municipality", lettable_area: "140", office_area: "18", floor: "0", fitout: "Reception and fixed cabinetry included; medical equipment excluded", kitchen_facilities: "Staff kitchenette", sanitary_facilities: "Two toilets, one with an illustrative step-free layout", ventilation: "Mechanical ventilation; performance unverified", business_transfer_included: "false", occupancy: "vacant", measurement_standard: "Illustrative lettable area, not a certified survey" },
    },
  },
  {
    id: "commercial-rent", label: "Restaurant premises to rent", note: "Hospitality is the subtype; restaurant is the function. Seats are not a licensed capacity.",
    draft: {
      version: publicationVersion, kind: 30402, identifier: "illustration-commercial-rent-006", language: "en",
      title: "Restaurant space with fitted kitchen", summary: "Illustrative dining room, kitchen and rear storage",
      description: "## A setting for neighbourhood dining\n\nFictional hospitality premises in Genk configured as a restaurant with 48 illustrative seats. The EUR 2,400 monthly rent covers the premises, not a business transfer. Kitchen inventory, extraction, fire safety, food-service permissions and permitted opening hours need verification. This is not a real offer.",
      location: "Genk, BE", status: "active", price: { amount: "2400", currency: "EUR", frequency: "month" },
      facts: { category: "commercial", subtype: "hospitality", hospitality_type: "restaurant", transaction: "rent", country: "BE", jurisdiction: "BE-VLG", offered_scope: "unit", has_building: "true", building_use: ["hospitality", "storage"], energy_applicability: "not-assessed", price_basis: "total", municipality: "Genk", location_precision: "municipality", lettable_area: "210", storage_area: "25", seating_capacity: "48", kitchen_facilities: "Commercial kitchen; inventory subject to agreement", sanitary_facilities: "Two customer toilets and staff toilet", extraction: "Roof duct and extraction hood; inspection pending", fitout: "Dining furniture and fixed kitchen; final inventory to verify", business_transfer_included: "false", lease_months: "108", lease_type: "Commercial hospitality lease; terms require review", charges_basis: "provision", service_charges: "150", charges_frequency: "month", charges_details: "EUR 150 monthly common-cost provision; utilities separately contracted",
        vat: "unknown", base_rent_excludes_charges: "true", indexation_terms: "Illustration: annual indexation proposed; reference index and lawful clause to verify", termination_terms: "Illustration: break dates and notice formalities require commercial-lease review", renewal_terms: "Illustration: statutory renewal procedure and deadlines require professional review", maintenance_terms: "Illustration: operator services extraction and kitchen equipment; structural allocation to agree", fitout_terms: "Illustration: kitchen changes need written consent; removal and reinstatement to agree",
      },
    },
  },
  {
    id: "industrial-sale", label: "Workshop for sale", note: "Industrial primary category retains the secondary office and storage functions.",
    draft: {
      version: publicationVersion, kind: 30402, identifier: "illustration-industrial-sale-007", language: "en",
      title: "Workshop with office and enclosed yard", summary: "Illustrative 600 m2 unit for workshop activities",
      description: "## Practical space for making and repair\n\nFictional industrial workshop in Utrecht with a small office, storage and an enclosed yard. The example includes an overhead door and three-phase power. Floor loading, electrical capacity, environmental permissions and any office certificate scope need independent checks. This is not a real offer.",
      location: "Utrecht, NL", status: "active", price: { amount: "695000", currency: "EUR" },
      facts: { category: "industrial", subtype: "workshop", transaction: "sale", country: "NL", jurisdiction: "NL", offered_scope: "building", has_building: "true", building_use: ["industrial", "office", "storage"], energy_applicability: "not-assessed", price_basis: "total", municipality: "Utrecht", location_precision: "municipality", gross_area: "600", production_area: "480", office_area: "60", storage_area: "60", yard_area: "180", clear_height: "5.5", floor_load: "1500", power_capacity: "100", overhead_doors: "1", loading_door_width: "4", loading_door_height: "4.5", truck_access: "true", kitchen_facilities: "Staff kitchenette", sanitary_facilities: "Staff toilets and shower", fitout: "Fixed workbenches included; machinery excluded", environmental_permit: "Not assessed; activities require authority review", measurement_standard: "Illustrative gross floor area" },
    },
  },
  {
    id: "industrial-rent", label: "Cold storage to rent", note: "Negative Celsius temperatures are supported; no food-safety certification is claimed.",
    draft: {
      version: publicationVersion, kind: 30402, identifier: "illustration-industrial-rent-008", language: "en",
      title: "Cold-storage warehouse with loading docks", summary: "Illustrative frozen storage operating from -24 to -18 degC",
      description: "## Temperature-controlled logistics space\n\nFictional cold-storage unit in Namur with two loading docks and a separate staff area. The stated -24 to -18 degC range describes an illustrative operating envelope, not a performance guarantee. Refrigeration maintenance, energy costs, temperature mapping and food-safety approvals remain unverified. This is not a real offer.",
      location: "Namur, BE", status: "active", price: { amount: "7200", currency: "EUR", frequency: "month" },
      facts: { category: "industrial", subtype: "cold-storage", transaction: "rent", country: "BE", jurisdiction: "BE-WAL", offered_scope: "unit", has_building: "true", building_use: ["industrial", "storage"], energy_applicability: "not-assessed", price_basis: "total", municipality: "Namur", location_precision: "municipality", lettable_area: "1200", warehouse_area: "1100", office_area: "100", temperature_min: "-24", temperature_max: "-18", clear_height: "8", loading_docks: "2", floor_load: "2500", power_capacity: "400", truck_access: "true", cooling: "Industrial refrigeration; refrigerant and capacity to verify", insulation: ["Insulated cold-room panels"], sanitary_facilities: "Staff toilets and changing area", kitchen_facilities: "Staff kitchenette", fitout: "Refrigeration installation included; racking excluded", lease_months: "36", lease_type: "Industrial lease; terms require review", charges_basis: "actual", charges_details: "Electricity and refrigeration maintenance separately metered/billed; amounts unassessed", permit_advertised: "false",
        vat: "unknown", base_rent_excludes_charges: "true", rate_amount: "6", rate_area: "1200", indexation_terms: "Illustration: annual base-rent review proposed; formula to agree", termination_terms: "Illustration: six months notice proposed at term end; legal review pending", renewal_terms: "Illustration: extension by written agreement, no automatic renewal assumed", maintenance_terms: "Illustration: tenant arranges refrigeration servicing and temperature monitoring; capital repair allocation to agree", fitout_terms: "Illustration: racking and insulated-panel penetrations require approval; reinstatement to agree",
      },
    },
  },
];

export function listingExampleBundle() {
  return {
    version: publicationVersion,
    notice: "Eight fictional authoring drafts and unsigned event templates. Facts and prices are illustrative, documents are unverified, and assessments do not certify legal compliance. Never publish as real offers.",
    examples: listingExamples.map(example => ({ ...example, event: toEventTemplate(example.draft), assessment: validatePublication(example.draft, { asOf: "2026-12-01" }) })),
  };
}
