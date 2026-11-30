<script setup lang="ts">
import { content, locales } from "~/data/content";
import { sections, sectionContent, sectionLinks, sectionPath, type SectionSlug } from "~/data/sections";

definePageMeta({ path: "/:locale(nl|en|fr|de)?/:section(how-it-works|keys|agents|buyers|open-data|developers|questions)" });

const route = useRoute();
const locale = computed(() => locales.find((item) => item.code === route.params.locale)?.code ?? "nl");
const slug = computed(() => String(route.params.section) as SectionSlug);
if (!sections.some((section) => section.slug === slug.value)) {
  throw createError({ statusCode: 404, statusMessage: "Page not found" });
}
const t = computed(() => content[locale.value]);
const page = computed(() => sectionContent(locale.value, slug.value));
const links = computed(() => sectionLinks(locale.value));
const homePath = computed(() => locale.value === "nl" ? "/" : `/${locale.value}`);
const title = computed(() => `${page.value.title}${page.value.accent ? ` ${page.value.accent}` : ""} | Vastgoed.org`);
const canonical = computed(() => `https://vastgoed.org${sectionPath(locale.value, slug.value)}`);
const requestCode = '["REQ", "vastgoed", { "kinds": [30402], "limit": 20 }]';

useHead(() => ({
  htmlAttrs: { lang: locale.value },
  title: title.value,
  link: [
    { rel: "canonical", href: canonical.value },
    ...locales.map((item) => ({
      rel: "alternate" as const, type: "text/html", hreflang: item.code,
      href: `https://vastgoed.org${sectionPath(item.code, slug.value)}`,
    })),
    { rel: "alternate", type: "text/html", hreflang: "x-default", href: `https://vastgoed.org${sectionPath("nl", slug.value)}` },
  ],
}));
useSeoMeta({
  description: () => page.value.description,
  ogTitle: () => title.value,
  ogDescription: () => page.value.description,
  ogType: "article",
  ogUrl: () => canonical.value,
});
</script>

<template>
  <div id="top" class="learn-page">
    <a class="skip-link" href="#content">{{ t.nav.skip }}</a>
    <header class="site-header">
      <div class="container header-inner">
        <NuxtLink :to="homePath" aria-label="Vastgoed.org" class="brand-link"><BrandMark /></NuxtLink>
        <NuxtLink :to="homePath" class="text-link home-link">{{ t.contact.back }}<SiteIcon name="arrow" /></NuxtLink>
      </div>
    </header>

    <div class="container learn-layout">
      <aside class="learn-sidebar">
        <nav :aria-label="t.nav.menu" class="section-navigation">
          <NuxtLink v-for="item in links" :key="item.slug" :to="item.path" :aria-current="slug === item.slug ? 'page' : undefined">{{ item.label }}<SiteIcon name="arrow" /></NuxtLink>
          <NuxtLink :to="sectionPath(locale, 'specification')">{{ t.footer.standard }}<SiteIcon name="code" /></NuxtLink>
        </nav>
        <nav class="locale-navigation" :aria-label="t.nav.language">
          <NuxtLink v-for="item in locales" :key="item.code" :to="sectionPath(item.code, slug)" :lang="item.code" :hreflang="item.code" :aria-current="locale === item.code ? 'page' : undefined">{{ item.name }}</NuxtLink>
        </nav>
      </aside>

      <main id="content" class="learn-content">
        <article>
          <header class="learn-heading">
            <p class="eyebrow"><span class="status-dot" />{{ page.label }}</p>
            <h1>{{ page.title }}<template v-if="page.accent"><br /><span class="muted-heading">{{ page.accent }}</span></template></h1>
            <p class="hero-description">{{ page.description }}</p>
          </header>

          <section v-if="slug === 'developers'" class="technical-reference" aria-labelledby="reference-title">
            <h2 id="reference-title">{{ t.footer.standard }}</h2>
            <p lang="en">Read the separate technical reference for event structure, validation rules and implementation guidance. Technical documentation is in English; switching language preserves the UI locale.</p>
            <NuxtLink :to="sectionPath(locale, 'specification')" class="button button-dark"><span lang="en">Technical specification</span><SiteIcon name="arrow" /></NuxtLink>
          </section>

          <section v-if="page.steps.length" class="workflow" aria-labelledby="workflow-title">
            <h2 id="workflow-title">{{ slug === 'buyers' ? t.buyers.eyebrow : t.cta.eyebrow }}</h2>
            <ol class="workflow-list">
              <li v-for="(step, index) in page.steps" :key="step.title">
                <span class="section-number" aria-hidden="true">0{{ index + 1 }}</span>
                <div><h3>{{ step.title }}</h3><p>{{ step.description }}</p></div>
              </li>
            </ol>
          </section>

          <section v-if="slug === 'developers'" class="implementation" aria-labelledby="implementation-title">
            <h2 id="implementation-title" lang="en">Read, verify, then display</h2>
            <ol lang="en">
              <li>Connect to a compatible relay using WebSocket. Send a NIP-01 subscription for kind 30402; relay access and retention policies still apply.</li>
              <li>Verify the event ID and signature before accepting an event. Validate listing fields rather than trusting a valid signature to prove the property's details or the publisher's authority.</li>
              <li>Group versions by kind, public key and d-tag. Select the newest valid version, and handle later updates without creating duplicate listings.</li>
              <li>Display the source and update time. Handle unavailable images and connection failures, and do not present cached prices as guaranteed current offers.</li>
            </ol>
            <h3>{{ t.developers.request }}</h3>
            <pre><code>{{ requestCode }}</code></pre>
            <p lang="en">This is a request example, not a live connection or a signed listing. A subscription can keep receiving matching events after its initial results.</p>
            <div class="protocol-links">
              <a href="https://github.com/nostr-protocol/nips/blob/master/01.md">{{ t.developers.protocol }}<SiteIcon name="diagonal" /></a>
              <a href="https://github.com/nostr-protocol/nips/blob/master/99.md">{{ t.developers.format }}<SiteIcon name="diagonal" /></a>
            </div>
          </section>

          <aside v-if="slug !== 'questions'" class="learn-warning"><SiteIcon name="lock" /><p>{{ page.warning }}</p></aside>

          <section class="related-questions" aria-labelledby="questions-title">
            <p class="eyebrow">{{ t.faq.eyebrow }}</p>
            <h2 id="questions-title">{{ t.faq.title }}</h2>
            <div class="questions">
              <details v-for="item in page.questions" :key="`${slug}-${item.q}`" class="question" :open="slug === 'questions'">
                <summary>{{ item.q }}<SiteIcon name="plus" /></summary>
                <p>{{ item.a }}</p>
              </details>
            </div>
          </section>

          <NuxtLink v-if="slug === 'buyers'" :to="`${homePath === '/' ? '' : homePath}/#agents`" class="text-link">{{ t.buyers.link }}<SiteIcon name="arrow" /></NuxtLink>
          <NuxtLink v-if="slug === 'agents'" :to="`${homePath}#agents`" class="text-link">{{ t.agents.try }}<SiteIcon name="arrow" /></NuxtLink>
          <NuxtLink :to="`${homePath === '/' ? '' : homePath}/contact`" class="text-link contact-link">{{ t.contact.label }}<SiteIcon name="arrow" /></NuxtLink>
        </article>
      </main>
    </div>

    <footer class="container site-footer">
      <div class="footer-bottom"><span>© {{ new Date().getFullYear() }} Vastgoed.org</span><span>{{ t.footer.credit }}</span><a href="#top">{{ t.footer.top }}</a></div>
    </footer>
  </div>
