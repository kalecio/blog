import { getPosts } from "./posts";
import { createRssFeed } from "./rss";
import type { Locale } from "./i18n";

export function feedResponse(locale: Locale) {
  return new Response(createRssFeed(locale, getPosts(locale)), {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
