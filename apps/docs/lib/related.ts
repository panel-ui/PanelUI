import webMeta from '@/scripts/web-meta.json';
import { source } from '@/lib/source';

interface RelatedPage {
  url: string;
  title: string;
  description: string;
}

interface Related {
  /** The same component in the other collection, when it has one. */
  counterpart: (RelatedPage & { for: 'web' | 'app' }) | null;
  related: RelatedPage[];
}

/** How many related pages are shown. */
const SHOWN = 4;

/** The web collection's categories, which the app's components of the same name share. */
const CATEGORY = new Map(
  Object.entries(
    webMeta as unknown as Record<string, [string, string, string, { category?: string }?]>
  ).map(([name, entry]) => [name, entry[3]?.category])
);

const NATIVE = ['components', 'charts', 'ai-components'];
const WEB = ['components', 'charts'];

function pageAt(slugs: string[]): RelatedPage | null {
  const page = source.getPage(slugs);
  return page
    ? { url: page.url, title: page.data.title, description: page.data.description ?? '' }
    : null;
}

/** The pages a component's page leads to. Nothing for any other page. */
export function relatedPages(slug: string[] | undefined): Related {
  const none: Related = { counterpart: null, related: [] };
  if (!slug) return none;
  const web = slug[0] === 'web' && slug.length === 3 && WEB.includes(slug[1]!);
  const native = slug.length === 2 && NATIVE.includes(slug[0]!);
  if (!web && !native) return none;
  const name = slug[slug.length - 1]!;

  const across = web
    ? NATIVE.map((folder) => [folder, name])
    : WEB.map((folder) => ['web', folder, name]);
  const found = across.map(pageAt).find((page) => page !== null);
  const counterpart = found ? { ...found, for: web ? ('app' as const) : ('web' as const) } : null;

  const siblings = (folder: string[]) =>
    source
      .getPages()
      .filter(
        (page) =>
          page.slugs.length === slug.length &&
          folder.every((part, index) => page.slugs[index] === part)
      );
  const everywhere = web
    ? WEB.flatMap((folder) => siblings(['web', folder]))
    : NATIVE.flatMap((folder) => siblings([folder]));
  const category = CATEGORY.get(name);
  // Used for the same kind of thing; failing that, filed beside it.
  const alike = category
    ? everywhere.filter((page) => CATEGORY.get(page.slugs[page.slugs.length - 1]!) === category)
    : [];
  const pool = alike.length > SHOWN ? alike : siblings(slug.slice(0, -1));
  const sorted = [...pool].sort((a, b) => a.data.title.localeCompare(b.data.title));
  const self = sorted.findIndex((page) => page.slugs.join('/') === slug.join('/'));
  // The ones after it, coming round to the start, so every page is linked from as many as it links to.
  const related = Array.from({ length: Math.min(SHOWN, sorted.length - 1) }, (_, offset) => {
    const page = sorted[(self + 1 + offset + sorted.length) % sorted.length]!;
    return { url: page.url, title: page.data.title, description: page.data.description ?? '' };
  });
  return { counterpart, related };
}
