import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

function loadTypeScript(path, requires = {}) {
  const source = readFileSync(new URL(path, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } });
  const exports = {};
  new Function("exports", "require", outputText)(exports, (id) => {
    if (id in requires) return requires[id];
    throw new Error(`Unexpected require: ${id}`);
  });
  return exports;
}

const { formatRssFeed } = loadTypeScript("../lib/rss-format.ts");
const { isPublishedPost } = loadTypeScript("../lib/publishing.ts");
const i18n = {
  feedPath: (locale) => `${locale === "pt" ? "" : `/${locale}`}/feed.xml`,
  homePath: (locale) => `/${locale}`,
  languageTags: { pt: "pt-BR", en: "en", es: "es" },
  messages: Object.fromEntries(["pt", "en", "es"].map((locale) => [locale, { title: `${locale} title`, description: `${locale} description` }])),
  postPath: (locale, slug) => `${locale === "pt" ? "" : `/${locale}`}/posts/${slug}`,
};
const { createRssFeed } = loadTypeScript("../lib/rss.ts", {
  "./i18n": i18n,
  "./posts": { getPosts: () => [] },
  "./seo": { siteUrl: "https://blog.kalec.io" },
  "./rss-format": { formatRssFeed },
});

function assertWellFormedXml(xml) {
  assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?><rss\b/);
  assert(!xml.replace(/&(?:amp|lt|gt|quot|apos);/g, "").includes("&"), "XML contains an unescaped ampersand");
  const stack = [];
  for (const match of xml.matchAll(/<\/?([\w:.-]+)(?:\s[^<>]*?)?\s*\/?>/g)) {
    const [, name] = match;
    const token = match[0];
    if (token.startsWith("</")) assert.equal(stack.pop(), name, `Mismatched XML closing tag ${name}`);
    else if (!token.endsWith("/>")) stack.push(name);
  }
  assert.deepEqual(stack, [], "XML has unclosed tags");
}

test("each locale feed is valid RSS with absolute localized URLs and stable item IDs", () => {
  for (const locale of ["pt", "en", "es"]) {
    const post = { slug: "ideias-e-espaco", title: "Ideias & espaço <hoje>", description: 'Uma "descrição" & mais.', date: "2026-12-30" };
    const feed = createRssFeed(locale, [post]);
    const prefix = locale === "pt" ? "" : `/${locale}`;
    const postUrl = `https://blog.kalec.io${prefix}/posts/${post.slug}`;
    assertWellFormedXml(feed);
    assert.match(feed, new RegExp(`<link>${postUrl.replaceAll("/", "\\/")}<\\/link>`));
    assert.match(feed, new RegExp(`<guid isPermaLink="true">${postUrl.replaceAll("/", "\\/")}<\\/guid>`));
    assert.match(feed, new RegExp(`<atom:link href="https://blog\\.kalec\\.io${prefix.replaceAll("/", "\\/")}\\/feed\\.xml"`));
    assert.equal(createRssFeed(locale, [post]), feed, "Item identifiers should remain stable between generations");
  }
});

test("draft posts are excluded by the shared published-post predicate", () => {
  assert.equal(isPublishedPost({ draft: true }), false);
  assert.equal(isPublishedPost({ draft: false }), true);
  assert.equal(isPublishedPost({}), true);
  const posts = [{ title: "Published", draft: false }, { title: "Draft", draft: true }];
  assert.deepEqual(posts.filter(isPublishedPost).map(({ title }) => title), ["Published"]);
});

test("all localized feed route handlers are statically exported", () => {
  for (const route of ["../app/(pt)/feed.xml/route.ts", "../app/(en)/en/feed.xml/route.ts", "../app/(es)/es/feed.xml/route.ts"]) {
    const source = readFileSync(new URL(route, import.meta.url), "utf8");
    assert.match(source, /export const dynamic = ["']force-static["']/);
  }
});
