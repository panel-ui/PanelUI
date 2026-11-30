import Link from 'next/link';
import { relatedPages } from '@/lib/related';

/**
 * Where to go from a component's page: the same component in the other
 * collection, and a few that are used for the same kind of thing.
 *
 * The sidebar lists everything, alphabetically. This is the short list, for a
 * reader who has found nearly the right page.
 */
export function RelatedPages({ slug }: { slug?: string[] }) {
  const { counterpart, related } = relatedPages(slug);
  if (!counterpart && related.length === 0) return null;
  return (
    <nav aria-label="Related" className="not-prose mt-10 flex flex-col gap-3 border-t pt-6 text-sm">
      {counterpart ? (
        <p className="text-fd-muted-foreground">
          {counterpart.for === 'web' ? 'Building for the web? ' : 'Building an app? '}
          <Link href={counterpart.url} className="text-fd-foreground underline underline-offset-4">
            {counterpart.title} for {counterpart.for === 'web' ? 'React' : 'React Native'}
          </Link>
        </p>
      ) : null}
      {related.length > 0 ? (
        <ul className="grid gap-2 sm:grid-cols-2">
          {related.map((page) => (
            <li key={page.url}>
              <Link
                href={page.url}
                className="flex h-full flex-col gap-0.5 rounded-xl border px-4 py-3 transition-colors hover:bg-fd-accent"
              >
                <span className="font-medium">{page.title}</span>
                <span className="line-clamp-2 text-fd-muted-foreground">{page.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </nav>
  );
}
