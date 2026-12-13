// Structured data (schema.org JSON-LD) for Google's rich results and the
// knowledge panel. Everything here reads from /content/settings.json — see
// CONTENT-GUIDE.md.
import { loadServices, loadSettings } from '../db';
import { directionsUrl, e164, founders, geo, openingHours } from '../db/seoExtras';
import type { Locale } from '../i18n/locale';

export const ORG_ID = '#organization';
export const SITE_ID = '#website';

const abs = (site: URL, path: string) => new URL(path, site).href;
const clean = (s: unknown) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim() : '');

/** The studio itself — referenced by every other node via @id.
 *
 * WARNING: THE TYPE WAS `ArchitecturalService`, WHICH SCHEMA.ORG DOES NOT HAVE
 * (https://schema.org/ArchitecturalService answers 404, checked 2026-12-13), so
 * validators read the node as an unknown type. LocalBusiness is the type that
 * carries the office's address, map, coordinates and opening hours; Organization
 * keeps the logo, founders and social profiles.
 *
 * Every property below is either copied from the panel's settings or derived
 * from them (the E.164 phone, the directions URL, the services). The optional
 * ones (geo, opening hours, founders - db/seoExtras.ts) are left out while the
 * editor has not written them; an undefined value drops out of the JSON. */
export function organizationSchema(site: URL, locale: Locale) {
  const settings = loadSettings();
  const phone = e164(settings.phone);
  const email = clean(settings.email);
  const pin = geo(settings);
  const hours = openingHours(settings);
  const people = founders(settings, locale);
  const services = loadServices()
    .map((s) => ({ name: clean(s.title?.[locale]), description: clean(s.description?.[locale]) }))
    .filter((s) => s.name);
  return {
    '@type': ['Organization', 'LocalBusiness'],
    '@id': abs(site, ORG_ID),
    name: settings.siteName,
    legalName: settings.legalName,
    url: abs(site, locale === 'tr' ? '/' : '/en/'),
    /* The 512 px PNG of the same mark (public/icon-512.png, README "Simgeler"),
       not the SVG: Google's logo guideline asks for a raster picture of at least
       112 px. The size is the file's own - it is generated at 512 x 512. */
    logo: { '@type': 'ImageObject', url: abs(site, '/icon-512.png'), width: 512, height: 512 },
    image: abs(site, settings.seo.ogImage),
    email: email || undefined,
    /* A number not written in international form is printed as written: the
       tag still reads correctly, it just is not E.164. */
    telephone: phone || clean(settings.phone) || undefined,
    contactPoint:
      phone || email
        ? [
            {
              '@type': 'ContactPoint',
              contactType: 'sales',
              telephone: phone || undefined,
              email: email || undefined,
              availableLanguage: ['tr', 'en'],
            },
          ]
        : undefined,
    foundingDate: settings.founded,
    founder: people.length
      ? people.map((p) => ({ '@type': 'Person', name: p.name, jobTitle: p.jobTitle || undefined }))
      : undefined,
    priceRange: settings.seo.priceRange,
    areaServed: settings.seo.areaServed[locale],
    address: {
      '@type': 'PostalAddress',
      streetAddress: settings.address[locale],
      addressLocality: settings.seo.addressLocality,
      addressRegion: settings.seo.addressRegion,
      postalCode: settings.seo.postalCode,
      addressCountry: settings.seo.addressCountry,
    },
    hasMap: directionsUrl(settings.address[locale]) || undefined,
    geo: pin ? { '@type': 'GeoCoordinates', latitude: pin.latitude, longitude: pin.longitude } : undefined,
    openingHours: hours.length ? hours : undefined,
    /* What the studio does, in the words of the services section - the same
       list the visitor reads, not a second keyword list. */
    knowsAbout: services.length ? services.map((s) => s.name) : undefined,
    makesOffer: services.length
      ? services.map((s) => ({
          '@type': 'Offer',
          itemOffered: { '@type': 'Service', name: s.name, description: s.description || undefined },
        }))
      : undefined,
    sameAs: settings.social.map((s) => s.link),
  };
}

export function websiteSchema(site: URL, locale: Locale) {
  const settings = loadSettings();
  return {
    '@type': 'WebSite',
    '@id': abs(site, SITE_ID),
    url: abs(site, '/'),
    name: settings.siteName,
    inLanguage: locale === 'tr' ? 'tr-TR' : 'en-US',
    publisher: { '@id': abs(site, ORG_ID) },
  };
}

/** Trail shown under the result title in Google. `items` are [name, path] pairs. */
export function breadcrumbSchema(site: URL, items: [string, string][]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name,
      item: abs(site, path),
    })),
  };
}

/**
 * JSON for an inline <script> element (S-06, 2026-10-29). The result is written with set:html, so a
 * value typed in the panel — a project or site name ending in `</script><script>…` — closed the element
 * and ran on vonostudio.com, which is the SAME SITE as the panel (erp.vonostudio.com). `<`, `>` and `&`
 * become \u003c / \u003e / \u0026 and the two JavaScript line separators become \u2028 / \u2029: still the
 * same JSON for every parser, never markup.
 */
export function scriptJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/** Wraps the nodes a page contributes into a single @graph document (safe to inline — scriptJson). */
export function graph(site: URL, locale: Locale, nodes: unknown[] = []) {
  return scriptJson({
    '@context': 'https://schema.org',
    '@graph': [organizationSchema(site, locale), websiteSchema(site, locale), ...nodes],
  });
}
