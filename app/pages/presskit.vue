<script setup lang="ts">
import { content, locales } from "~/data/content";

definePageMeta({ path: "/:locale(nl|en|fr|de)?/presskit" });

const route = useRoute();
const locale = computed(() =>
  locales.find((item) => item.code === route.params.locale)?.code ?? "nl",
);
const t = computed(() => content[locale.value]);
const homePath = computed(() => locale.value === "nl" ? "/" : `/${locale.value}`);
const presskitPath = (code: string) => code === "nl" ? "/presskit" : `/${code}/presskit`;
const copy = {
  nl: {
    label: "Perskit",
    title: "Vastgoed, open voor iedereen.",
    description: "De missie en officiële logo's van Vastgoed.org voor pers en publicaties.",
    mission: "Vastgoed.org legt de standaarden voor open vastgoedinformatie uit. Herbruikbare, ondertekende advertentiegegevens maken het mogelijk om dezelfde bron te delen met compatibele websites en toepassingen, terwijl uitgevers de regie over hun publicaties behouden.",
    logos: "Eén identiteit. Twee varianten.",
    logoNote: "Het Vastgoed.org-logo herken je aan de omlijnde ruit.",
    dark: "Donkere inkt",
    light: "Lichte inkt",
    darkBackground: "Voor lichte achtergronden",
    lightBackground: "Voor donkere achtergronden",
    darkAlt: "Vastgoed.org-logo met omlijnde ruit in donkere inkt op een lichte achtergrond",
    lightAlt: "Vastgoed.org-logo met omlijnde ruit in lichte inkt op een donkere achtergrond",
    darkDownload: "Download logo in donkere inkt (SVG)",
    lightDownload: "Download logo in lichte inkt (SVG)",
    usage: "Gebruik het volledige ontwerp",
    usageNote: "Gebruik de volledige tekening, inclusief de omlijnde ruit en het woordmerk. Niet bijsnijden, herkleuren of uitrekken. Kies donkere inkt op een lichte achtergrond en lichte inkt op een donkere achtergrond.",
  },
  en: {
    label: "Press Kit",
    title: "Property information, open to everyone.",
    description: "The mission and official Vastgoed.org logos for press and publications.",
    mission: "Vastgoed.org explains the standards for open property information. Reusable, signed listing data lets compatible websites and applications share the same source, while publishers retain control of their publications.",
    logos: "One identity. Two variants.",
    logoNote: "The outlined diamond identifies the Vastgoed.org logo.",
    dark: "Dark ink",
    light: "Light ink",
    darkBackground: "For light backgrounds",
    lightBackground: "For dark backgrounds",
    darkAlt: "Vastgoed.org logo with an outlined diamond in dark ink on a light background",
    lightAlt: "Vastgoed.org logo with an outlined diamond in light ink on a dark background",
    darkDownload: "Download dark-ink logo (SVG)",
    lightDownload: "Download light-ink logo (SVG)",
    usage: "Use the complete drawing",
    usageNote: "Use the complete drawing, including the outlined diamond and wordmark. Do not crop, recolor or stretch it. Choose dark ink on a light background and light ink on a dark background.",
  },
  fr: {
    label: "Kit de presse",
    title: "L'information immobilière, ouverte à tous.",
    description: "La mission et les logos officiels de Vastgoed.org pour la presse et les publications.",
    mission: "Vastgoed.org explique les standards de l'information immobilière ouverte. Des données d'annonces signées et réutilisables permettent aux sites et applications compatibles de partager une même source, tandis que les éditeurs gardent le contrôle de leurs publications.",
    logos: "Une identité. Deux variantes.",
    logoNote: "Le losange en contour distingue le logo Vastgoed.org.",
    dark: "Encre foncée",
    light: "Encre claire",
    darkBackground: "Pour les fonds clairs",
    lightBackground: "Pour les fonds sombres",
    darkAlt: "Logo Vastgoed.org avec un losange en contour, en encre foncée sur fond clair",
    lightAlt: "Logo Vastgoed.org avec un losange en contour, en encre claire sur fond sombre",
    darkDownload: "Télécharger le logo en encre foncée (SVG)",
    lightDownload: "Télécharger le logo en encre claire (SVG)",
    usage: "Utiliser le dessin complet",
    usageNote: "Utilisez le dessin complet, avec le losange en contour et le nom. Ne le recadrez pas, ne changez pas ses couleurs et ne le déformez pas. Choisissez l'encre foncée sur fond clair et l'encre claire sur fond sombre.",
  },
  de: {
    label: "Pressekit",
    title: "Immobilieninformationen, offen für alle.",
    description: "Die Mission und offiziellen Logos von Vastgoed.org für Presse und Publikationen.",
    mission: "Vastgoed.org erklärt die Standards für offene Immobilieninformationen. Wiederverwendbare, signierte Inseratsdaten ermöglichen kompatiblen Websites und Anwendungen, dieselbe Quelle zu nutzen. Dabei behalten Herausgeber die Kontrolle über ihre Veröffentlichungen.",
    logos: "Eine Identität. Zwei Varianten.",
    logoNote: "Die umrandete Raute kennzeichnet das Vastgoed.org-Logo.",
    dark: "Dunkle Tinte",
    light: "Helle Tinte",
    darkBackground: "Für helle Hintergründe",
    lightBackground: "Für dunkle Hintergründe",
    darkAlt: "Vastgoed.org-Logo mit umrandeter Raute in dunkler Tinte auf hellem Hintergrund",
    lightAlt: "Vastgoed.org-Logo mit umrandeter Raute in heller Tinte auf dunklem Hintergrund",
    darkDownload: "Logo in dunkler Tinte herunterladen (SVG)",
    lightDownload: "Logo in heller Tinte herunterladen (SVG)",
    usage: "Die vollständige Zeichnung verwenden",
    usageNote: "Verwenden Sie die vollständige Zeichnung einschließlich der umrandeten Raute und der Wortmarke. Nicht zuschneiden, umfärben oder verzerren. Wählen Sie dunkle Tinte auf hellem Hintergrund und helle Tinte auf dunklem Hintergrund.",
  },
};
const c = computed(() => copy[locale.value]);

