<script setup lang="ts">
import { computed, ref, useId, watch } from "vue";
import type { PublicationCategory } from "../data/publication-fields";
import { coverageGaps, publicationRules, regulatorySources, type Jurisdiction } from "../data/publication-rules";
import { samplePublication } from "../data/publication-spec";
import { validatePublication } from "../data/publication-validation";
import type { Stage } from "../data/publication-types";

const props = defineProps<{
  jurisdiction: Jurisdiction;
  category: PublicationCategory;
  transaction: "sale" | "rent";
}>();

const id = useId();
const sample = computed(() => samplePublication(props.jurisdiction, props.category, props.transaction));
const raw = ref(JSON.stringify(sample.value, null, 2));
const asOf = ref("2026-12-01");
const stage = ref<"default" | "all" | Stage>("default");
const allStages: Stage[] = ["advertisement", "pre-contract", "contract", "transaction", "review"];
const stages = computed<Stage[]>(() => stage.value === "all" ? allStages
  : stage.value === "default" ? ["advertisement", "pre-contract", "review"] : [stage.value]);

watch(() => [props.jurisdiction, props.category, props.transaction], () => {
  raw.value = JSON.stringify(sample.value, null, 2);
});

const assessment = computed(() => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw.value);
  } catch (error) {
    return { error: `Invalid JSON: ${error instanceof Error ? error.message : "Unable to parse input."}`, result: null, contextChanged: false };
  }
  try {
    const result = validatePublication(parsed, { asOf: asOf.value, stages: stages.value });
    const facts = parsed && typeof parsed === "object" && "facts" in parsed ? parsed.facts : null;
    const contextChanged = !facts || typeof facts !== "object"
      || !("jurisdiction" in facts) || facts.jurisdiction !== props.jurisdiction
      || !("category" in facts) || facts.category !== props.category
      || !("transaction" in facts) || facts.transaction !== props.transaction;
    return { error: "", result, contextChanged };
  } catch (error) {
    return { error: `Assessment unavailable: ${error instanceof Error ? error.message : "Unable to validate input."}`, result: null, contextChanged: false };
  }
});
const activeDiagnostics = computed(() => assessment.value.result?.diagnostics.filter(item => stages.value.includes(item.stage)) ?? []);
const otherDiagnostics = computed(() => assessment.value.result?.diagnostics.filter(item => !stages.value.includes(item.stage)) ?? []);
const selectedRules = computed(() => publicationRules.filter(rule =>
  (!rule.jurisdictions || rule.jurisdictions.includes(props.jurisdiction)) && stages.value.includes(rule.stage)));
const gaps = computed(() => coverageGaps.filter(gap => gap.jurisdiction === props.jurisdiction));
const ruleById = new Map(publicationRules.map(rule => [rule.id, rule]));
const sourceById = new Map(regulatorySources.map(source => [source.id, source]));
const diagnosticGroups = computed(() => [
  { title: "Selected-stage diagnostics", items: activeDiagnostics.value, collapsed: false },
  { title: "Other-stage diagnostics (not in publicationChecks)", items: otherDiagnostics.value, collapsed: true },
]);
</script>

