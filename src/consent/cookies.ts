/* ================================================================
   COOKIES AND STORAGE THIS SITE ACTUALLY USES - the policy table is built
   from this list, and the consent script reads its keys.

   WARNING: THIS IS AN INVENTORY OF THE CODE, NOT COPY. It was taken by reading
   the site (2026-09-13; re-checked 2026-10-02 when the cookieless server-side visit
   counter was added — analytics/counter.ts: it sets NOTHING in the browser, so this
   list did not change): no analytics script, no advertising, fonts and videos served
   from our own server. What touches the visitor's browser is exactly:
     - the consent choice itself (local storage, first party);
     - the preview session cookie - only for the editor looking at an
       unpublished draft (middleware.ts), never for a visitor;
     - Google Maps in the contact section, which sets GOOGLE's cookies.
   Add a row here in the same change that adds a cookie, a tracker or an embed.

   ERP §5.496 (2026-12-12): the editor may now turn on analytics and advertising
   tags from the panel (db/tracking.ts). Their rows carry `tracker` and the
   policy table shows a row ONLY while that tag is configured - the list stays a
   statement of what this site can set today, not of what it might.
   The prose around the table is editable in the panel; the table is not,
   because a table that disagrees with the code is a false statement.

   WARNING: THIRD-PARTY NAMES ARE EXAMPLES AND SAY SO. Google decides which
   cookies its map sets and changes them; the row names the common ones, says
   "for example", and links to Google's own list rather than claiming to be it.
   ================================================================ */

import type { Locale } from '../i18n/locale';
import type { TrackerKey } from '../db/tracking';

/** Bumped when the list of optional cookies changes: every visitor is asked again. */
export const CONSENT_VERSION = 1;
/** Where the choice is kept (local storage). */
export const CONSENT_KEY = 'vono-cerez';
/** A choice older than this is asked again. */
export const CONSENT_MAX_DAYS = 365;

export type CookieCategory = 'necessary' | 'external' | 'analytics' | 'marketing';

export interface CookieRow {
  name: string;
  provider: string;
  category: CookieCategory;
  purpose: Record<Locale, string>;
  duration: Record<Locale, string>;
  /** The provider's own page about its cookies. */
  more?: string;
  /** Listed only while this tag is configured (db/tracking.ts). */
  tracker?: TrackerKey;
}

