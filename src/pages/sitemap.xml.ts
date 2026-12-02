import type { APIRoute } from 'astro';
import { getPublishedPosts, getTagsWithCounts } from '../lib/posts';

export const prerender = false;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Sitemap động: gồm cả bài viết và tag lấy từ database.
export const GET: APIRoute = async ({ site, url }) => {
  const base = site ?? new URL(url.origin);
  const [posts, tags] = await Promise.all([getPublishedPosts(5000), getTagsWithCounts()]);

  const entries: { path: string; lastmod?: string }[] = [
    { path: '/' },
    { path: '/blog/' },
    { path: '/tags/' },
    { path: '/about/' },
    ...posts.map((p) => ({ path: `/blog/${p.slug}/`, lastmod: p.updatedAt.toISOString() })),
    ...tags.map((t) => ({ path: `/tags/${t.slug}/` })),
  ];

  const items = entries
    .map(
      (e) =>
        `  <url><loc>${esc(new URL(e.path, base).href)}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ''}</url>`,
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
