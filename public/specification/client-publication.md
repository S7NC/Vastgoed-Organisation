# Vastgoed Client Publication Specification

Version: **0.2.0-draft**

Regulatory catalogue reference date: **2026-12-01**

Jurisdictions: **BE-VLG, BE-BRU, BE-WAL, NL**

Status: independent, optional NIP-99 extension and client-authoring draft. This is not an accepted NIP, an official Nostr standard, an exhaustive statement of national or regional obligations, or legal certification. The reference date records the source catalogue's `verifiedOn` values, not a guarantee of continuing legal accuracy or a fresh external audit by this document. Implementations MUST check current applicable sources before real publication.

## 1. Normative Scope

MUST, MUST NOT, SHOULD, SHOULD NOT and MAY specify requirements for clients claiming this version, not additional obligations for every Nostr client. SHOULD permits a deliberate, documented exception. Legal descriptions below explain the selected catalogue and its limits; the cited law and applicable official guidance remain authoritative.

This specification unifies sale and rental authoring under four primary categories: `land`, `residential`, `commercial` and `industrial`, in the four jurisdictions. Land includes parking and garages as subtypes. Physically mixed-use offers choose one primary category and retain actual secondary functions in `building_use` and scoped components; there is no `mixed-use` authoring category. It covers public listing data, input collection, validation, presentation and safe editing. It does not implement a conveyancing system, certificate authentication, complete lease drafting, cadastral verification, cryptographic signing, or a full legal expert system.

Clients MUST distinguish:

- Protocol validity: NIP-01 structure, event ID and signature, verified externally against original data.
- Profile conformance: the authoring shape, exact encodings, field semantics and cross-field constraints of this version.
- Selected publication checks: dated, jurisdictional and stage-specific errors and review items.
- Legal compliance: always `not-certified` by this profile and reference implementation.

An ordinary NIP-99 listing without extension tags MUST remain readable. Missing profile fields MUST NOT turn a valid generic event into an invalid Nostr event. A fully populated form, schema success or lack of known blockers MUST NOT be presented as a guarantee that publication is lawful.

## 2. Downloads And Versioning

The following live downloads are generated from the repository sources, not manually maintained copies of this prose:

| Resource | Contract and use |
| --- | --- |
| [publication.json](/specification/publication.json) | Complete 0.2 registry: standard inputs, every field, groups, types, units, options, repeatability, scope, applicability, controls, profile-required flags, rule IDs, condition AST, rules, official and observational sources, coverage gaps and implementation paths. |
| [publication.schema.json](/specification/publication.schema.json) | JSON Schema 2020-12 for the complete exact-string authoring draft, not a signed Nostr event. |
| [publication-examples.json](/specification/publication-examples.json) | 32 fictional drafts, unsigned templates and assessments: four jurisdictions times four categories times sale/rent. They are illustrative drafts, not 32 legally passing or publishable offers. Deliberate unresolved assessments, placeholder certificate references and review diagnostics remain. |
| [listing-examples.json](/specification/listing-examples.json) | Eight curated fictional drafts, unsigned templates and assessments, one sale and one rental per primary category. The [/examples](/examples) UI presents this separate collection and an open subtype browser; see Section 5.2. |
| [client-publication.md](/specification/client-publication.md) | This normative client contract. |

The complete machine field list is the `fields` array in `publication.json`. Clients MUST use that versioned list rather than treat the grouped controls in Section 7 as an exhaustive hand-copied registry. Generate field-reference views and downloadable client documentation directly from it. Persist the version used for an assessment and detect registry changes; a stable URL alone does not pin content forever.

Prior **0.1.0-draft** resources remain separate and unchanged:

| Prior resource | Meaning |
| --- | --- |
| [property-profile.md](/specification/property-profile.md) | Original 0.1 profile document. |
| [registry.json](/specification/registry.json) | Original 0.1 registry. |
| [fields.schema.json](/specification/fields.schema.json) | Original normalized field-value schema, including decoded JSON numbers/booleans. It is not the 0.2 authoring schema. |
| [examples.json](/specification/examples.json) | Original illustrative examples. |

Existing 0.1 keys retain their meanings. New categories, components and stricter 0.2 authoring requirements do not retrospectively invalidate older signed events. Clients MUST NOT silently upgrade a schema declaration, rewrite an old event, or apply the 0.2 authoring validator as an acceptance test for all historical events. Migration requires a separate reviewed draft and a new signature. Unknown versions remain available through generic display with unsupported-validation diagnostics.

The four-category taxonomy is a revision of unreleased 0.2 authoring, not a historical enum migration. Clients MUST NOT silently map historical `plot`, `parking` or `mixed-use` category values to current enums. Preserve their original values and version for reading; any new-authoring conversion requires explicit review of primary category, subtype, actual functions and component scope. `app/data/property-spec.ts` and all 0.1 resources remain unchanged.

## 3. Standard Listing And Wire Contract

Published active offers use `kind: 30402`. Standard `title`, optional `summary` and Markdown `content` MUST provide a useful default-language listing, including what is offered and by whom. `content` MUST NOT be a JSON object, binary payload or translation map. Extension-aware and ordinary NIP-99 readers share the same default listing.

Standard metadata retains its standard meaning: `d`, `title`, `summary`, `published_at`, `t`, `location`, `price`, `status`, `image` and `g` MUST NOT be renamed into the extension namespace. `d` is a stable publisher-owned identifier, not a title or price hash. Original publication time is a string of Unix seconds in `published_at`; edit time is the new event's `created_at`. Images use URL and optional positive `widthxheight` dimensions; tag order is gallery order and the first image is the profile cover.

NIP-01 addressable identity is `(kind, pubkey, d)`. Ordinary edits preserve that identity and use NIP-01 replacement ordering, not arrival order. NIP-99's draft/inactive kind `30403` is a different address, even with the same author and `d`; publishing it neither replaces nor erases an existing active `30402`. It is not private draft storage. Lifecycle and deletion workflows require explicit handling and cannot guarantee erasure of relay copies. Standard successful dispositions and detailed `availability` MUST NOT confuse a reservation with a completed sale or letting.

All tag elements are strings. New publishers MUST emit these exact extension shapes:

```json
[
  ["vastgoed-schema", "0.2.0-draft"],
  ["vastgoed-language", "en"],
  ["vastgoed", "category", "residential"],
  ["vastgoed", "transaction", "sale"],
  ["vastgoed", "country", "BE"],
  ["vastgoed", "jurisdiction", "BE-VLG"],
  ["vastgoed", "has_building", "true"],
  ["vastgoed-component", "dwelling", "category", "residential"],
  ["vastgoed-component", "dwelling", "has_building", "true"],
  ["vastgoed-component", "dwelling", "building_use", "residential"],
  ["vastgoed-component", "dwelling", "heating", "heat-pump"],
  ["vastgoed-component", "dwelling", "heating", "underfloor"],
  ["vastgoed-i18n", "nl-BE", "Voorbeeld", "", "## Voorbeeld\n\nGeen echt aanbod."]
]
```

This is a wire-shape fragment, not a complete publishable offer.

| Tag | Exact shape and semantics |
| --- | --- |
| Version | `["vastgoed-schema", version]`, exactly two elements. |
| Root fact | `["vastgoed", key, value]`, exactly three elements. |
| Component fact | `["vastgoed-component", id, key, value]`, exactly four elements. No JSON fact object or binary encoding in the value slot. |
| Default language | `["vastgoed-language", language]`, exactly two elements; valid BCP 47. |
| Translation | `["vastgoed-i18n", language, title, summary, markdown]`, exactly five elements; complete alternate title/body, with an empty summary slot if absent. |