export const COOKIES: CookieRow[] = [
  {
    name: CONSENT_KEY,
    provider: 'vonostudio.com',
    category: 'necessary',
    purpose: {
      tr: 'Çerez tercihinizi (kabul ya da ret) hatırlar; tarayıcınızın yerel depolamasında durur, sunucuya gönderilmez.',
      en: 'Remembers your cookie choice (accept or reject); kept in your browser’s local storage and never sent to our server.',
    },
    duration: { tr: `${CONSENT_MAX_DAYS / 30 | 0} ay`, en: `${CONSENT_MAX_DAYS / 30 | 0} months` },
  },
  {
    name: 'vono_onizleme',
    provider: 'vonostudio.com',
    category: 'necessary',
    purpose: {
      tr: 'Yalnızca site yöneticisi yayınlanmamış taslağı önizlerken oluşur; ziyaretçilerin tarayıcısına yerleştirilmez.',
      en: 'Set only while the site’s editor previews an unpublished draft; never placed in a visitor’s browser.',
    },
    duration: { tr: 'Oturum (tarayıcı kapanınca silinir)', en: 'Session (deleted when the browser closes)' },
  },
  {
    name: 'NID, AEC, SOCS …',
    provider: 'Google (google.com)',
    category: 'external',
    purpose: {
      tr: 'İletişim bölümündeki haritayı gösterir. Harita Google tarafından sunulur ve Google kendi çerezlerini (örneğin bu adlarla) yerleştirir. Yalnızca izin verirseniz yüklenir.',
      en: 'Shows the map in the contact section. The map is served by Google, which sets its own cookies (for example under these names). It loads only with your permission.',
    },
    duration: { tr: '6–13 ay (Google belirler)', en: '6–13 months (set by Google)' },
    more: 'https://policies.google.com/technologies/cookies',
  },
  /* ---- tags the editor can turn on (ERP §5.496) ----
     WARNING: LIFETIMES ARE THE PROVIDER'S, QUOTED FROM ITS OWN PAGE (read
     2026-12-12): Google says _ga lasts 2 years; LinkedIn's table gives 24 hours to
     1 year; Meta's and Pinterest's pages give no per-cookie figure, so the row
     says the provider decides rather than inventing one. */
  {
    name: '_ga, _ga_…',
    provider: 'Google Analytics (vonostudio.com)',
    category: 'analytics',
    tracker: 'ga4',
    purpose: {
      tr: 'Ziyaret istatistiği: hangi sayfaların görüldüğünü ve ziyaretlerin nereden geldiğini, tarayıcınızı rastgele bir kimlik numarasıyla ayırt ederek sayar. Yalnızca izin verirseniz yüklenir; ölçüm verisi Google’a (yurt dışına) gönderilir.',
      en: 'Visit statistics: counts which pages are viewed and where visits come from, telling your browser apart by a random ID. It loads only with your permission; the measurement data is sent to Google (outside Turkey).',
    },
    duration: { tr: '2 yıl (Google belirler)', en: '2 years (set by Google)' },
    more: 'https://policies.google.com/technologies/cookies',
  },
  {
    name: '—',
    provider: 'Google Tag Manager',
    category: 'analytics',
    tracker: 'gtm',
    purpose: {
      tr: 'Sitenin ölçüm etiketlerini yükleyen Google aracıdır; kendisi çerez yerleştirmez. İçinden yüklenen etiketler kendi çerezlerini yerleştirebilir. Yalnızca izin verirseniz yüklenir.',
      en: 'Google’s tool that loads the site’s measurement tags; it sets no cookie itself. The tags it loads may set their own. It loads only with your permission.',
    },
    duration: { tr: '—', en: '—' },
    more: 'https://policies.google.com/technologies/cookies',
  },
  {
    name: '_fbp …',
    provider: 'Meta (facebook.com)',
    category: 'marketing',
    tracker: 'meta',
    purpose: {
      tr: 'Meta Pikseli: Meta’daki (Facebook, Instagram) reklamların siteye kaç ziyaret getirdiğini ölçer; tarayıcınızı bir kimlikle tanır. Yalnızca izin verirseniz yüklenir.',
      en: 'Meta Pixel: measures how many visits ads on Meta (Facebook, Instagram) bring to the site; recognises your browser by an ID. It loads only with your permission.',
    },
    duration: { tr: 'Meta belirler', en: 'Set by Meta' },
    more: 'https://www.facebook.com/privacy/policies/cookies/',
  },
  {
    name: '_pin_unauth, _epik …',
    provider: 'Pinterest (pinterest.com)',
    category: 'marketing',
    tracker: 'pinterest',
    purpose: {
      tr: 'Pinterest etiketi: Pinterest’teki reklam ve gönderilerin siteye getirdiği ziyaretleri ölçer; tarayıcınızı bir kimlikle tanır. Yalnızca izin verirseniz yüklenir.',
      en: 'Pinterest tag: measures the visits that ads and pins on Pinterest bring to the site; recognises your browser by an ID. It loads only with your permission.',
    },
    duration: { tr: 'Pinterest belirler', en: 'Set by Pinterest' },
    more: 'https://policy.pinterest.com/en/cookies',
  },
  {
    name: 'li_fat_id, bcookie, lidc …',
    provider: 'LinkedIn (linkedin.com)',
    category: 'marketing',
    tracker: 'linkedin',
    purpose: {
      tr: 'LinkedIn Insight etiketi: LinkedIn’deki reklamların siteye getirdiği ziyaretleri ölçer; LinkedIn üyesiyseniz ziyareti hesabınızla ilişkilendirebilir. Yalnızca izin verirseniz yüklenir.',
      en: 'LinkedIn Insight tag: measures the visits that ads on LinkedIn bring to the site; if you are a LinkedIn member it may link the visit to your account. It loads only with your permission.',
    },
    duration: { tr: '24 saat – 1 yıl (LinkedIn belirler)', en: '24 hours – 1 year (set by LinkedIn)' },
    more: 'https://www.linkedin.com/legal/l/cookie-table',
  },
];

/** The rows this site can set with the given tags configured. */
export const cookiesFor = (trackers: readonly TrackerKey[]): CookieRow[] =>
  COOKIES.filter((c) => !c.tracker || trackers.includes(c.tracker));

/**
 * First-party cookies a tag leaves on OUR domain, by name prefix - what a
 * withdrawal deletes (CookieConsent.astro). Cookies on the provider's own domain
 * cannot be deleted by this site; the policy says how to remove them.
 */
export const TRACKER_COOKIE_PREFIXES: Record<TrackerKey, string[]> = {
  ga4: ['_ga', '_gid', '_gat', '_gcl_'],
  gtm: ['_ga', '_gid', '_gat', '_gcl_'],
  meta: ['_fbp', '_fbc'],
  pinterest: ['_pin_unauth', '_pinterest_', '_epik', '_derived_epik'],
  linkedin: ['li_fat_id', 'li_giant', 'li_sugr'],
};

export const CATEGORY_LABEL: Record<CookieCategory, Record<Locale, string>> = {
  necessary: { tr: 'Zorunlu', en: 'Necessary' },
  external: { tr: 'Harici içerik (izne bağlı)', en: 'External content (with consent)' },
  analytics: { tr: 'İstatistik (izne bağlı)', en: 'Statistics (with consent)' },
  marketing: { tr: 'Reklam ölçümü (izne bağlı)', en: 'Advertising measurement (with consent)' },
};

/** The policy page's address in each language - the banner and footer link to it. */
export const POLICY_PATH: Record<Locale, string> = { tr: '/cerez-politikasi', en: '/cookie-policy' };