</template>

<style scoped>
.learn-layout { display: grid; grid-template-columns: 240px minmax(0, 1fr); gap: clamp(32px, 6vw, 88px); padding-block: 64px 96px; align-items: start; }
.learn-sidebar { position: sticky; top: 112px; }
.section-navigation { display: grid; border-top: 1px solid var(--line); }
.section-navigation a { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 13px 10px; border-bottom: 1px solid var(--line); font-size: 13px; }
.section-navigation a:hover, .section-navigation a[aria-current] { background: var(--soft); }
.section-navigation a[aria-current] { font-weight: 700; border-left: 3px solid var(--ink); }
.section-navigation .icon { width: 16px; height: 16px; }
.locale-navigation { display: flex; flex-wrap: wrap; gap: 8px 16px; margin-top: 24px; font-size: 12px; }
.locale-navigation a[aria-current] { text-decoration: underline; text-underline-offset: 5px; font-weight: 700; }
.learn-content { min-width: 0; max-width: 830px; }
h1 { font-size: clamp(36px, 4.5vw, 64px); line-height: 1.12; letter-spacing: -1.8px; overflow-wrap: anywhere; }
.learn-heading .hero-description { max-width: none; margin-top: 28px; }
.workflow, .implementation, .related-questions { margin-top: 56px; }
.workflow h2, .implementation h2, .related-questions h2, .technical-reference h2 { font-size: clamp(25px, 3vw, 34px); letter-spacing: -1px; }
.workflow-list { list-style: none; padding: 0; margin: 28px 0 0; }
.workflow-list li { display: flex; gap: 20px; padding-block: 24px; border-top: 1px solid var(--line); }
.workflow-list .section-number { flex-shrink: 0; margin-top: 3px; }
.workflow-list p { margin-top: 10px; }
.learn-warning { display: flex; align-items: flex-start; gap: 16px; background: var(--soft); border-left: 3px solid #87927b; padding: 24px; margin-top: 32px; }
.learn-warning p { color: var(--ink); font-size: 13px; }
.technical-reference { padding: 28px; margin-top: 36px; background: var(--lime); border-radius: 6px; }
.technical-reference p { color: var(--ink); margin-block: 16px 24px; }
.implementation li { margin-block: 14px; color: var(--muted); }
.implementation ol { padding-left: 24px; }
.implementation h3 { margin-top: 28px; }
pre { overflow-x: auto; padding: 22px; color: var(--paper); background: var(--ink); border-radius: 6px; font-size: 13px; }
.protocol-links { display: flex; flex-wrap: wrap; gap: 20px; margin-top: 24px; }
.protocol-links a { display: inline-flex; gap: 8px; align-items: center; text-decoration: underline; text-underline-offset: 4px; }
.related-questions .questions { margin-block: 28px 36px; }
.contact-link { margin-top: 24px; }
@media (max-width: 900px) { .learn-layout { grid-template-columns: 190px minmax(0, 1fr); gap: 28px; } }
@media (max-width: 760px) {
  .learn-layout { display: flex; flex-direction: column; padding-block: 28px 64px; gap: 40px; }
  .learn-sidebar { position: static; width: 100%; }
  .section-navigation { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 12px; }
  .section-navigation a { font-size: 12px; padding-inline: 6px; }
  .home-link { max-width: 130px; font-size: 11px; gap: 8px; }
  .learn-warning, .technical-reference { padding: 20px; }
  .workflow-list li { gap: 12px; }
}
</style>
