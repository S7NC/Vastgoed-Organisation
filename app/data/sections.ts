import { content, type Locale } from "./content";

export const sections = [
  { slug: "how-it-works", source: "principle", faq: [0, 1, 4] },
  { slug: "keys", source: "ownership", faq: [2, 3, 6, 7] },
  { slug: "agents", source: "agents", faq: [1, 3, 5, 7] },
  { slug: "buyers", source: "buyers", faq: [2, 6, 0] },
  { slug: "open-data", source: "open", faq: [7, 5, 8] },
  { slug: "developers", source: "developers", faq: [0, 3, 5, 8] },
  { slug: "questions", source: "faq", faq: [0, 1, 2, 3, 4, 5, 6, 7, 8] },
] as const;

export type SectionSlug = (typeof sections)[number]["slug"];

export function sectionPath(locale: Locale, section: SectionSlug | "specification") {
  return `${locale === "nl" ? "" : `/${locale}`}/${section}`;
}

export function sectionLinks(locale: Locale) {
  const t = content[locale];
  return sections.map((section) => ({
    ...section,
    label: t[section.source].eyebrow,
    description: section.source === "faq" ? t.faq.title : t[section.source].description,
    path: sectionPath(locale, section.slug),
  }));
}

export function sectionContent(locale: Locale, slug: SectionSlug) {
  const t = content[locale];
  const definition = sections.find((section) => section.slug === slug)!;
  const source = t[definition.source];
  const publicKey = { title: t.ownership.publicLabel, description: t.ownership.publicDescription };
  const privateKey = { title: t.ownership.privateLabel, description: t.ownership.privateDescription };
  const privacy = { title: t.faq.items[7].q, description: t.faq.items[7].a };
  const steps = {
    "how-it-works": [t.principle.cards[0], t.principle.cards[1], t.open.cards[0]],
    keys: [privateKey, publicKey, t.buyers.checks[1]],
    agents: [privacy, privateKey, { title: t.agents.title, description: t.agents.description }, t.principle.cards[1]],
    buyers: [t.buyers.checks[1], t.buyers.checks[0], { title: t.faq.items[6].q, description: t.faq.items[6].a }],
    "open-data": [privacy, t.open.cards[0], t.open.cards[2], t.open.cards[1]],
    developers: [t.open.cards[0], t.open.cards[2], t.open.cards[1]],
    questions: [],
  }[slug];

  return {
    label: source.eyebrow,
    title: source.title,
    accent: "accent" in source ? source.accent : "",
    description: "description" in source ? source.description : t.footer.description,
    steps,
    questions: definition.faq.map((index) => t.faq.items[index]),
    warning: slug === "keys" ? t.ownership.note
      : slug === "agents" ? t.agents.disclaimer
      : slug === "developers" ? t.developers.note
      : slug === "buyers" ? t.ownership.description
      : t.faq.items[7].a,
  };
}
