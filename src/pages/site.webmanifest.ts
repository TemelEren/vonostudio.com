import type { APIRoute } from 'astro';
import { loadSettings } from '../db';

/* The web app manifest: the name and icons a phone uses when the site is added
   to the home screen, and the icon Chrome shows in its install surfaces.
   Generated rather than kept in public/ so the name follows the panel's
   site name (settings.siteName) - one name, not a second copy in a JSON file.
   The icons themselves are static files in public/, rasterised from the stacked
   VO / NO mark (/favicon.svg) on white - see README "Simgeler". */
export const GET: APIRoute = () => {
  const name = loadSettings().siteName || 'Vono Studio';
  const manifest = {
    name,
    short_name: name,
    lang: 'tr',
    start_url: '/',
    scope: '/',
    display: 'browser',
    background_color: '#ffffff',
    theme_color: '#ffffff',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
  return new Response(JSON.stringify(manifest, null, 2), {
    headers: { 'Content-Type': 'application/manifest+json; charset=utf-8', 'Cache-Control': 'no-cache' },
  });
};