Keys and enum values are case-sensitive. Language matching is case-insensitive after BCP 47 canonicalization. Version and language declarations are not fact keys. Repeatable values use multiple tags, not comma-separated lists or JSON arrays in a tag. A scalar has one authoritative value. New authors MUST NOT emit conflicting or redundant scalar declarations.

Readers MUST retain the original event separately. Identical root scalar duplicates MAY collapse for display; differing scalars, singleton metadata or versions MUST be diagnosed and remain unresolved for authoritative use. Repeatable fields are ordered distinct values for display. Conflicting translations for one language MUST NOT be selected. Unknown tags, keys, values and versions MUST survive raw storage and unrelated edits; they are not false, zero or proof of conformance. Malformed input MUST NOT crash a reader or be silently coerced into plausible facts.

## 4. Authoring Shape And Exact Values

`PublicationDraft` is defined in `app/data/publication-types.ts`. Its required properties are `version`, `kind`, `identifier`, `language`, `title`, `description` and `facts`. Optional properties are `summary`, `publishedAt`, `location`, `price`, `images`, `geohashes`, `translations` and `components`. `kind` is the JSON number `30402`; fact values, money, dates and timestamps remain strings.

```ts
type Facts = Record<string, string | string[]>;
type Price = { amount: string; currency: string; frequency?: string };
type Component = { id: string; facts: Facts };
type Translation = {
  language: string;
  title: string;
  summary?: string;
  description: string;
};
```

A scalar fact MUST be a string; a registered repeatable fact MUST be a nonempty array of distinct strings in the draft. JSON numbers, booleans, nulls and empty arrays are not fact values. Missing information SHOULD be omitted. An explicit unknown/not-assessed value is permitted only where registered; it never constitutes clearance. The full schema allows forward-compatible properties, but that does not standardize their meanings or make them safe to publish without review.

| Type | Authoring and wire requirements |
| --- | --- |
| Text/select | Nonempty, non-whitespace text; enum members exactly as registered. Public postal codes, house numbers and references remain text. Subtypes are open suggestions, not a closed enumeration. |
| Boolean | Exactly `"true"` or `"false"`; use an unanswered/true/false control. Missing is not false. |
| Integer | Canonical signed base-10 integer where permitted; no leading zeros, plus, exponent, separators or negative zero. |
| Decimal | Canonical plain exact base-10 string, at most 100 characters; no exponent, comma, plus, leading zeros, trailing fractional zeros, trailing point, NaN, infinity or `-0`. `"0"`, `"6.25"` and permitted negative coordinates are examples. |
| Date | Real Gregorian `YYYY-MM-DD`, four-digit nonzero year, with valid calendar day. `2024-02-29` is valid; `2025-02-29` is not. |
| URL | Absolute HTTPS without credentials; safe syntax is not permission to fetch it. |

Registered ranges MUST be enforced exactly. Numeric facts default to minimum zero except latitude `-90`, longitude `-180`, floor `-100`, and `temperature_min`/`temperature_max` `-273.15`; latitude and longitude have maxima `90` and `180`. Temperatures are exact decimal strings in `degC`, including negative values. When both bounds are supplied, `temperature_min` MUST be less than or equal to `temperature_max`; `"-24"` to `"-18"` is valid, the reversed range is not. Integers remain integers. Units are implicit in the registry and MUST NOT be appended to values: m2, m, kg/m2, kg, kVA, kW, degC, months and jurisdiction-specific energy units are distinct.

Clients MUST NOT merge living, usable, lettable, gross, habitable or plot area. `measurement_standard` SHOULD identify the source/method; Brussels habitable area is not automatically PEB certificate scope area, and Belgian living area is not automatically Dutch NEN 2580 area. Floor load, crane capacity, apparent power and real power require their own units. Contradictory source values remain unresolved until confirmed, not silently averaged or resolved by plausibility.

The 0.2 schema is an authoring-object schema, unlike the 0.1 normalized numeric schema. Enable date and URI **format assertions** in the selected JSON Schema validator; format annotations alone do not reject impossible dates. `x-minimumDecimal` and `x-maximumDecimal` are custom annotations on strings, not standard JSON Schema numeric `minimum`/`maximum` constraints. Clients MUST run the separate exact-decimal evaluator and cross-field checks. Schema success does not establish language validity, complete rule coverage, signature validity, truthful evidence or lawful rendered advertising.

## 5. Listing Scope And Components

Root facts MUST include `category`, `transaction`, `country`, `jurisdiction` and `has_building`. Categories are exactly `land`, `residential`, `commercial` and `industrial`; transactions are `sale` and `rent`. Parking and garages use land subtypes such as `garage-box`, `indoor-space`, `outdoor-space` and `parking-building`, not separate categories. Choose one primary category for a physically mixed-use offer, retaining every actual secondary function in repeatable `building_use` and separate scoped components where relevant. `country` MUST be `BE` for the Belgian jurisdictions and `NL` for `NL`. `has_building` MUST be explicitly assessed, including indoor parking, bare plots and off-plan offers; a category alone is not an energy exemption.

`offered_scope` is `unit`, `building`, `project` or `portfolio`. Clients SHOULD collect it explicitly and explain precisely what the root offer and price cover. `project` and `portfolio` offers MUST have components. Physical mixed use is not itself a category or an automatic component-required predicate; use components to distinguish units/building parts and certificate scopes as applicable. Each component MUST declare its own current `category` and `has_building`, have a unique stable ID matching `[A-Za-z0-9._-]{1,64}`, and collect its actual functions and relevant building facts.

Only registry fields with `scope: "listing"` are inherited into a component evaluation context; component facts then overlay that context. Root `country`, `jurisdiction` and `transaction` MUST NOT vary by component. A cross-jurisdiction or mixed sale/rent portfolio requires separate listings. Other local overrides MUST remain truthful and MUST NOT imply different root commercial terms where the wire model cannot represent them.

Building-scoped facts MUST NOT be inherited from the root or another component. In particular, certificates, label/score, certificate dates, references, energy applicability and exemption assessments require explicit per-component facts. A root certificate MUST NOT clear every unit. When components exist, building rules run per component rather than once against root building facts. Listing rules run once; the evaluator aggregates component `building_use` values for listing-level applicability. A component-less listing uses root building facts.

Components model parts of **one offer**, not separately addressed advertisements. They have no independent standard price or Nostr listing address. Independently offered, separately priced units MUST have their own listings and stable `(30402, pubkey, d)` addresses, with appropriate unit address facts. A project/portfolio root quote MUST refer to the declared whole offered scope. A `from` qualifier MUST explain the threshold and its limitations; it MUST NOT masquerade as a portfolio total or assign one unit's rent to every component. If no truthful total can be expressed, explain terms and use an allowed no-amount mode only where applicable advertising duties permit it, or split the offers. Do not invent component prices in fact strings.

The reference engine does not exhaustively enforce all monetary/address combinations inside components. Clients MUST review known component semantics, recurring charges and actual address scope, not treat successful inheritance or evaluation as evidence of correct legal scope.

### 5.1 Transaction, Category And Subtype Conditions

