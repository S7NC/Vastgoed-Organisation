import { categories, exampleEvent } from "../../../app/data/property-spec";

export default defineEventHandler(() => ({
  notice: "Unsigned event templates. A signer must supply pubkey, calculate id, and add sig. Illustrations, not real offers.",
  examples: categories.flatMap(category => ["sale", "rent"].map(transaction => ({ category, transaction, event: exampleEvent(category, transaction as "sale" | "rent") }))),
}));
