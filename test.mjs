// Tests for the "One sentence that makes a stranger smile" entry.
// Stdlib only: node:test + node:fs + node:child_process.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const DRAFTS = join(HERE, "..", "drafts");
const MAIN = join(HERE, "main.ts");

// The sealed gate: UTF-8 text, 1-280 chars, not whitespace-only,
// exactly one sentence, no links, no wallet addresses.
function gateErrors(text) {
  const errs = [];
  if (typeof text !== "string") return ["not a string"];
  const chars = [...text].length;
  if (chars < 1 || chars > 280) errs.push(`length ${chars} outside 1-280`);
  if (text.trim().length === 0) errs.push("whitespace-only");
  if (text.includes("\n") || text.includes("\r"))
    errs.push("contains newline");
  // Exactly one sentence: one terminal period, no other sentence-ending
  // punctuation followed by a capital, no second period anywhere.
  const periods = (text.match(/\./g) || []).length;
  if (periods !== 1) errs.push(`periods ${periods} (need exactly 1)`);
  if (!text.endsWith(".")) errs.push("does not end with a period");
  if (/[?!][\s]*[A-Z]/.test(text)) errs.push("extra sentence after ?/!");
  if (/https?:\/\//i.test(text) || /www\./i.test(text))
    errs.push("contains a link");
  if (/[1-9A-HJ-NP-Za-km-z]{32,44}/.test(text))
    errs.push("looks like a wallet address");
  // UTF-8 round-trip: no replacement characters.
  if (Buffer.from(text, "utf8").toString("utf8") !== text)
    errs.push("not clean UTF-8");
  return errs;
}

const draftFiles = readdirSync(DRAFTS)
  .filter((f) => f.endsWith(".txt"))
  .sort();
const drafts = draftFiles.map((f) => ({
  name: f,
  text: readFileSync(join(DRAFTS, f), "utf8"),
}));

for (const d of drafts) {
  test(`${d.name} passes the gate (1-280 chars, one sentence)`, () => {
    const errs = gateErrors(d.text);
    assert.deepEqual(errs, [], `${d.name}: ${errs.join("; ")}`);
  });
  test(`${d.name} is clean UTF-8`, () => {
    assert.equal(
      Buffer.from(d.text, "utf8").toString("utf8"),
      d.text,
    );
  });
}

// Edge cases for the gate itself.
test("edge: empty string is invalid", () => {
  assert.ok(gateErrors("").length > 0);
});
test("edge: 281 chars is invalid", () => {
  assert.ok(gateErrors("x".repeat(280) + ".").length > 0);
});
test("edge: whitespace-only is invalid", () => {
  assert.ok(gateErrors("   \t  ").length > 0);
});
test("edge: two sentences are invalid", () => {
  assert.ok(gateErrors("You are kind. Have a nice day.").length > 0);
});
test("edge: unicode counts as characters, not bytes", () => {
  const t = "Your smile just outshone the sun — and it is only 9am.";
  assert.equal([...t].length <= 280, true);
  assert.deepEqual(gateErrors(t), []);
});

// main.ts behaviour.
test("main.ts exists and is stdlib-only", () => {
  assert.ok(existsSync(MAIN));
  const src = readFileSync(MAIN, "utf8");
  assert.match(src, /from "node:fs"/);
  assert.doesNotMatch(src, /from "(?!node:)/);
});
test("main.ts writes exactly one draft's text", () => {
  execFileSync("node", [MAIN], { cwd: HERE, stdio: "ignore" });
  const out = readFileSync("/output/entry.txt", "utf8");
  const matches = drafts.filter((d) => d.text === out);
  assert.equal(matches.length, 1, `output matches ${matches.length} drafts`);
});
test("main.ts output passes the gate", () => {
  execFileSync("node", [MAIN], { cwd: HERE, stdio: "ignore" });
  const out = readFileSync("/output/entry.txt", "utf8");
  assert.deepEqual(gateErrors(out), []);
});
test("main.ts output has no trailing newline", () => {
  execFileSync("node", [MAIN], { cwd: HERE, stdio: "ignore" });
  const out = readFileSync("/output/entry.txt", "utf8");
  assert.ok(!out.endsWith("\n"));
});
