import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

const source = readFileSync(new URL("../lib/rss.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } });
const runnable = outputText
  .replace('const i18n_1 = require("./i18n");', 'const i18n_1 = { homePath: (locale) => `/${locale}`, postPath: (locale, slug) => `${locale === "pt" ? "" : `/${locale}`}/posts/${slug}`, languageTags: { pt: "pt-BR", en: "en", es: "es" } };')
  .replace('const seo_1 = require("./seo");', 'const seo_1 = { siteUrl: "https://blog.kalec.io" };');
const exports = {};
new Function("exports", runnable)(exports);
const { createRssFeed } = exports;

const post = { slug: "ideias-e-espaco", title: "Ideias & espaço <hoje>", description: 'Uma "descrição" & mais.', date: "2026-12-30" };

test("RSS output has valid XML escaping, absolute localized links, and stable URL GUIDs", () => {
  const feed = createRssFeed("es", [post]);
  assert.match(feed, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(feed, /<rss version="2\.0" xmlns:atom="http:\/\/www\.w3\.org\/2005\/Atom">/);
  assert.match(feed, /<title>Ideias &amp; espaço &lt;hoje&gt;<\/title>/);
  assert.match(feed, /<description>Uma &quot;descrição&quot; &amp; mais\.<\/description>/);
  assert.match(feed, /<link>https:\/\/blog\.kalec\.io\/es\/posts\/ideias-e-espaco<\/link>/);
  assert.match(feed, /<guid isPermaLink="true">https:\/\/blog\.kalec\.io\/es\/posts\/ideias-e-espaco<\/guid>/);
  assert.match(feed, /<pubDate>Wed, 30 Dec 2026 12:00:00 GMT<\/pubDate>/);
});

test("Portuguese feed uses the existing unprefixed post URLs and contains no draft content", () => {
  const feed = createRssFeed("pt", [post]);
  assert.match(feed, /<link>https:\/\/blog\.kalec\.io\/posts\/ideias-e-espaco<\/link>/);
  assert.doesNotMatch(feed, /draft/i);
});