useHead(() => ({
  htmlAttrs: { lang: locale.value },
  title: `${c.value.label} | Vastgoed.org`,
  link: [
    { rel: "canonical", href: `https://vastgoed.org${presskitPath(locale.value)}` },
    ...locales.map((item) => ({
      rel: "alternate" as const,
      type: "text/html",
      hreflang: item.code,
      href: `https://vastgoed.org${presskitPath(item.code)}`,
    })),
    { rel: "alternate", type: "text/html", hreflang: "x-default", href: "https://vastgoed.org/presskit" },
  ],
}));
useSeoMeta({
  description: () => c.value.description,
  ogTitle: () => `${c.value.label} | Vastgoed.org`,
  ogDescription: () => c.value.description,
  ogType: "website",
  ogUrl: () => `https://vastgoed.org${presskitPath(locale.value)}`,
});
</script>

<template>
  <div class="presskit-page">
    <a class="skip-link" href="#content">{{ t.nav.skip }}</a>
    <SiteHeader :locale="locale" />

    <main id="content" class="container presskit-content">
      <NuxtLink :to="homePath" class="text-link presskit-back">{{ t.contact.back }}<SiteIcon name="arrow" /></NuxtLink>
      <header class="presskit-intro">
        <p class="eyebrow"><span class="status-dot" />{{ c.label }}</p>
        <h1>{{ c.title }}</h1>
        <p class="presskit-mission">{{ c.mission }}</p>
      </header>

      <section aria-labelledby="logos-title" class="presskit-logos">
        <div class="presskit-heading">
          <h2 id="logos-title">{{ c.logos }}</h2>
          <p>{{ c.logoNote }}</p>
        </div>
        <div class="logo-grid">
          <figure class="logo-card">
            <div class="logo-preview logo-preview-light">
              <img src="/copperplate/vastgoed-org-dark-ink.svg" width="1580" height="544" :alt="c.darkAlt" />
            </div>
            <figcaption>
              <div><h3>{{ c.dark }}</h3><p>{{ c.darkBackground }}</p></div>
              <a class="text-link" href="/copperplate/vastgoed-org-dark-ink.svg" download="vastgoed-org-dark-ink.svg">{{ c.darkDownload }}<SiteIcon name="down" /></a>
            </figcaption>
          </figure>
          <figure class="logo-card">
            <div class="logo-preview logo-preview-dark">
              <img src="/copperplate/vastgoed-org-light-ink.svg" width="1580" height="544" :alt="c.lightAlt" />
            </div>
            <figcaption>
              <div><h3>{{ c.light }}</h3><p>{{ c.lightBackground }}</p></div>
              <a class="text-link" href="/copperplate/vastgoed-org-light-ink.svg" download="vastgoed-org-light-ink.svg">{{ c.lightDownload }}<SiteIcon name="down" /></a>
            </figcaption>
          </figure>
        </div>
      </section>

      <aside class="usage-note" aria-labelledby="usage-title">
        <h2 id="usage-title">{{ c.usage }}</h2>
        <p>{{ c.usageNote }}</p>
      </aside>
    </main>

    <footer class="container site-footer">
      <div class="presskit-contact">
        <NuxtLink class="text-link" :to="`${homePath === '/' ? '' : homePath}/contact`">{{ t.contact.label }}<SiteIcon name="arrow" /></NuxtLink>
        <a class="text-link" href="mailto:info@vastgoed.org">info@vastgoed.org<SiteIcon name="diagonal" /></a>
      </div>
      <div class="footer-bottom">
        <span>© {{ new Date().getFullYear() }} Vastgoed.org</span>
        <div>
          <NuxtLink
            v-for="item in locales"
            :key="item.code"
            :to="presskitPath(item.code)"
            :lang="item.code"
            :hreflang="item.code"
            :aria-current="locale === item.code ? 'page' : undefined"
          >{{ item.code.toUpperCase() }}</NuxtLink>
        </div>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.presskit-page { min-height: 100svh; }
