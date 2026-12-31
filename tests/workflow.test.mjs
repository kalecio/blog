import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const workflow = readFileSync(new URL("../.github/workflows/validate-pr.yml", import.meta.url), "utf8");

test("pull request workflow runs every required validation", () => {
  assert.match(workflow, /^on:\n  pull_request:\s*$/m);
  assert.match(workflow, /run: pnpm lint/);
  assert.match(workflow, /run: pnpm exec tsc --noEmit/);
  assert.match(workflow, /run: pnpm test/);
  assert.match(workflow, /run: pnpm exec next build --webpack/);
  assert.match(workflow, /run: pnpm check:seo/);
});

test("pull request workflow has read-only permissions and no deployment credentials", () => {
  assert.match(workflow, /^permissions:\n  contents: read\s*$/m);
  assert.doesNotMatch(workflow, /secrets\.|CLOUDFLARE_|wrangler-action|pages deploy|environment:/i);
});
