<script setup lang="ts">
import { content, locales, type Locale } from "~/data/content";
import { sectionLinks, sectionPath } from "~/data/sections";

const props = defineProps<{ locale?: Locale }>();
const route = useRoute();
const locale = computed(() => props.locale ?? locales.find((item) => item.code === route.params.locale)?.code ?? "nl");
const t = computed(() => content[locale.value]);
const links = computed(() => sectionLinks(locale.value));
</script>

<template>
  <section class="section container section-directory" aria-labelledby="directory-title">
    <p class="eyebrow">{{ t.hero.eyebrow }}</p>
    <h2 id="directory-title">{{ t.footer.description }}</h2>
    <nav class="directory-grid" :aria-label="t.nav.menu">
      <NuxtLink v-for="(item, index) in links" :key="item.slug" :to="item.path" class="directory-card">
        <span class="eyebrow"><span class="section-number">0{{ index + 1 }}</span>{{ item.label }}</span>
        <p>{{ item.description }}</p>
        <SiteIcon name="arrow" />
      </NuxtLink>
      <NuxtLink :to="sectionPath(locale, 'specification')" class="directory-card specification-card">
        <span class="eyebrow">{{ t.footer.standard }}</span>
        <p lang="en">Technical specification: event structure, validation and implementation guidance. Technical documentation is in English; the language selector changes the UI locale.</p>
        <SiteIcon name="arrow" />
      </NuxtLink>
    </nav>
  </section>
</template>

<style scoped>
.directory-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin-top: 36px; }
.directory-card { display: flex; flex-direction: column; align-items: flex-start; gap: 18px; padding: 28px; border: 1px solid var(--line); border-radius: 6px; transition: background .2s; }
.directory-card:hover { background: var(--soft); }
.directory-card .eyebrow { margin-bottom: 0; }
.directory-card > .icon { margin-top: auto; }
.specification-card { background: var(--soft); }
@media (max-width: 760px) { .directory-grid { grid-template-columns: minmax(0, 1fr); } .directory-card { padding: 22px; } }
</style>
