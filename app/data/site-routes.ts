import { locales } from "./content";
import { sections } from "./sections";

export const siteRoutes = locales.flatMap(({ code }) => {
  const prefix = code === "nl" ? "" : `/${code}`;
  return [prefix || "/", `${prefix}/contact`, `${prefix}/presskit`, `${prefix}/examples`, ...sections.map(section => `${prefix}/${section.slug}`),
    `${prefix}/specification`, ...["publication", "multilingual", "location-media", "compatibility"].map(topic => `${prefix}/specification/${topic}`)];
});

export const specificationDownloads = ["fields.schema.json", "registry.json", "examples.json", "publication.json", "publication.schema.json", "publication-examples.json", "listing-examples.json"].map(file => `/specification/${file}`);
