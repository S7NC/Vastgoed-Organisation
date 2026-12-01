import type { Jurisdiction } from "./publication-rules";

export type FactValue = string | string[];
export type Facts = Record<string, FactValue>;
export type Condition =
  | { field: string; op: "eq" | "in" | "exists" | "gt" | "lt"; value?: string | string[] }
  | { all: Condition[] }
  | { any: Condition[] }
  | { not: Condition };
export type Stage = "advertisement" | "pre-contract" | "contract" | "transaction" | "review";
export type PublicationRule = {
  id: string;
  jurisdictions?: readonly Jurisdiction[];
  stage: Stage;
  authority: "official-guidance" | "legislation" | "profile" | "recommendation";
  when?: Condition;
  require?: Condition;
  fields: string[];
  severity: "error" | "warning" | "review";
  message: string;
  sourceIds: string[];
  note?: string;
  effectiveFrom?: string;
  effectiveUntil?: string;
  scope?: "listing" | "building";
};
export type PublicationDraft = {
  version: string;
  kind: 30402;
  identifier: string;
  language: string;
  title: string;
  summary?: string;
  description: string;
  status?: "active" | "sold";
  publishedAt?: string;
  location?: string;
  price?: { amount: string; currency: string; frequency?: string };
  images?: { url: string; dimensions?: string }[];
  geohashes?: string[];
  facts: Facts;
  translations?: { language: string; title: string; summary?: string; description: string }[];
  components?: { id: string; facts: Facts }[];
};
export type Diagnostic = {
  ruleId: string;
  stage: Stage;
  severity: "error" | "warning" | "review";
  path: string;
  message: string;
  sourceIds: string[];
};
