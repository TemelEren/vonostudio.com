// Analytics and tracking IDs - an OPTIONAL, editor-owned content row (`analytics`).
//
// The editor fills them in the ERP panel (Web Sitesi → Site Ayarları → "Analitik ve
// İzleme Kodları"); the panel saves to the draft, "Yayınla" copies the row live
// like every other one (ERP §5.496).

/**
 * The stored row. Every field is optional; an empty or missing field means that
 * tag is not written at all.
 *
 * WARNING: ONLY IDS, NEVER MARKUP. A box that takes a pasted snippet would put
 * whatever was pasted into every page of the site. Each field is one ID in the
 * provider's documented shape, and the official snippet around it is ours.
 */
export interface Tracking {
  ga4MeasurementId: string;
  gtmId: string;
  metaPixelId: string;
  pinterestTagId: string;
  linkedinPartnerId: string;
  googleSiteVerification: string;
}

export type TrackingField = keyof Tracking;

/** The consent category a tag waits for (components/CookieConsent.astro). */
export type TrackingCategory = 'analytics' | 'marketing';

export type TrackerKey = 'ga4' | 'gtm' | 'meta' | 'pinterest' | 'linkedin';

/**
 * The shape of each field.
 *
 * WARNING: THE PANEL AND THE PANEL'S SERVER HOLD THE SAME RULES
 * (ERP lib/siteTracking.js and Services/SiteTracking.cs). The two repositories
 * share no code; the ERP test suite reads this file and compares. The site
 * checks again anyway: a value that slipped past - an older panel, a hand-made
 * row - is DROPPED here, never printed, because it would land inside a script.
 */
export const TRACKING_RULES: Record<TrackingField, { re: RegExp; max: number }> = {
  ga4MeasurementId: { re: /^G-[A-Z0-9]+$/, max: 24 },
  gtmId: { re: /^GTM-[A-Z0-9]+$/, max: 24 },
  metaPixelId: { re: /^[0-9]+$/, max: 20 },
  pinterestTagId: { re: /^[0-9]+$/, max: 20 },
  linkedinPartnerId: { re: /^[0-9]+$/, max: 20 },
  googleSiteVerification: { re: /^[A-Za-z0-9_-]+$/, max: 100 },
};

export const TRACKING_FIELDS = Object.keys(TRACKING_RULES) as TrackingField[];

/** Whether one value is a well-formed ID for its field. */
export function validTrackingValue(field: TrackingField, value: unknown): value is string {
  const rule = TRACKING_RULES[field];
  return typeof value === 'string' && value.length > 0 && value.length <= rule.max && rule.re.test(value);
}

/** A stored row turned into something safe to render: invalid or missing = ''. */
export function resolveTracking(raw: unknown): Tracking {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const out = {} as Tracking;
  for (const field of TRACKING_FIELDS) {
    const v = o[field];
    out[field] = validTrackingValue(field, v) ? v : '';
  }
  return out;
}

export interface ActiveTracker {
  key: TrackerKey;
  category: TrackingCategory;
  id: string;
  /** The provider's name, as the cookie notice says it. */
  name: string;
}

/* GTM is a container: what it loads is configured in Google's tool, not here.
   It waits for "statistics" and gets the consent state through Consent Mode -
   the tags inside it that advertise must be tied to ad_storage in GTM. */
const TRACKERS: { key: TrackerKey; field: TrackingField; category: TrackingCategory; name: string }[] = [
  { key: 'ga4', field: 'ga4MeasurementId', category: 'analytics', name: 'Google Analytics' },
  { key: 'gtm', field: 'gtmId', category: 'analytics', name: 'Google Tag Manager' },
  { key: 'meta', field: 'metaPixelId', category: 'marketing', name: 'Meta' },
  { key: 'pinterest', field: 'pinterestTagId', category: 'marketing', name: 'Pinterest' },
  { key: 'linkedin', field: 'linkedinPartnerId', category: 'marketing', name: 'LinkedIn' },
];

/** The tags this site writes, in a fixed order. No ID: no tracker. */
export function activeTrackers(t: Tracking): ActiveTracker[] {
  return TRACKERS.filter((x) => t[x.field]).map((x) => ({
    key: x.key,
    category: x.category,
    id: t[x.field],
    name: x.name,
  }));
}
