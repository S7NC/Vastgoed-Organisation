<script setup lang="ts">
import { content, locales, type Locale } from "~/data/content";
import { sectionLinks, sectionPath } from "~/data/sections";

const props = defineProps<{ locale: Locale }>();
const route = useRoute();
const labels = {
  nl: {
    home: "Home", specification: "Specificatie", examples: "Voorbeelden", contact: "Contact",
    learn: "Meer weten", chapters: "Specificatiehoofdstukken", navigation: "Hoofdnavigatie", close: "Menu sluiten",
    topics: ["Woningvelden", "Publicatiecontract", "Meertaligheid", "Locatie & media", "Compatibiliteit"],
  },
  en: {
    home: "Home", specification: "Specification", examples: "Examples", contact: "Contact",
    learn: "Learn", chapters: "Specification chapters", navigation: "Main navigation", close: "Close menu",
    topics: ["Property fields", "Publication contract", "Multilingual", "Location & media", "Compatibility"],
  },
  fr: {
    home: "Accueil", specification: "Spécification", examples: "Exemples", contact: "Contact",
    learn: "Comprendre", chapters: "Chapitres de la spécification", navigation: "Navigation principale", close: "Fermer le menu",
    topics: ["Champs du bien", "Contrat de publication", "Multilingue", "Localisation & médias", "Compatibilité"],
  },
  de: {
    home: "Startseite", specification: "Spezifikation", examples: "Beispiele", contact: "Kontakt",
    learn: "Mehr erfahren", chapters: "Spezifikationskapitel", navigation: "Hauptnavigation", close: "Menü schließen",
    topics: ["Immobilienfelder", "Publikationsvertrag", "Mehrsprachigkeit", "Standort & Medien", "Kompatibilität"],
  },
} as const;
const l = computed(() => labels[props.locale]);
const t = computed(() => content[props.locale]);
const home = computed(() => props.locale === "nl" ? "/" : `/${props.locale}`);
const primary = computed(() => [
  { path: home.value, label: l.value.home },
  { path: sectionPath(props.locale, "specification"), label: l.value.specification },
  { path: localizedPath("/examples"), label: l.value.examples },
  { path: localizedPath("/contact"), label: l.value.contact },
]);
const learn = computed(() => sectionLinks(props.locale));
const chapters = computed(() => ["fields", "publication", "multilingual", "location-media", "compatibility"].map((slug, index) => ({
  path: `${sectionPath(props.locale, "specification")}${slug === "fields" ? "" : `/${slug}`}`,
  label: l.value.topics[index],
})));
const ready = ref(false);
const mobileOpen = ref(false);
const languageOpen = ref(false);
const header = ref<HTMLElement>();
const languagePicker = ref<HTMLElement>();
const languageTrigger = ref<HTMLButtonElement>();
const mobileTrigger = ref<HTMLButtonElement>();
const mobilePanel = ref<HTMLElement>();

function localizedPath(path: string, locale = props.locale) {
  return `${locale === "nl" ? "" : `/${locale}`}${path === "/" ? "" : path}` || "/";
}
function languageTarget(locale: Locale) {
  const path = route.path.replace(/^\/(nl|en|fr|de)(?=\/|$)/, "") || "/";
  return { path: localizedPath(path, locale), query: route.query, hash: route.hash };
}
function current(path: string) {
  return route.path.replace(/\/$/, "") === path.replace(/\/$/, "") ? "page" : undefined;
}
function closeAll() {
  header.value?.querySelectorAll<HTMLDetailsElement>("details[open]").forEach(details => { details.open = false; });
  languageOpen.value = false;
  mobileOpen.value = false;
}
function onKeydown(event: KeyboardEvent) {
  if (event.key !== "Escape") return;
  const target = event.target instanceof Element ? event.target : null;
  const details = target?.closest<HTMLDetailsElement>("details[open]");
  const openDetails = header.value?.querySelector<HTMLDetailsElement>("details[open]");
  const trigger = details?.querySelector("summary")
    ?? (languageOpen.value && languagePicker.value?.contains(target) ? languageTrigger.value : undefined)
    ?? (mobileOpen.value && mobilePanel.value?.contains(target) ? mobileTrigger.value : undefined)
    ?? (languageOpen.value ? languageTrigger.value : undefined)
    ?? openDetails?.querySelector("summary")
    ?? (mobileOpen.value ? mobileTrigger.value : undefined);
  if (!trigger) return;
  event.preventDefault();
  closeAll();
  trigger.focus();
}
function onOutsideClick(event: MouseEvent) {
  if (!(event.target instanceof Node)) return;
  const target = event.target;
  header.value?.querySelectorAll<HTMLDetailsElement>("details[open]").forEach(details => {
    if (!details.contains(target)) details.open = false;
  });
  if (!languagePicker.value?.contains(target)) languageOpen.value = false;
  if (!mobilePanel.value?.contains(target) && !mobileTrigger.value?.contains(target)) mobileOpen.value = false;
}
watch(() => route.fullPath, closeAll);
watch(() => props.locale, closeAll);
onMounted(() => {
  ready.value = true;
  document.addEventListener("keydown", onKeydown);
  document.addEventListener("click", onOutsideClick);
});
onBeforeUnmount(() => {
  document.removeEventListener("keydown", onKeydown);
  document.removeEventListener("click", onOutsideClick);
});
</script>

