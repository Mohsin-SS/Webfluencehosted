import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { canonicalUrl } from '@/data/business';
import { teardown } from '@/data/offer';

// Builds /sitemap.xml from the page files in src/pages, plus any support
// articles and reference docs. Left out: the 404 page, dynamic route
// templates (their real URLs are added from the collections below), and the
// /case-studies/* pages, which duplicate /work/* and canonicalise to it.
const pageFiles = Object.keys(import.meta.glob('./**/*.astro'));

const EXCLUDE = [
  /^\/404$/,
  /\[/,
  /^\/case-studies\//,
  // noindex pages: placeholder or template content (see each page's seo).
  /^\/products\/$/,
  /^\/support\/sample-spreadsheets$/,
  /^\/thank-you$/,
];

// Listing pages that are noindex while their collection is empty.
const LISTINGS: Record<string, 'articles' | 'reference' | 'whitepapers'> = {
  '/support/articles/': 'articles',
  '/support/reference/': 'reference',
  '/support/whitepapers': 'whitepapers',
};

function pathFromFile(file: string): string {
  const path = file
    .replace(/^\.\//, '/')
    .replace(/\.astro$/, '')
    .replace(/\/index$/, '/');
  return path === '' ? '/' : path;
}

/** URL -> last modified date, for pages that have a real one. */
const lastmod = new Map<string, string>();

async function collectionPaths(
  name: 'articles' | 'reference',
  base: string
): Promise<string[]> {
  try {
    const entries = await getCollection(name);
    return entries.map(entry => {
      const path = `${base}/${entry.id}`;
      const date = entry.data.updated ?? entry.data.date;
      lastmod.set(canonicalUrl(path), date.toISOString().slice(0, 10));
      return path;
    });
  } catch {
    return [];
  }
}

export const GET: APIRoute = async () => {
  const emptyListings = new Set<string>();
  for (const [path, name] of Object.entries(LISTINGS)) {
    const entries = await getCollection(name).catch(() => []);
    if (entries.length === 0) emptyListings.add(path);
  }

  const staticPaths = pageFiles
    .map(pathFromFile)
    .filter(path => !EXCLUDE.some(rule => rule.test(path)))
    .filter(path => !emptyListings.has(path));

  const paths = [
    ...staticPaths,
    ...(teardown.live ? [teardown.path] : []),
    ...(await collectionPaths('articles', '/support/articles')),
    ...(await collectionPaths('reference', '/support/reference')),
  ];

  const urls = [...new Set(paths.map(canonicalUrl))].sort((a, b) => {
    // Homepage first, then alphabetical.
    if (a.endsWith('.tech/')) return -1;
    if (b.endsWith('.tech/')) return 1;
    return a.localeCompare(b);
  });

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(url => {
    const date = lastmod.get(url);
    return `  <url><loc>${url}</loc>${date ? `<lastmod>${date}</lastmod>` : ''}</url>`;
  })
  .join('\n')}
</urlset>
`;

  return new Response(body, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