Sale/rent switches select different commercial terms, not just a label. Rental prices require recurrence; `deposit` is rental security, not a purchase security payment. Rental-only controls include lease duration/type, charges and optional `indexation_terms`, `termination_terms`, `renewal_terms`, `maintenance_terms` and `fitout_terms`. These five text fields describe offered terms, not verified enforceable clauses. Sale controls such as sale-cost convention do not become rental terms. Switching transaction requires review of retained terms, amounts, recurrence and jurisdictional rules, not silent deletion or reinterpretation.

Category, transaction and jurisdiction restrictions combine with field `appliesWhen` predicates. Current subtype-specific controls include:

| Context | Conditional controls |
| --- | --- |
| Land: `building-land`, `industrial-land` | `buildable_area`, `maximum_footprint`, `building_depth`, `maximum_height`. |
| Land: `garage-box`, `indoor-space`, `outdoor-space`, `parking-building` | `parking_width`, `parking_length`, `parking_clearance`, `parking_access`. |
| Land: `agricultural`, `equestrian-land`, `allotment` | `agricultural_tenancy`. |
| Industrial: `cold-storage` | `temperature_min`, `temperature_max`, with the signed range and ordering checks in Section 4. |
| Commercial: `hospitality`, `restaurant`, `cafe`, `hotel` | `hospitality_type`, `seating_capacity`, `extraction`; seats do not establish licensed capacity. |
| Residential: `independent_dwelling="false"` | Repeatable `shared_facilities`; furnishing and pets policy are residential rental controls, not universal business controls. |

`publication.json` exposes an open `subtypeCatalogue` of suggested subtypes and potentially relevant registered fields, including niche types such as equestrian land, practice premises, hospitality, cold storage and data centres. Each field entry retains `transaction`, `jurisdictions` and `appliesWhen`; `null` means unrestricted. It is not a closed enum, a worked example for every subtype, or an exhaustive legal checklist. Unknown truthful subtypes remain readable and authorable. Apply the remaining transaction, jurisdiction and fact conditions before collecting or publishing a field. Missing deciding inputs require collection/review, not an assumption that a duty is inapplicable.

### 5.2 Eight Curated Examples

The [/examples](/examples) UI and [listing-examples.json](/specification/listing-examples.json), generated from `app/data/listing-examples.ts`, provide the same eight curated fictional offers. UI category/transaction switches select the corresponding example, not convert the selected property into another type. The subtype browser covers a wider open vocabulary and explicitly distinguishes subtypes without a curated example. This collection is separate from the 32-draft jurisdiction matrix.

| Example ID | Primary category / subtype | Jurisdiction | Actual illustrative asking amount and details |
| --- | --- | --- | --- |
| `land-sale` | `land` / `building-land` | BE-VLG | EUR 240,000 for an 800 m2 bare plot near Genk; 20 m frontage and 40 m depth, not verified development permission. |
| `land-rent` | `land` / `indoor-space` | NL | EUR 120/month for one covered Utrecht parking bay; EUR 120 deposit, no separate service charge, VAT unassessed. Existing building and actual `parking` function retained. |
| `residential-sale` | `residential` / `house` | BE-WAL | EUR 425,000 for a Namur house with three bedrooms, 155 m2 living area and a 460 m2 plot. |
| `residential-rent` | `residential` / `student-room` | NL | EUR 550/month base rent plus EUR 90/month utility provision; EUR 1,100 deposit. An 18 m2 Utrecht room with shared facilities and WWSO assessment outstanding. |
| `commercial-sale` | `commercial` / `practice` | BE-BRU | EUR 365,000 for 140 m2 Brussels practice premises; actual `healthcare` and `office` functions retained, medical equipment and operating business excluded. |
| `commercial-rent` | `commercial` / `hospitality` | BE-VLG | EUR 2,400/month base rent plus EUR 150/month common-cost provision, utilities separately contracted; 210 m2 Genk restaurant premises, 48 illustrative seats, 108-month lease. |
| `industrial-sale` | `industrial` / `workshop` | NL | EUR 695,000 for a Utrecht workshop: 600 m2 gross area, comprising 480 m2 production, 60 m2 office and 60 m2 storage, plus a 180 m2 yard. Secondary office/storage functions retained. |
| `industrial-rent` | `industrial` / `cold-storage` | BE-WAL | EUR 7,200/month for 1,200 m2 Namur cold storage, exactly EUR 6/m2/month times 1,200 m2; -24 to -18 degC, 36-month lease, electricity and refrigeration maintenance billed separately with amounts unassessed. |

All eight contain illustrative prices and unverified facts/documents. Rental term examples require regime-specific review; assessment output and unsigned templates do not certify legal compliance or make these real publishable offers.

## 6. Price And Currency Semantics

Standard `price` is the total for the declared offered scope, with currency in its own slot. A supplied price requires `price_basis="total"`. Rent requires explicit `hour`, `day`, `week`, `month` or `year` recurrence. A currency MUST NOT be `EUR/m2` or `EUR/year`. Deposits, charges, annual income, reference rent, leasehold payments and association balances remain separate from the asking total.

`rate_amount` and `rate_area` are supplemental currency-per-m2 and positive priced m2. They inherit currency and price recurrence. Their exact product MUST equal the standard total after one round-half-up operation to maintained currency minor-unit precision. Do not use binary floating-point or intermediate rounding. Conceptually, scale decimal digits to integers and use arbitrary precision such as `BigInt`; `compareDecimals` and `multiplyRounded` implement this approach. EUR `1.005 * 1` rounds to `1.01`; `46 * 3800` is `174800`. Monthly totals and yearly rates cannot be compared without explicit period reconciliation.

Currency precision MUST come from a maintained policy, not an assumption that all assets have two decimal places. The reference engine has a limited table and accepts explicit `minorUnits` overrides; unsupported precision requires review. If a scope, stepped tariff or approximate area cannot support the simple exact relationship, omit the structured rate pair and explain it rather than silently changing the signed total.

`price_mode="on-request"` MUST omit price, price basis and rates, not emit zero. An auction with no public amount MAY omit price with explicit auction terms. Missing price otherwise prevents profile authoring. Without a standard currency-bearing price, currency-valued supplemental facts MUST NOT be published with an inferred currency. These profile exceptions to recommended NIP-99 metadata do not override laws requiring a public rent or amount. Brussels/Walloon housing rent MUST be base rent excluding charges, with separate charges and explicit `base_rent_excludes_charges="true"` where applicable. Presence of that declaration does not prove exclusion in practice.

Recurring service, association, common or private charges require `charges_frequency`; it does not change standard price recurrence. Dutch new housing rental deposits are checked against two monthly base rents by the main evaluator, not by the AST. Non-monthly rents require period review. This is not a complete deposit-law assessment across regimes.

## 7. Registry-Driven Client Controls

Clients MUST expose the full applicable registry, including less common controls, rather than only a portal-style minimum form. `requiredByProfile` identifies the five root required facts. `requirement` prose, `sourceIds`, `ruleIds`, `scope`, category/transaction/jurisdiction restrictions and condition predicates refine collection. Neither a source citation nor an observed portal field by itself makes an input legally mandatory.

For UI labels, classify rule authority `legislation` and `official-guidance` as **legal-guidance checks**, retaining which authority and source actually applies. Classify `profile` as **profile requirements** and `recommendation` as **recommendations**. Observational Immoweb/Funda provenance is evidence for field design, not legislation or verified private form parity. Never present every optional field with a source ID as legally required.

Use text controls for exact decimals/integers, with locale-aware input assistance that explicitly produces canonical strings. Do not round through a JavaScript `Number`. Use tri-state booleans, single/multi-selects for registered options, real-date controls, ordered repeatable text/URL rows and public-document warnings. Subtype suggestions MUST allow other truthful text.