<template>
  <header ref="header" class="site-header shared-header">
    <div class="sh-inner">
      <NuxtLink :to="home" class="sh-brand" aria-label="Vastgoed.org" @click="closeAll"><BrandMark /></NuxtLink>
      <nav class="sh-desktop" :aria-label="l.navigation">
        <template v-for="(item, index) in primary" :key="item.path">
          <details v-if="index === 1" class="sh-disclosure">
            <summary class="sh-learn-trigger">{{ l.learn }}<SiteIcon name="down" /></summary>
            <div class="sh-dropdown">
              <NuxtLink v-for="topic in learn" :key="topic.slug" :to="topic.path" :aria-current="current(topic.path)" @click="closeAll">{{ topic.label }}</NuxtLink>
            </div>
          </details>
          <div v-if="index === 1" class="sh-specification">
            <NuxtLink class="sh-link" :to="item.path" :aria-current="current(item.path)" @click="closeAll">{{ item.label }}</NuxtLink>
            <details class="sh-disclosure sh-chapters">
              <summary class="sh-chapter-trigger" :aria-label="l.chapters"><SiteIcon name="down" /></summary>
              <div class="sh-dropdown">
                <p class="sh-group-label">{{ l.chapters }}</p>
                <NuxtLink v-for="chapter in chapters" :key="chapter.path" :to="chapter.path" :aria-current="current(chapter.path)" @click="closeAll">{{ chapter.label }}</NuxtLink>
              </div>
            </details>
          </div>
          <NuxtLink v-else class="sh-link" :to="item.path" :aria-current="current(item.path)" @click="closeAll">{{ item.label }}</NuxtLink>
        </template>
      </nav>
      <div class="sh-tools">
        <div ref="languagePicker" class="sh-language">
          <button ref="languageTrigger" type="button" class="language-trigger sh-language-trigger" :disabled="!ready" :aria-label="t.nav.language" :aria-expanded="languageOpen" aria-controls="language-options" @click="languageOpen = !languageOpen">
            <SiteIcon name="globe" /><span>{{ locale.toUpperCase() }}</span><SiteIcon name="down" />
          </button>
          <div v-if="languageOpen" id="language-options" class="language-options sh-language-options">
            <NuxtLink v-for="item in locales" :key="item.code" :to="languageTarget(item.code)" :lang="item.code" :hreflang="item.code" :aria-current="locale === item.code ? 'page' : undefined" @click="closeAll">
              {{ item.name }}<SiteIcon v-if="locale === item.code" name="check" />
            </NuxtLink>
          </div>
        </div>
        <a class="sh-cta sh-desktop-cta" href="https://vastgoed.net/">Vastgoed.net<SiteIcon name="diagonal" /></a>
        <button ref="mobileTrigger" type="button" class="mobile-toggle sh-mobile-toggle" :disabled="!ready" :aria-label="mobileOpen ? l.close : t.nav.menu" :aria-expanded="mobileOpen" aria-controls="mobile-navigation" @click="mobileOpen = !mobileOpen">
          <SiteIcon :name="mobileOpen ? 'close' : 'menu'" />
        </button>
      </div>
    </div>
    <div v-show="mobileOpen" id="mobile-navigation" ref="mobilePanel" class="sh-mobile-panel">
      <nav class="sh-mobile-nav" :aria-label="l.navigation">
        <div class="sh-mobile-core">
          <NuxtLink v-for="item in primary" :key="item.path" :to="item.path" :aria-current="current(item.path)" @click="closeAll">{{ item.label }}<SiteIcon name="arrow" /></NuxtLink>
        </div>
        <div class="sh-mobile-group">
          <h2 id="sh-learn-label" class="sh-group-label">{{ l.learn }}</h2>
          <ul aria-labelledby="sh-learn-label">
            <li v-for="item in learn" :key="item.slug"><NuxtLink :to="item.path" :aria-current="current(item.path)" @click="closeAll">{{ item.label }}</NuxtLink></li>
          </ul>
        </div>
        <div class="sh-mobile-group">
          <h2 id="sh-chapters-label" class="sh-group-label">{{ l.chapters }}</h2>
          <ul aria-labelledby="sh-chapters-label">
            <li v-for="item in chapters" :key="item.path"><NuxtLink :to="item.path" :aria-current="current(item.path)" @click="closeAll">{{ item.label }}</NuxtLink></li>
          </ul>
        </div>
      </nav>
      <div class="sh-mobile-destination"><a class="sh-cta" href="https://vastgoed.net/">Vastgoed.net<SiteIcon name="diagonal" /></a></div>
    </div>
  </header>
</template>

