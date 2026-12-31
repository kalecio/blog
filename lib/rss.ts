import { homePath, languageTags, postPath, type Locale } from "./i18n";
import type { Post } from "./posts";
import { siteUrl } from "./seo";

function escapeXml(value: string) {
  return value.replace(/[<>&'\"]/g, (character) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[character]!);
}

export function createRssFeed(locale: Locale, posts: Post[]) {
  const feedUrl = `${siteUrl}${locale === "pt" ? "" : `/${locale}`}/feed.xml`;
  const items = posts.map((post) => {
    const url = `${siteUrl}${postPath(locale, post.slug)}`;
    return `    <item>\n      <title>${escapeXml(post.title)}</title>\n      <link>${url}</link>\n      <guid isPermaLink="true">${url}</guid>\n      <description>${escapeXml(post.description)}</description>\n      <pubDate>${new Date(`${post.date}T12:00:00Z`).toUTCString()}</pubDate>\n    </item>`;
  }).join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n  <channel>\n    <title>${escapeXml(`Blog kalec.io (${languageTags[locale]})`)}</title>\n    <link>${siteUrl}${homePath(locale)}</link>\n    <description>${escapeXml("Publicações da kalec.io")}</description>\n    <language>${languageTags[locale]}</language>\n    <atom:link href="${feedUrl}" rel="self" type="application/rss+xml" />${items ? `\n${items}` : ""}\n  </channel>\n</rss>\n`;
}