| Registry group | Client collection and conditional semantics |
| --- | --- |
| Standard inputs | Stable identifier, default language/title/summary/Markdown, original publication time, public location, total price/currency/recurrence, ordered images, public geohashes, translations and components. Required title/body/language/identity precede profile fields. Standard hashtags/status remain standard tags even though the draft generator does not model every standard tag. |
| Identity | Required category, transaction and explicit existing-building answer; subtype, public reference, availability, availability date, handover/acceptance and offered scope. Scope changes require rechecking components and quote semantics. |
| Location | Required country/jurisdiction agreement; region, municipality, postal code, street, house number and unit; public precision, coordinate pair and `full_address_public`. Coordinates require both values and precision. A true full-address declaration requires street/number/postal code/municipality, plus unit where relevant, and actual public rendering. |
| Price | Total basis/mode, area rate and priced area, VAT, sale-cost convention, deposit, service/association fees and recurring charges period. Amounts require currency context and rate reconciliation; zero is not an unknown-price placeholder. |
| Rental | Furnishing, included utilities, minimum term, actual `lease_months`, lease regime/type, optional `indexation_terms`, `termination_terms`, `renewal_terms`, `maintenance_terms` and `fitout_terms`, pets policy, base-rent declaration, reference/prior rent and prior-payment date, individual meters, itemised charges/basis/allocation, separate common/private amounts and bases, management mode, WWS/WWSO system/points/date/calculation and validated maximum base rent. Offered terms require enforceability review. Actual lease duration, not minimum term, controls over-nine-year predicates. Prior rent is conditional, not universal. |
| Areas | Living/usable/lettable/gross/plot/terrace/garden/habitable areas and measurement source. Preserve separate definitions, certificate scope and priced area; do not double-count component areas. |
| Residential | Room/bedroom/bathroom/toilet counts, floor, independent-dwelling assessment and shared facilities. Do not infer bedroom count from room count or WWS system from category alone. |
| Building | Floors, construction/renovation year, construction stage, condition, repeatable actual functions, attachment, roof type/condition, facade width and volume. Collect actual functions even in industrial offers or land parking subtypes; off-plan/new-build is a stage, not a substitute for category or applicability assessment. |
| Amenities | Garden/terrace/balcony/lift/accessibility/pool/cellar/attic, parking/garage counts, solar panels, heat pump, glazing and orientation. Unanswered booleans remain unknown. Counts do not replace separately offered parking listings. |
| Energy | Scheme, applicability, exemption basis, certificate status/reference/URL/issue/expiry, label, specific score, total consumption, method and CO2; heating, insulation, ventilation and cooling. Required/exempt assessment is per building scope; every exemption requires review. Schemes/indicators are not interchangeable. |
| Business | Function areas, frontage, occupancy, annual income, loading-door dimensions, shop ceiling height, fire safety, sprinklers and operating-business inclusion. Current income is not asking price and current occupancy/use is not legal permission. |
| Industrial | Clear height, floor load, apparent/contracted power, crane capacity, docks, overhead doors, truck access, environmental activity class and cold-storage `temperature_min`/`temperature_max` in degC. Preserve units, allow registered negative temperatures, enforce minimum <= maximum and investigate source conflicts. |
| Planning | Repeatable permitted uses. Distinguish factual occupation from lawful designation and permission. |
| Regional disclosures | Zoning, authority, cadastral reference, tenure/easements, permits, pre-emption, heritage, soil, flood, asbestos, electrical inspection and renovation obligation; designated flood/riparian answers, enforcement/water-sensitive status, planning request/dossier/link/paper path, lawful use, advertised Walloon permit details, local letting permits, dated soil/asbestos/electrical evidence, environmental permits and public restrictions. Status text and dates alone do not authenticate a dossier. |
| Ownership | Structured tenure and ground rent/frequency, buy-off/end dates and review/transfer terms. Keep legacy descriptive tenure distinct; the model does not resolve every real-right transaction. |
| Association | Active VvE/VME/co-ownership, reserves, maintenance-plan date, extraordinary contributions, restrictions and common-parts asbestos status. Amounts require currency; association status does not establish adequacy or lawful use. |
| Plot | Buildable area, footprint, depths/height, utilities, road access, soil/boundary source and agricultural tenancy. Physical utility availability is not legal connection/access; buildable measurements do not prove permission; pacht needs specialist assessment. |
| Parking | Width/length/clearance/access and EV charging. Assess actual structures/functions and certificate scope rather than assuming all parking is exempt. |
| Development | Expected completion, total/available project units and project reference. Expected completion is not a guarantee; components and independently offered unit listings remain necessary as applicable. |
| Media | Repeatable floor-plan/video/tour/brochure HTTPS resources; standard image gallery stays outside fact keys. Review documents and metadata for privacy before upload. |
| Contact | Public contact URL, role, organisation, professional registration, mandate statement and Dutch selection-policy URL. A signature is not proof of ownership, professional registration or authority to market; private mandates MUST NOT be published as evidence. |

`applicableFields` supplies category/transaction/jurisdiction filtering and, when provided, subtype and independent-dwelling context filtering, not a complete required-input engine. Clients MUST also evaluate `when`, `require`, any field `appliesWhen`, dependencies and component contexts. An unknown predicate MUST keep its deciding inputs visible or prompt for them, not hide the duty. Changes of category, subtype, transaction, jurisdiction, scope, function, dates or lease duration MUST trigger recollection/review; incompatible imported values MUST NOT be silently deleted.

## 8. Rule AST And Assessment

Rules have stable IDs, stage, authority, optional jurisdiction/effective interval, scope, `when`, optional `require`, relevant fields, severity, message, source IDs and notes. Stages are `advertisement`, `pre-contract`, `contract`, `transaction` and `review`. Listing rules run once and building rules run per scoped building context.

The AST supports `{all: [...]}`, `{any: [...]}`, `{not: condition}` and field operations `eq`, `in`, `exists`, `gt`, `lt`. Implementations MUST preserve tri-state results `true`, `false`, **unknown**:

- Missing values yield unknown for comparisons; `exists` instead returns false for absent/empty values. Invalid input is separately diagnosed, not defaulted to false.
- `eq`/`in` match any member of a repeated value. Ordered comparisons on arrays are unresolved.
- `all` is false if any operand is false, true if all are true, otherwise unknown. `any` is true if any operand is true, false if all are false, otherwise unknown. `not unknown` is unknown.
- `gt`/`lt` compare valid ISO dates chronologically, or canonical decimals exactly by scaled arbitrary-precision integers. They MUST NOT compare localized dates, arbitrary strings or binary floating-point approximations.
- `when=false` skips the rule. `when=unknown` produces an applicability review, not a pass. With true applicability, a true `require` passes; a false/unknown requirement produces the rule's diagnostic severity. Rules without `require` deliberately request review.

Synthetic `has_price`, `price_amount`, `price_currency` and `price_frequency` are evaluation context derived from the standard draft price, not public fact keys. `asOf` and selected stages are assessment metadata, never wire facts. Effective intervals are inclusive when present; not every historical change is encoded. An `asOf` date does not turn the catalogue into a complete historical legal database. Certificate expiry is checked against the explicit date, not the frozen catalogue reference date; authenticity, issue validity and transaction scope still need review.

`validatePublication(input, {asOf, stages?, minorUnits?})` requires a real explicit `asOf`. Default selected stages are `advertisement`, `pre-contract`, `review`. The evaluator returns diagnostics for **all** applicable stages; only selected-stage diagnostics gate `publicationChecks`. Contract or transaction items remain visible even when not selected. Clients MUST display stage labels rather than silently present a later duty as a universal advertisement requirement.

