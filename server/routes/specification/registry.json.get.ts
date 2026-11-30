import { categories, fields, sources, specVersion, subtypes } from "../../../app/data/property-spec";

export default defineEventHandler(() => ({ version: specVersion, categories, subtypes, fields, sources }));