<template>
  <section class="publication-requirements" :aria-labelledby="`${id}-title`">
    <header>
      <p class="eyebrow">Local reference checker</p>
      <h3 :id="`${id}-title`">Conditional publication requirements</h3>
      <p>
        One shared field model, with conditional rules for Flanders (BE-VLG), Brussels (BE-BRU),
        Wallonia (BE-WAL) and the Netherlands (NL). Category alone does not determine legal applicability.
        This editor is not a publishing service and does not provide universal legal clearance.
      </p>
    </header>

    <div class="notice">
      <strong>{{ jurisdiction }} / {{ category }} / {{ transaction }}</strong>
      <p>
        Fictional sample with deliberate unresolved legal checks. Edit locally to inspect diagnostics;
        nothing is submitted, signed, published or saved by this component. Use public or redacted facts only.
        Changing the parent context resets the JSON editor.
      </p>
    </div>

    <div class="controls">
      <div>
        <label :for="`${id}-date`">Assessment date</label>
        <input :id="`${id}-date`" v-model="asOf" type="date" :aria-describedby="`${id}-stage-help`">
      </div>
      <div>
        <label :for="`${id}-stage`">Assessment stages</label>
        <select :id="`${id}-stage`" v-model="stage" :aria-describedby="`${id}-stage-help`">
          <option value="default">Advertisement + pre-contract + review (default)</option>
          <option v-for="item in allStages" :key="item" :value="item">{{ item }}</option>
          <option value="all">All stages</option>
        </select>
      </div>
      <button type="button" @click="raw = JSON.stringify(sample, null, 2)">Reset sample JSON</button>
    </div>
    <p :id="`${id}-stage-help`" class="help">
      Stages scope publicationChecks, not profile conformance. Contract and transaction duties are not
      automatically advertisement requirements. The date is assessment metadata, not proof sources are current.
    </p>

    <div class="checker-grid">
      <div class="editor">
        <label :for="`${id}-json`">Editable publication draft (JSON)</label>
        <p :id="`${id}-json-help`" class="help">
          Facts use strings, including decimal and boolean strings; repeatable facts use string arrays.
          Missing or unknown applicability is not a pass. An exists check treats absence as false.
        </p>
        <textarea
          :id="`${id}-json`" v-model="raw" spellcheck="false" wrap="soft"
          :aria-describedby="`${id}-json-help ${id}-error`"
          :aria-invalid="assessment.error ? 'true' : 'false'"
        />
        <p :id="`${id}-error`" role="alert" class="error">{{ assessment.error }}</p>
      </div>

      <div class="results">
        <div aria-live="polite" aria-atomic="true" class="status-panel">
          <h4>Reference assessment</h4>
          <dl v-if="assessment.result">
            <div><dt>Profile conformant</dt><dd>{{ assessment.result.profileConformant ? 'true' : 'false' }}</dd></div>
            <div><dt>publicationChecks</dt><dd>{{ assessment.result.publicationChecks }}</dd></div>
            <div><dt>Legal compliance</dt><dd>{{ assessment.result.legalCompliance }}</dd></div>
          </dl>
          <p v-else>No assessment available. Correct the input before interpreting results.</p>
          <p v-if="assessment.result">{{ activeDiagnostics.length }} selected-stage diagnostics. No result certifies full compliance.</p>
        </div>
        <p v-if="assessment.contextChanged" class="notice">
          The edited draft context differs from the parent selection. Assessment follows the JSON;
          the rule catalogue and coverage below follow {{ jurisdiction }} / {{ category }} / {{ transaction }}.
        </p>

        <template v-for="group in diagnosticGroups" :key="group.title">
          <details v-if="assessment.result" :open="!group.collapsed" class="diagnostic-group">
            <summary>{{ group.title }} ({{ group.items.length }})</summary>
            <p v-if="!group.items.length" class="help">No diagnostics returned for these stages. This is not legal clearance.</p>
            <ul v-else class="diagnostics">
              <li v-for="(item, index) in group.items" :key="`${item.ruleId}-${item.path}-${index}`">
                <div class="badges"><span>{{ item.severity }}</span><span>{{ item.stage }}</span></div>
                <strong><code>{{ item.ruleId }}</code></strong>
                <p>{{ item.message }}</p>
                <p class="help">Context: <code>{{ item.path || '(draft root)' }}</code></p>
                <template v-if="ruleById.get(item.ruleId)">
                  <p class="help">Authority: {{ ruleById.get(item.ruleId)?.authority }}. Exact rule fact references:</p>
                  <ul class="field-list">
                    <li v-for="field in ruleById.get(item.ruleId)?.fields" :key="field"><code>{{ field }}</code></li>
                  </ul>
                  <p class="help">These fields include applicability inputs and alternative requirements, not a blanket missing-field list. Review the exact when/require conditions below.</p>
                </template>
                <p v-else class="help">Profile diagnostic; no conditional-rule field list is registered.</p>
                <ul v-if="item.sourceIds.length" class="sources">
                  <li v-for="sourceId in item.sourceIds" :key="sourceId">
                    <a v-if="sourceById.has(sourceId)" :href="sourceById.get(sourceId)?.url" target="_blank" rel="noopener noreferrer">{{ sourceId }}: {{ sourceById.get(sourceId)?.label }}</a>
                    <span v-else>{{ sourceId }} (source not registered)</span>
                  </li>
                </ul>
                <p v-else class="help">Source: authoring profile, not a statutory citation.</p>
              </li>
            </ul>
          </details>
        </template>
      </div>
    </div>

    <aside class="notice" :aria-labelledby="`${id}-coverage`">
      <h4 :id="`${id}-coverage`">Visible coverage gaps: {{ jurisdiction }}</h4>
      <div v-for="gap in gaps" :key="gap.jurisdiction">
        <p>{{ gap.note }}</p>
        <p><strong>Outside or only partially covered:</strong> {{ gap.topics.join('; ') }}.</p>
      </div>
    </aside>

    <details class="rule-catalogue">
      <summary>Full selected-jurisdiction rules for these stages ({{ selectedRules.length }})</summary>
      <p class="help">
        Candidate rules are not filtered by category: actual use, scope and transaction facts govern applicability.
        The validator skips false conditions; unknown conditions require review. Checked does not mean passed.
        Missing require means manual review, not automatic satisfaction.
      </p>
      <article v-for="rule in selectedRules" :key="rule.id" class="rule-card">
        <h4><code>{{ rule.id }}</code></h4>
        <div class="badges"><span>{{ rule.stage }}</span><span>{{ rule.authority }}</span><span>{{ rule.scope ?? 'listing' }}</span><span>{{ rule.severity }}</span></div>
        <p>{{ rule.message }}</p>
        <p v-if="rule.note" class="help">{{ rule.note }}</p>
        <p class="help">Effective: {{ rule.effectiveFrom ?? 'no start encoded' }} to {{ rule.effectiveUntil ?? 'no end encoded' }}.</p>
        <p v-if="assessment.result" class="help">
          {{ assessment.result.checkedRuleIds.some(key => key.startsWith(`${rule.id}@`)) ? 'Checked in at least one draft context; inspect diagnostics for unresolved checks.' : 'Not checked in the current draft (false applicability, date, jurisdiction or unavailable context); not a pass.' }}
        </p>
        <p>Exact fact references: <code>{{ rule.fields.join(', ') }}</code></p>
        <details>
          <summary>Applicability and requirement JSON (when / require)</summary>
          <pre>{{ JSON.stringify({ when: rule.when ?? null, require: rule.require ?? null }, null, 2) }}</pre>
        </details>
        <ul class="sources">
          <li v-for="sourceId in rule.sourceIds" :key="sourceId">
            <template v-if="sourceById.has(sourceId)">
              <a :href="sourceById.get(sourceId)?.url" target="_blank" rel="noopener noreferrer">{{ sourceId }}: {{ sourceById.get(sourceId)?.label }}</a>
              <span class="help"> (verified {{ sourceById.get(sourceId)?.verifiedOn }})</span>
            </template>
            <span v-else>{{ sourceId }} (source not registered)</span>
          </li>
        </ul>
      </article>
    </details>
  </section>