| Result | Required interpretation |
| --- | --- |
| `profileConformant` | False when any `profile-*` error exists anywhere in the assessment, regardless of selected stages. This is not schema, signature or legal certification. |
| `publicationChecks="blocked"` | At least one selected-stage error. |
| `publicationChecks="needs-review"` | No selected-stage error, but a selected-stage review or jurisdiction coverage gap remains. Warnings are still returned and must be shown. |
| `publicationChecks="no-known-blockers"` | No selected error/review or recorded gap. This limited status is never a lawful-publication guarantee. |
| `legalCompliance="not-certified"` | Always separate from the other results and MUST remain so in the UI. |

For authoring, **any profile error across root or components and across all stages MUST block**, even if a caller selected stages that exclude the error and `publicationChecks` is not blocked. The reference output's selected-stage result is not the whole authoring gate. Likewise parser conflicts and schema errors block republishing. All four supported jurisdictions currently have recorded coverage gaps, so a supported-jurisdiction assessment without selected errors still needs review. Clients MUST NOT manufacture a green lawful/fully compliant badge by suppressing gaps or deselecting stages.

Structural/profile errors at advertisement stage always make the reference `publicationChecks` result blocked, even if a caller selects only later stages. Selecting stages is not a way to bypass malformed authoring data.

## 9. Selected Jurisdictional Duties

The following are implementation semantics of the dated catalogue in `app/data/publication-rules.ts`. Follow the linked official sources in Section 11 and preserve manual-review paths. Source scope, exceptions, documents and the actual rendered advertisement matter as well as facts.

### 9.1 Flanders: BE-VLG

Private-market housing rental publicity must state the asking rent and costs/charges. The profile represents this as a standard rent with currency/period plus a charges description, basis and amounts, or explicit absence of additional charges. These requirements apply to ordinary housing rental publicity too; they do not borrow the separate over-nine-year flood predicate. The brief flood summary on the housing preparation page does not override CIW's more specific transaction scope [vlg-rental, vlg-flood].

For required residential/small non-residential EPC certificates issued from 2019, publicity requires **score OR label**, not always both. Pre-2019 residential/kNR certificates use the score; validity is not proved by its presence. EPC NR requires **score AND label**. Identification is **full public unit address OR unique certificate reference**; EPC Bouw uses the relevant identification code. A full-address boolean without address facts and public rendering is not sufficient. EPC Bouw and unsupported schemes require date/use-specific review, including the separate pre/post-2021 paths. No generic label rule substitutes for that assessment [vlg-epc].

Renovation publicity is a review trigger, not a conclusion inferred from a category or label alone. The catalogue flags residential E-or-worse and non-residential F-or-worse sale cases for assessment of rights transferred, scope, exceptions and required advertisement/deed wording. Free-text `renovation_obligation` is not a legal determination.

For sale or an actual lease **exceeding 108 months**, flood disclosure includes parcel P-score and explicit designated flood-area/riparian-zone answers, including bare land; G-score applies per building. Exactly 108 months does not satisfy `gt 108`. `minimum_lease_months` MUST NOT replace actual lease duration. Use the official report and required medium-specific symbols; facts alone do not check presentation [vlg-flood].

The same sale/long-lease predicate controls the selected VCRO planning path. The available-information path collects six substantive disclosures: zoning/designation, building permit, enforcement/proceedings, pre-emption, subdivision permit and water-sensitive open-space designation, with `planning_extract_status="available"`. Alternatively, a documented necessary extract request plus request date enters a **manual-review path**. A request can support starting publicity under the cited conditions but is not automatic certification; verify that it was actually made, avoid misleading assertions, and update the information when received [vlg-planning].

The selected asbestos rule is a **transaction-stage** review for sale of pre-2001 buildings, effective from 2022-11-23, not a universal advertisement field. Check certificate scope, validity and delivery; free-text status or a public reference does not prove it. Common-parts obligations need separate review [vlg-asbestos].

### 9.2 Brussels: BE-BRU

Required residential PEB advertising includes **class AND specific score** and the applicable certificate before marketing. The official individual-dwelling scope includes the 18 m2 threshold, but the engine deliberately does not infer applicability from `habitable_area`; certificate scope and exceptions require assessment [bru-peb].

Housing Code article 217 extends information to public rental communications. Collect and actually render the dwelling description and exact address, habitable area, base rent and reference rent, individual-meter information, charge nature/estimates and actual/provisional/fixed basis/allocation, PEB information, management mode and applicable lease description. Meter and management fields are descriptive, not blanket booleans. Charges cannot be replaced by an unexplained amount or folded invisibly into base rent [bru-housing].

Previous tenant rent and last-payment date depend on **article 238 circumstances**. The rule always requests manual applicability review for relevant housing rentals; it MUST NOT make prior rent mandatory for every tenancy or infer all circumstances from lease duration/type. Check the current consolidated provision, not separately displayed future text.

For sale/leases exceeding nine years, CoBAT articles 280/281 require precise lawful planning designation and the complete article 275 information, or its advertised web address with free paper-copy availability. The registry's `available`, request date, zoning and lawful-use fields do **not** encode the entire dossier. Municipal-delay/request exceptions require document/timing and accompanying-material review. Both the structured path and full-dossier review remain review items; status `available` MUST NOT certify that the full dossier is present or publicly accessible [bru-planning].

### 9.3 Wallonia: BE-WAL

Required residential PEB detail publicity includes **class, certificate reference, specific primary consumption and total primary consumption**. `energy_score` is kWh/m2/year; `energy_total_consumption` is kWh/year. They are not interchangeable. Review the official graphic label, minimum **20 px online label height**, legibility and the instructions for search/index results versus detail pages and medium-specific exceptions. A text badge or four populated fields does not prove compliant graphic rendering [wal-peb].

Housing rental publicity distinguishes base rent excluding charges from the nature/amount of common charges with fixed/provisional basis (or an explicit absence), and private charge treatment. Fixed private charges require their amount. The charge description remains necessary; structured totals alone are insufficient [wal-rental].

CoDT **D.IV.76** in this catalogue applies when the advertisement concerns a **permis d'urbanisation**: collect municipality, permit date and permit number. `permit_advertised` means that specific advertising subject, not every mention of an ordinary building permit. This provision MUST NOT be misrepresented as a universal full planning checklist for every resale advertisement [wal-codt]. Other CoDT duties remain outside this narrow check.

### 9.4 Netherlands: NL

The RVO 2026 advertisement guidance calls for the applicable registered **label class and numeric primary fossil energy indicator** in kWh/m2/year. For modern NTA 8800 certificates, the engine requires the numeric score when issued after 2020-12-31. That date distinguishes certificate methods, not commencement of the advertising duty. Older valid labels enter a **legacy review** of validity and advertising treatment; never invent a numeric indicator or substitute an old energy index and automatically pass it [nl-energy-housing, nl-energy-utility].

The general monument exemption ended **29 May 2026**. Monument status alone MUST NOT clear an exemption. Industrial and mixed-use applicability depends on actual functions, areas and certificate scopes: an industrial listing may contain offices or other label-required functions. The category name is never a blanket exemption. Record per-scope actual functions and review every exemption.

