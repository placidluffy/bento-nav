import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site, url }) => {
  const base = import.meta.env.BASE_URL;
  const sitemap = new URL(`${base}sitemap-index.xml`, site ?? url.origin).href;
  const body = [
    'User-agent: *',
    'Allow: /',
    `Disallow: ${base}$`,
    `Disallow: ${base}app/`,
    `Disallow: ${base}calendar/`,
    `Disallow: ${base}api/`,
    '',
    `Sitemap: ${sitemap}`,
    '',
  ].join('\n');

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
