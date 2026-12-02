const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const os = require("node:os");
const fs = require("node:fs/promises");
const { spawnSync } = require("node:child_process");

function job(root, changes = {}) {
  const settings = {
    root,
    types: ["pdf"],
    format: "png",
    html: "print",
    excel: "sheet",
    ...changes,
  };
  const result = spawnSync(
    process.execPath,
    [path.resolve(__dirname, "../engine/batch.cjs"), JSON.stringify(settings)],
    { encoding: "utf8" },
  );
  return {
    code: result.status,
    events: result.stdout
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line)),
  };
}
test("empty tree skips prior results and Office lock files", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "crazy-test-"));
  try {
    await fs.mkdir(path.join(root, "Crazy Image Output"));
    await fs.writeFile(
      path.join(root, "Crazy Image Output", "old.pdf"),
      "ignored",
    );
    await fs.writeFile(path.join(root, "~$locked.docx"), "ignored");
    assert.deepEqual(job(root, { types: ["pdf", "word"] }), {
      code: 0,
      events: [{ type: "scan", total: 0 }],
    });
    assert.equal(job(root, { format: "invalid" }).code, 1);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});
test("language packs contain matching nonempty keys", async () => {
  const vm = require("node:vm");
  const source = await fs.readFile(
    path.join(__dirname, "../desktop/ui/languages.js"),
    "utf8",
  );
  const extra = await fs.readFile(
    path.join(__dirname, "../desktop/ui/journey-strings.js"),
    "utf8",
  );
  const picker = await fs.readFile(
    path.join(__dirname, "../desktop/ui/picker-strings.js"),
    "utf8",
  );
  const langs = vm.runInNewContext(
    source +
      extra +
      picker +
      (await fs.readFile(
        path.join(__dirname, "../desktop/ui/workspace-strings.js"),
        "utf8",
      )) +
      (await fs.readFile(path.join(__dirname, "../desktop/ui/task-strings.js"), "utf8")) +
      "; messages",
  );
  assert.equal(Object.keys(langs).length, 8);
  const markup = await fs.readFile(
    path.join(__dirname, "../desktop/ui/index.html"),
    "utf8",
  );
  for (const match of markup.matchAll(/data-(?:label|t)="([^"]+)"/g)) {
    assert.ok(langs.en[match[1]], match[1]);
  }
  for (const pack of Object.values(langs)) {
    assert.deepEqual(Object.keys(pack).sort(), Object.keys(langs.en).sort());
    for (const value of Object.values(pack)) assert.ok(value.trim());
  }
});
test("explicit selection stays scoped and reports a missing selected file", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "crazy-selection-"));
  try {
    await fs.writeFile(path.join(root, "other.pdf"), "not selected");
    const run = job(root, { files: ["missing.pdf"] });
    assert.equal(run.code, 2);
    assert.deepEqual(run.events[0], { type: "scan", total: 1 });
    assert.ok(
      run.events.some(
        (e) =>
          e.type === "failed" &&
          e.name === "missing.pdf" &&
          e.error === "conversion",
      ),
    );
    assert.ok(run.events.every((e) => e.name !== "other.pdf"));
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});