WWS applies to independent housing and WWSO to non-independent accommodation, including rooms as applicable. The points calculation accompanies each new housing rental contract from **1 January 2025**: this is a **contract-stage duty**, not a blanket advertisement requirement. Verify the calculation and delivery. A public redacted calculation URL is profile evidence only; the law does not thereby require publication of the private contract document. Private delivery can be verified outside the public event [nl-wws, nl-wwso].

There are **no fixed indexed Dutch rent ceilings in this specification**. `wws_points`, `wws_calculated_on` and `maximum_base_rent` record independently validated values; the evaluator does not calculate the full WWS/WWSO valuation, current indexed tables, transitional regime or lawful supplements. Check those externally for the relevant date and dwelling regime.

The public, written, transparent, non-discriminatory tenant-selection procedure is a selected **pre-contract** review; a URL is evidence of availability, not proof of compliant practice. Written contract/tenant information, deposit/service-cost terms, access, contact/meldpunt and applicable migrant-worker requirements need **contract-stage** review. Municipal permits and complete tenant information remain outside the fact model [nl-landlord].

## 10. Coverage And Unrepresented Subjects

These are selected rules, not complete national advertising, contract or transaction obligations. A field's existence does not imply a machine-enforced legal check. Clients MUST show the downloaded coverage gaps and obtain appropriate local/professional review.

| Jurisdiction | Covered selections | Material gaps and separate review |
| --- | --- | --- |
| BE-VLG | Selected EPC, rent/charges, flood and planning publicity; renovation/exemption review; asbestos sale transaction review. | Municipal/local rules, soil/environment, heritage, professional/agent identity, other real-right transfers, EPC Bouw exceptions, renovation deeds/wording, flood graphics, certificate authenticity and common-parts asbestos. |
| BE-BRU | Selected residential PEB, article 217 housing rental information, article 238 review, CoBAT publicity review. | Full article 275 dossier, municipal-delay exceptions, complete housing description/rendering, exact tenancy/certificate scope, non-residential PEB, environmental/soil duties and professional identity. |
| BE-WAL | Selected residential PEB and rendering review, rent/charges, specifically advertised urbanisation permits. | Other CoDT advertisement/transaction duties, non-residential energy, local/rental permits, environmental/soil information, professional identity, graphic/media exceptions and document validity. |
| NL | Selected label/indicator, legacy/exemption review, public selection procedure and contract information/points reviews; limited deposit check. | Municipal letting permits, full WWS/WWSO and indexed maximum rent/supplements, historical regimes, actual-function exceptions, environmental duties, professional identity, complete deposit/tenant-information and selection practice review. |
| All | Shared public authoring and limited profile checks. | Agricultural tenancy/pacht, specialised commercial leases, tax/VAT/fees, consumer and professional advertising duties, discrimination, AML/authority, co-ownership/leasehold, safety, heritage, local signage/licensing, fractional interests and other rights are not exhaustively modelled or certified. |

Manual review is not an excuse to suppress a known missing mandatory disclosure. Clients MUST distinguish unresolved facts, inapplicable conditions, unavailable model coverage and verified external evidence. Local review decisions MAY be recorded privately with reviewer/date/source, but this version defines no public legal-clearance tag.

## 11. Official Source Catalogue

All following source entries are recorded as verified on **2026-12-01** in `app/data/publication-rules.ts`; the live registry includes the exact IDs, URLs and notes. Retain source IDs on diagnostics and link to the applicable entry. Sources may change and their application must be rechecked.