<style scoped>
.site-header.shared-header {
  --sh-height: 81px;
  height: var(--sh-height);
  color: var(--ink);
  background: var(--paper);
}
.sh-inner {
  width: min(1664px, calc(100% - 64px));
  height: 100%;
  margin-inline: auto;
  display: flex;
  align-items: center;
  gap: 24px;
}
.sh-brand { display: flex; flex-shrink: 0; }
.sh-brand :deep(.brand) { gap: 9px; font-size: 28px; font-weight: 700; letter-spacing: -.065em; }
.sh-brand :deep(.brand svg) { width: 30px; height: 34px; }
.sh-brand :deep(.brand-suffix) { font-weight: 400; }
.sh-desktop, .sh-tools, .sh-specification { display: flex; align-items: center; }
.sh-desktop { margin-left: auto; gap: clamp(8px, 1.1vw, 20px); }
.sh-tools { gap: 16px; }
.sh-link, .sh-learn-trigger, .sh-chapter-trigger, .sh-language-trigger, .sh-cta {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
}
.sh-link { padding-inline: 5px; }
.sh-desktop .sh-link, .sh-learn-trigger { font-size: 12px; line-height: 1.6; }
.sh-link[aria-current="page"] { box-shadow: inset 0 -3px var(--ink); }
.sh-link:hover, .sh-learn-trigger:hover, .sh-chapter-trigger:hover { background: var(--soft); }
.sh-disclosure, .sh-language { position: relative; }
.sh-learn-trigger, .sh-chapter-trigger { list-style: none; cursor: pointer; border-radius: 4px; }
.sh-learn-trigger::-webkit-details-marker, .sh-chapter-trigger::-webkit-details-marker { display: none; }
.sh-learn-trigger { gap: 8px; padding-inline: 10px; }
.sh-chapter-trigger { width: 44px; }
.sh-disclosure[open] > summary { background: var(--lime); }
.sh-disclosure[open] > summary :deep(.icon) { transform: rotate(180deg); }
.sh-dropdown {
  position: absolute;
  top: calc(100% + 10px);
  right: 0;
  z-index: 2;
  width: 310px;
  max-width: calc(100vw - 40px);
  max-height: calc(100dvh - var(--sh-height) - 24px);
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 8px;
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: 8px;
  box-shadow: 0 16px 40px #22392e1a;
}
.sh-dropdown a, .sh-language-options a, .sh-mobile-nav a {
  display: flex;
  align-items: center;
  min-height: 44px;
  padding: 10px 12px;
  border-radius: 4px;
  font-size: 14px;
  line-height: 1.5;
}
.sh-dropdown a:hover, .sh-language-options a:hover, .sh-mobile-nav a:hover { background: var(--soft); }
.sh-dropdown a[aria-current="page"], .sh-language-options a[aria-current="page"], .sh-mobile-nav a[aria-current="page"] { background: var(--lime); }
.sh-group-label { padding: 10px 12px; color: var(--muted); font: 600 12px/1.5 var(--font); }
.sh-language-trigger { gap: 7px; padding: 0 6px; background: transparent; }
.sh-language-options { top: calc(100% + 10px); z-index: 3; }
.shared-header :deep(.icon) { width: 18px; height: 18px; }
.sh-cta { gap: 12px; padding: 9px 14px; border: 1px solid var(--ink); border-radius: 4px; }
.sh-cta:hover { background: var(--lime); }
.mobile-toggle.sh-mobile-toggle { display: none; width: 44px; height: 44px; padding: 10px; background: transparent; }
.sh-mobile-panel { display: none; }
@media (max-width: 1100px) {
  .sh-desktop { display: none; }
  .sh-tools { margin-left: auto; }
  .mobile-toggle.sh-mobile-toggle { display: grid; place-items: center; }
  .sh-mobile-panel {
    display: block;
    position: absolute;
    top: 100%;
    inset-inline: 0;
    max-height: calc(100vh - var(--sh-height));
    max-height: calc(100dvh - var(--sh-height));
    overflow-y: auto;
    overscroll-behavior: contain;
    background: var(--paper);
    border-bottom: 1px solid var(--line);
    box-shadow: 0 20px 30px #22392e14;
    padding: 16px max(32px, calc((100% - 1664px) / 2)) max(24px, env(safe-area-inset-bottom));
  }
  .sh-mobile-nav { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; }
  .sh-mobile-core a { justify-content: space-between; font-weight: 600; }
  .sh-mobile-group ul { list-style: none; margin: 0; padding: 0; }
  .sh-mobile-destination { margin-top: 20px; padding-top: 20px; border-top: 1px solid var(--line); }
  .sh-mobile-destination .sh-cta { width: fit-content; background: var(--lime); }
}
@media (max-width: 600px) {
  .sh-inner { width: calc(100% - 32px); gap: 12px; }
  .sh-brand :deep(.brand) { font-size: 25px; }
  .sh-tools { gap: 4px; }
  .sh-desktop-cta { display: none; }
  .sh-mobile-nav { grid-template-columns: 1fr; gap: 16px; }
  .sh-mobile-group { border-top: 1px solid var(--line); padding-top: 10px; }
  .sh-language-trigger { gap: 5px; }
  .sh-mobile-panel { padding-inline: 16px; }
}
@media (max-width: 390px) {
  .sh-brand :deep(.brand) { font-size: 23px; }
}
</style>
