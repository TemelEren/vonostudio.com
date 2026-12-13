/* ================================================================
   THE OPTIONAL `settings.seo` FIELDS (2026-12-13) AND THE VALUES DERIVED FROM
   SETTINGS - the one place that reads them.
   WARNING: NOTHING HERE IS INVENTED. Every function returns an empty value
   when the editor has not written the field, or wrote something that cannot be
   what it claims to be (a latitude of 120, "Mon to Fri" instead of the
   schema.org form). An empty value means the caller prints nothing: Google
   showing no opening hours is better than Google showing wrong ones.
   ================================================================ */
import type { Locale } from '../i18n/locale';
import type { Settings } from './types';

const text = (v: unknown): string => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');

/** The visible line under the home page heading. No fallback to the other
 *  language: a Turkish sentence on the English page is the leak being fixed. */
export function tagline(settings: Settings, locale: Locale): string {
  const t = settings.seo?.tagline as unknown;
  if (!t || typeof t !== 'object') return '';
  return text((t as Record<string, unknown>)[locale]);
}

/** The phone in E.164 form ("+905550356655"), or '' when it is not written in
 *  international form - the same rule as the WhatsApp link (Contact.astro):
 *  no country code is invented. */
export function e164(phone: string | undefined): string {
  const p = text(phone);
  if (!p.startsWith('+')) return '';
  const digits = p.replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : '';
}

/** Directions to an address on Google Maps - documented, keyless, and the same
 *  URL the contact section's "Directions" link opens. */
export function directionsUrl(address: string | undefined): string {
  const a = text(address);
  return a ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(a)}` : '';
}

const num = (v: unknown): number | undefined => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v.trim()) ? Number(v) : NaN;
  return Number.isFinite(n) ? n : undefined;
};

/** The map pin. (0, 0) is the default of a form nobody filled in, not an office. */
export function geo(settings: Settings): { latitude: number; longitude: number } | undefined {
  const g = settings.seo?.geo as unknown as Record<string, unknown> | undefined;
  if (!g || typeof g !== 'object') return undefined;
  const latitude = num(g.latitude);
  const longitude = num(g.longitude);
  if (latitude === undefined || longitude === undefined) return undefined;
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180 || (latitude === 0 && longitude === 0)) return undefined;
  return { latitude, longitude };
}

/* schema.org's own notation: days as two letters, ranges with a dash, lists
   with commas, then one time range - "Mo-Fr 09:00-18:00", "Sa 10:00-14:00". */
const DAY = '(Mo|Tu|We|Th|Fr|Sa|Su)';
const OPENING = new RegExp(`^${DAY}(-${DAY})?(,${DAY}(-${DAY})?)* ([01]\\d|2[0-3]):[0-5]\\d-([01]\\d|2[0-4]):[0-5]\\d$`);

/** Opening hours that are written in that notation; anything else is dropped. */
export function openingHours(settings: Settings): string[] {
  const list = settings.seo?.openingHours as unknown;
  if (!Array.isArray(list)) return [];
  return list.map(text).filter((s) => OPENING.test(s));
}

/** Founders with a name; the job title only in the page's language. */
export function founders(settings: Settings, locale: Locale): { name: string; jobTitle: string }[] {
  const list = settings.seo?.founders as unknown;
  if (!Array.isArray(list)) return [];
  return list
    .map((f) => {
      const o = (f && typeof f === 'object' ? f : {}) as Record<string, unknown>;
      const title = o.jobTitle && typeof o.jobTitle === 'object' ? (o.jobTitle as Record<string, unknown>)[locale] : '';
      return { name: text(o.name), jobTitle: text(title) };
    })
    .filter((f) => f.name);
}