</template>

<style scoped>
.publication-requirements { display: grid; gap: 1.25rem; min-width: 0; color: var(--ink); overflow-wrap: anywhere; }
header { display: grid; gap: .6rem; }
.eyebrow { font-size: .75rem; text-transform: uppercase; letter-spacing: .12em; font-weight: 700; }
h4 { margin: 0 0 .6rem; font-family: var(--heading); font-size: 1rem; }
.notice, .status-panel { padding: 1rem; background: var(--soft); border: 1px solid var(--line); border-radius: .5rem; }
.notice p + p { margin-top: .5rem; }
.controls { display: flex; flex-wrap: wrap; align-items: end; gap: .8rem; }
.controls > div { flex: 1 1 12rem; min-width: 0; }
label { display: block; margin-bottom: .4rem; font-weight: 650; }
input, select, textarea { width: 100%; max-width: 100%; min-width: 0; padding: .65rem; border: 1px solid var(--line); border-radius: .3rem; background: var(--paper); color: var(--ink); font: inherit; }
input:focus-visible, select:focus-visible, textarea:focus-visible { outline: 2px solid var(--ink); outline-offset: 3px; }
button { padding: .7rem 1rem; border-radius: .3rem; background: var(--lime); }
.help { font-size: .8rem; }
.checker-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 1.25rem; align-items: start; }
.editor, .results { min-width: 0; }
.results { display: grid; gap: 1rem; }
textarea { display: block; min-height: 32rem; margin-top: .65rem; resize: vertical; font: .78rem/1.6 monospace; white-space: pre-wrap; overflow-wrap: anywhere; }
.error { color: #8a3026; font-size: .85rem; }
dl { margin: 0 0 .65rem; }
dl > div { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .4rem 1rem; border-bottom: 1px solid var(--line); padding: .4rem 0; }
dd { margin: 0; font-weight: 700; }
summary { cursor: pointer; font-weight: 650; padding: .5rem 0; }
.diagnostics, .sources { padding-left: 1.2rem; margin: .6rem 0; }
.diagnostics > li { padding: .8rem 0; border-top: 1px solid var(--line); }
.diagnostics p { margin-top: .4rem; }
.badges, .field-list { display: flex; flex-wrap: wrap; gap: .35rem; padding: 0; margin: .4rem 0; list-style: none; }
.badges span, .field-list li { padding: .15rem .45rem; border: 1px solid var(--line); border-radius: .25rem; font-size: .72rem; background: var(--paper); }
a { text-decoration: underline; text-underline-offset: .15em; }
code { font-size: .85em; overflow-wrap: anywhere; }
pre { max-width: 100%; padding: .8rem; background: var(--soft); white-space: pre-wrap; overflow-wrap: anywhere; font-size: .78rem; }
.rule-catalogue { border-top: 1px solid var(--line); padding-top: .5rem; min-width: 0; }
.rule-card { padding: 1rem 0; border-top: 1px solid var(--line); }
.rule-card > p { margin: .5rem 0; }
@media (max-width: 760px) {
  .checker-grid { grid-template-columns: minmax(0, 1fr); }
  textarea { min-height: 22rem; }
  .controls > div, .controls > button { flex-basis: 100%; width: 100%; }
}
</style>