.presskit-content { padding-block: clamp(48px, 8vw, 104px); }
.presskit-back { margin-bottom: 48px; }
.presskit-intro { max-width: 850px; }
h1 {
  font-size: clamp(40px, 6vw, 76px);
  line-height: 1.12;
  letter-spacing: -2px;
  text-wrap: balance;
  overflow-wrap: anywhere;
}
.presskit-mission { margin-top: 28px; max-width: 740px; font-size: clamp(17px, 2vw, 20px); }
.presskit-logos { margin-top: clamp(56px, 8vw, 96px); }
.presskit-heading { margin-bottom: 28px; }
.presskit-heading p { margin-top: 12px; }
.logo-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; }
.logo-card { min-width: 0; border: 1px solid var(--line); border-radius: 6px; overflow: hidden; }
.logo-preview { padding: clamp(24px, 4vw, 56px); min-height: 240px; display: flex; align-items: center; }
.logo-preview-light { background: #fff; }
.logo-preview-dark { background: #172d24; }
.logo-preview img { width: 100%; height: auto; object-fit: contain; }
figcaption { padding: 24px; display: grid; gap: 24px; }
figcaption p { font-size: 14px; margin-top: 4px; }
figcaption a { justify-self: start; }
.usage-note { margin-top: 40px; padding-top: 32px; border-top: 1px solid var(--line); display: grid; grid-template-columns: 1fr 1.3fr; gap: 32px; }
.usage-note h2 { font-size: 28px; letter-spacing: -0.8px; }
.presskit-contact { display: flex; flex-wrap: wrap; gap: 24px; padding-bottom: 32px; }
@media (max-width: 760px) {
  .logo-grid, .usage-note { grid-template-columns: 1fr; }
  .usage-note { gap: 16px; }
  .logo-preview { min-height: 200px; }
  figcaption { padding: 20px; }
  figcaption a { font-size: 12px; gap: 12px; }
}
</style>