| ID | Official source | Selected stage/scope |
| --- | --- | --- |
| vlg-epc | [VEKA: EPC information in advertisements](https://www.vlaanderen.be/bouwen-wonen-en-energie/kopen-en-verkopen/verplichte-vermelding-van-epc-informatie-in-advertenties) | Advertisement indicators/identification; certificate and renovation scope review. |
| vlg-flood | [CIW: information duty](https://www.integraalwaterbeleid.be/nl/beleidsinstrumenten/informatieplicht) | Sale/long-lease publicity, parcel/building scores and designated zones. |
| vlg-planning | [VCRO article 5.2.6](https://codex.vlaanderen.be/Portals/Codex/documenten/1018245.html#H1046368) | Planning advertising disclosures and requested-extract review. |
| vlg-rental | [Wonen in Vlaanderen: before renting or letting a home](https://www.vlaanderen.be/bouwen-wonen-en-energie/huren-en-verhuren/een-huis-of-appartement-huren/een-huis-of-appartement-huren-op-de-privemarkt/voor-u-een-woning-huurt-of-verhuurt) | Private housing rental publicity: rent, costs and charges; existing asbestos certificate delivery is separate. |
| vlg-asbestos | [OVAM: asbestos certificate](https://ovam.vlaanderen.be/het-asbestattest) | Selected pre-2001 sale transaction review. |
| bru-peb | [Brussels Environment: residential PEB](https://environnement.brussels/citoyen/reglementation-et-inspection/obligations-et-autorisations/le-certificat-peb-dun-logement-en-region-bruxelloise) | Before marketing and residential advertisement class/score. |
| bru-housing | [Housing Code articles 217 and 238](https://www.ejustice.just.fgov.be/eli/ordonnance/2003/07/17/2013A31614/justel#Art.217) | Public rental information; conditional rent-history review. |
| bru-planning | [CoBAT articles 280 and 281](https://www.ejustice.just.fgov.be/eli/ordonnance/2004/04/09/2004A31182/justel) | Publicity and full article 275 dossier access/manual review. |
| wal-peb | [SPW Energy: PEB advertising mentions](https://energie.wallonie.be/home/performance-energetique-des-batiments/batiments-residentiels/achat-vente-location/obligations/mention-dans-les-publicites/vente--location--mentions-dans-les-publicites.html) | Residential advertisement data, graphics and search/detail presentation. |
| wal-rental | [SPW Housing: rental advertising](https://logement.wallonie.be/fr/bail/publicite-mise-en-location) | Housing rent and charge publicity. |
| wal-codt | [CoDT article D.IV.76](https://territoire.wallonie.be/storage/territoire/documents/content/page/codt/codt.pdf) | Publicity specifically concerning an urbanisation permit. |
| nl-energy-housing | [RVO: dwelling labels](https://www.rvo.nl/onderwerpen/wetten-en-regels-gebouwen/energielabel-woningen) | Housing advertising label/indicator, monument change and legacy review. |
| nl-energy-utility | [RVO: utility-building labels](https://www.rvo.nl/onderwerpen/wetten-en-regels-gebouwen/energielabel-utiliteitsgebouwen) | Utility/industrial/mixed-use actual-function and advertising assessment. |
| nl-wws | [Huurcommissie: independent dwelling calculation](https://www.huurcommissie.nl/support/huurprijscheck/huurprijscheck-zelfstandige-woonruimte) | New rental contract points-calculation delivery. |
| nl-wwso | [Huurcommissie: non-independent calculation](https://www.huurcommissie.nl/support/huurprijscheck/huurprijscheck-onzelfstandige-woonruimte) | Applicable room/non-independent contract calculation. |
| nl-landlord | [Rijksoverheid: landlord and letting-agent duties](https://www.rijksoverheid.nl/themas/bouwen-en-wonen/woning-verhuren/woning-verhuren-wat-moet-ik-regelen/vraag-en-antwoord/woning-verhuren/regels-voor-verhuurders-en-verhuurbemiddelaars) | Public selection procedure, contract/tenant information and additional local duties. |

Protocol references remain [NIP-99](https://github.com/nostr-protocol/nips/blob/master/99.md), [NIP-01](https://github.com/nostr-protocol/nips/blob/master/01.md) and the [NIP-58 image-tag convention](https://github.com/nostr-protocol/nips/blob/master/58.md), not badge-specific sizing. The inherited public-listing observations are not official legal sources or authenticated publisher-form audits. No exhaustive Funda, Immoweb or Zimmo input parity is claimed.

## 12. Presentation, Translation And Public Privacy

Translations are complete alternate presentations of the **same listing**, not separate events, prices, jurisdictions or fact sets. Default title/summary/Markdown remain standard NIP-99 text. Each alternate MUST have valid language, nonempty title/body and a summary slot, and MUST NOT repeat the default language. Substantive disclosures, qualifiers and conditions MUST remain consistent with shared facts.

`selectPresentation(event, requestedLanguage)` returns **title, summary, description, actual selected language, fallback and diagnostics together**. Select one whole bundle:

1. Exact case-insensitive language match, including the default bundle.
2. Shared primary language: prefer a bare primary translation, then matching default, then first eligible translated bundle in event order.
3. Default standard title/summary/content; if default language is missing/conflicted, display standard text with language unresolved.

`fallback` is `exact`, `base`, `default` or `unresolved`. A base fallback MUST be labelled with its actual language, not the requested locale. Invalid/conflicted translation groups are excluded with diagnostics. Do not infer language from country, combine one language's title with another's body, or silently pick a conflicting duplicate.

For example, default `en` with alternate `nl-BE` and `fr-BE` selects `fr-BE` for `fr-BE`, `nl-BE` with `base` for `nl-NL`, and `en` with `default` for `de`. With no valid default language declaration, the reference selector returns standard text and `unresolved`, even if alternate tags exist.

On any default title/summary/body change, the editor MUST mark retained translations as needing source review in local state and identify the changed source. Fact changes affecting translated prose SHOULD do the same. Before publication, each retained bundle MUST be revalidated against the current source, or explicitly removed from the new event with publisher approval. Automatic translation is assistance, not publisher validation. This version defines **no source-hash, review-time or translation-freshness wire metadata**; local review state is not independent proof of freshness.

Renderers MUST show currency, recurrence, scope, charge treatment, units and actual-language fallback clearly. They MUST render legally required disclosures in the applicable public surfaces, not just keep them in hidden tags or an authoring form. Energy reference/address choices depend on the jurisdiction: the Flemish EPC identification alternative does not establish that a hidden address satisfies Brussels rental law or another local duty. If exact public address is mandatory, privacy preferences alone do not create an exemption. Verify any applicable local exception separately; otherwise resolve the conflict before publishing.

All event contents and linked public documents are public. Review addresses, unit/cadastral references, translations, geohashes, coordinates, image names, floor plans, brochure text and EXIF/GPS for unintended disclosure. Hiding an address in UI does not remove it from the event. Approximate coordinates MUST represent the intended public location and match their precision; show an area rather than a false exact pin.

`g` filtering is exact-value matching, not automatic geohash prefix search. Emit permitted prefixes explicitly when desired, never finer than the intended public disclosure. Coordinates/geohashes must agree. Multi-letter extension tags have no universal relay indexing guarantee; application-side indexing may be needed.

Sanitize default and translated Markdown, escape plain text, reject executable URL schemes and unsafe raw HTML, and isolate embeds. Remote fetching/previews/document extraction MUST be opt-in. Warn about tracking/IP disclosure. Server fetchers MUST defend against SSRF, unsafe destinations and redirects, DNS rebinding and credential leakage, and enforce protocol/port/time/size/type/decompression limits. HTTPS alone is not a trust or safety certificate.

## 13. Import, Editing And Signing Boundaries

`app/data/publication-codec.ts` exports `toEventTemplate`, `parseEventTemplate`, `applyFactEdits` and `selectPresentation`. These are repository source functions, not a published npm SDK.

`parseEventTemplate` is a **reference projection parser**, not a cryptographic verifier, complete event-schema validator or full legal validator. It recognizes known facts and selected standard metadata, diagnoses malformed/conflicting known data, and returns a draft projection plus `diagnostics` and `readOnly`. Unknown wire fields remain only in the separately retained raw event, not necessarily in the projection. Some conflicting values may still appear provisionally in the projection; callers MUST NOT treat them as resolved or publish them. `readOnly=false` does not prove complete profile conformance, safe URLs, exact decimals, valid signatures or legal accuracy.

Verify raw event structure/ID/signature externally before trusting authorship or replacement ordering. Store the raw signed event immutably, separately from normalized facts, sanitized presentation and local editing/review state. Signature validity does not establish ownership, mandate, factual truth or certificate authenticity. Generic minimal events remain readable without demanding authoring conformance.

`toEventTemplate` creates a **new-authoring** `{kind, content, tags}` template for this version only. It adds `['t','real-estate']` for discovery and emits optional standard `status` as `active` or `sold`. Detailed availability does not redefine standard status; withdrawal requires a separate lifecycle decision. It is not a lossless serialization of an imported event and does not run validation itself. It models only its declared inputs: arbitrary additional standard tags such as other `t` values, unknown extension data and unsupported positions cannot be assumed to survive draft regeneration. Editors MUST NOT claim full-form import/regeneration is lossless. Use a reviewed original-event edit strategy or read-only handling where preservation cannot be guaranteed.

`applyFactEdits(original, edits)` currently supports **root known facts only** on a supported, non-conflicting current-version event. It replaces only explicitly edited three-element `vastgoed` root tags, retaining unrelated tag arrays, content and unknown wire data. It does not edit component facts, translations, standard metadata or every lifecycle field; its lexical checks are not complete semantic validation. An empty repeat array can remove that edited repeated key, but scalar deletion and generic form regeneration are not implied APIs. Unsupported or conflicted input MUST remain read-only until explicitly resolved through another reviewed workflow.

The returned object is an unsigned template: `created_at`, `pubkey`, `id` and `sig` are not copied. Every edit requires fresh event timestamp/hash/signature from an external signer; never reuse signing fields or mutate the original. Before signing, reparse and validate **all known field semantics**, not merely edited keys, apply schema/rule/privacy/rendering checks, and revalidate affected translations. Unknown preserved data still requires meaning review before a new publication claim. No signing implementation or authorization protocol is specified here.

## 14. Representative Draft And Client Workflow

This fictional mixed-use draft chooses `residential` as its primary category while retaining the workshop as an industrial component. It illustrates exact strings, shared context, component-specific energy facts and a complete translation. It deliberately leaves exemptions/certificate and legal review unresolved; the identifiers are not real certificates and it is not a publishable offer.

```json
{
  "version": "0.2.0-draft",
  "kind": 30402,
  "identifier": "example-nl-mixed-001",
  "language": "en",
  "title": "Illustrative dwelling and workshop",
  "summary": "Fictional whole-building offer",
  "description": "## Illustrative dwelling and workshop\n\nFictional sale of the whole building by the documentation publisher, not independently priced units. Not a real offer. Certificate scope and all local duties require review.",
  "location": "Utrecht, NL",
  "price": { "amount": "650000", "currency": "EUR" },
  "facts": {
    "category": "residential",
    "transaction": "sale",
    "country": "NL",
    "jurisdiction": "NL",
    "has_building": "true",
    "offered_scope": "building",
    "price_basis": "total",
    "municipality": "Utrecht",
    "location_precision": "municipality",
    "full_address_public": "false"
  },
  "components": [
    {
      "id": "dwelling",
      "facts": {
        "category": "residential",
        "has_building": "true",
        "building_use": ["residential"],
        "energy_applicability": "required",
        "energy_scheme": "NL-energylabel",
        "energy_label": "B",
        "energy_score": "100",
        "energy_reference": "EXAMPLE-NOT-A-CERTIFICATE",
        "energy_issued_on": "2026-01-01",
        "energy_valid_until": "2036-01-01"
      }
    },
    {
      "id": "workshop",
      "facts": {
        "category": "industrial",
        "has_building": "true",
        "building_use": ["industrial"],
        "energy_applicability": "not-assessed"
      }
    }
  ],
  "translations": [
    {
      "language": "nl-NL",
      "title": "Voorbeeld van woning en werkplaats",
      "summary": "Fictief aanbod van het hele gebouw",
      "description": "## Voorbeeld van woning en werkplaats\n\nFictieve verkoop van het hele gebouw door de documentatie-uitgever, geen afzonderlijk geprijsde units. Geen echt aanbod. Certificaten en lokale verplichtingen moeten worden gecontroleerd."
    }
  ]
}
```

Reference client pseudocode imports source modules; the named application hooks below are integration responsibilities, not provided APIs:

```ts
import { applicableFields } from "./app/data/publication-fields";
import { publicationContract } from "./app/data/publication-spec";
import { validatePublication } from "./app/data/publication-validation";
import {
  applyFactEdits, parseEventTemplate, selectPresentation, toEventTemplate,
} from "./app/data/publication-codec";
import type { PublicationDraft, Stage } from "./app/data/publication-types";

const contract = publicationContract(); // Or fetch /specification/publication.json.
const asOf = "2026-12-01"; // Real workflow: explicit assessment date, not a constant forever.
const stages: Stage[] = ["advertisement", "pre-contract", "review"];

async function prepareNew(draft: PublicationDraft) {
  const controls = applicableFields({
    category: String(draft.facts.category),
    transaction: String(draft.facts.transaction),
    jurisdiction: String(draft.facts.jurisdiction),
  });
  await appCollectConditionalInputs(controls, contract.rules, draft);
  // Configure schema format assertions; apply exact-decimal annotations separately.
  await appAssertAuthoringSchema(draft);
  const assessment = validatePublication(draft, { asOf, stages });
  appShowAllDiagnosticsAndGaps(assessment);
  if (!assessment.profileConformant || assessment.publicationChecks === "blocked") {
    throw new Error("Authoring blocked");
  }
  // needs-review is not auto-approval; recorded gaps and manual rules remain visible.
  await appReviewSourcesDocumentsRenderingPrivacyAndTranslations(draft, assessment);
  const template = toEventTemplate(draft);
  return appExternalSignWithFreshFields(template);
}

async function readOriginal(raw: unknown, requestedLanguage: string) {
  const event = await appVerifyNip01RawEvent(raw);
  appStoreImmutableRaw(event);
  const parsed = parseEventTemplate(event);
  const presentation = selectPresentation(event, requestedLanguage);
  appRenderSanitizedBundle(presentation); // Include actual language/fallback/diagnostics.
  // Generic display does not require successful 0.2 authoring validation.
  return { event, parsed };
}

async function editRootFact(original: Parameters<typeof applyFactEdits>[0]) {
  const template = applyFactEdits(original, { garden: "true" });
  const parsed = parseEventTemplate(template);
  if (parsed.readOnly) throw new Error("Resolve parser diagnostics first");
  await appAssertAuthoringSchema(parsed.draft);
  const assessment = validatePublication(parsed.draft, { asOf, stages });
  appShowAllDiagnosticsAndGaps(assessment);
  if (!assessment.profileConformant || assessment.publicationChecks === "blocked") {
    throw new Error("Review every known field before republishing");
  }
  await appReviewOriginalAndEditedTemplate(original, template, assessment);
  // Preserve this original-based template, not toEventTemplate(parsed.draft).
  return appExternalSignWithFreshFields(template);
}
```

An application review hook MUST not quietly waive a known error, label gaps certified, or retain known stale translations. Final review should show the exact public template, root quote scope, every component, all selected-stage blockers/reviews and all later-stage diagnostics. Pin assessment metadata locally with source/version/date; do not invent public certification tags.

## 15. Acceptance Cases

These are required client outcomes, not claims that an existing UI or every reference helper implements all of them end to end.

| Case | Expected outcome |
| --- | --- |
| Minimal ordinary NIP-99 event | Generic standard title/body/metadata display; no forced upgrade or false Nostr-invalid label. |
| 0.1 signed event | Preserve original version/data and use original downloads for interpretation; 0.2 authoring requires explicit migration. |
| Unknown tag through targeted root edit | Exact unrelated tag arrays retained; new unsigned template needs fresh signing fields. |
| Conflicting price, identity, scalar or translation | Diagnostics and unresolved authoritative value; no silent first/last-wins republishing. |
| Missing boolean or `not` of missing fact | Unknown, not false/true; unresolved rule applicability is review. |
| Decimal `01`, `1e3`, `1.20`, `-0`, negative area | Reject new authoring; preserve raw imported values without silent normalization. |
| Negative basement/coordinates within ranges | Accept exact permitted signed encodings; do not apply a blanket nonnegative rule. |
| Schema passes but custom decimal range fails | Block profile authoring through evaluator; annotations are not numeric JSON Schema enforcement. |
| Unselected contract-stage profile error | Still fails `profileConformant` and blocks authoring; return the diagnostic. |
| Modern Flemish residential EPC with label only | Indicator requirement can pass; identification, validity, scope and other duties still checked. |
| Flemish EPC NR with only label | Missing score is an advertisement error when applicable. |
| Flemish lease 108/109 months | Over-nine-year predicate false/true respectively; missing duration unresolved where needed. |
| Flemish requested planning extract | Dated request path plus manual review, never automatic legal clearance. |
| Brussels housing rental with hidden address | Required public information not satisfied by coarse location or an EPC reference alternative. |
| Brussels dossier `available` | Full article 275 access/content review remains; status is not certification. |
| Walloon four PEB facts without graphic review | Rendering review remains, including 20 px, legibility and search/detail surfaces. |
| Ordinary Walloon resale not advertising urbanisation permit | Do not manufacture universal D.IV.76 permit-detail obligations; other duties still need review. |
| Dutch industrial category with office component | Assess actual office function; no category-based energy exemption. |
| Dutch monument after 2026-05-29 | Monument alone cannot establish exemption. |
| Dutch older label without modern numeric indicator | Legacy validity/advertising review; never synthesize an indicator or auto-clear. |
| Dutch WWS calculation absent in advertisement stage | Return contract diagnostics without turning the contract duty into a blanket ad requirement; no indexed ceiling invented. |
| Root energy certificate and uncertified mixed-use component | Component cannot inherit certificate/exemption; component assessment remains unresolved. |
| Component changes country/jurisdiction/transaction | Profile error; split into separate listing addresses. |
| Separately priced units under project root | Require unit listings; root quote cannot stand in for all unit prices. |
| Translation source changes | Require local source review and revalidation of each retained bundle or explicit removal before signing. |
| Requested locale falls back | Return one whole bundle with actual language and fallback diagnostics, never mixed-language fields. |
| No selected errors but recorded coverage gaps | `needs-review`, with `legalCompliance="not-certified"`; no lawful-publication green guarantee. |

Future revisions may extend legal coverage, component economics, translation provenance or editing APIs. Such extensions require explicit versioned semantics, not undocumented JSON/binary values, invented clearance tags or mutation of older events.
