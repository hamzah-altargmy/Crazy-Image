const test = require("node:test");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const readline = require("node:readline");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");

test("controlled worker waits for permission and reports a verified source issue", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "crazy-control-"));
  const child = spawn(
    process.execPath,
    [path.resolve(__dirname, "../engine/batch.cjs")],
    {
      env: { ...process.env, CRAZY_IMAGE_BATCH_CONTROL: "1" },
    },
  );
  const ended = once(child, "close");
  try {
    const file = path.join(root, "empty.pdf");
    await fs.writeFile(file, "");
    child.stdin.write(
      JSON.stringify({
        root,
        types: ["pdf"],
        excel: "sheet",
        html: "print",
        format: "png",
        sources: [{ file, name: "empty.pdf" }],
      }) + "\n",
    );
    const events = [];
    for await (const line of readline.createInterface({
      input: child.stdout,
    })) {
      const event = JSON.parse(line);
      events.push(event);
      if (event.type === "checkpoint") child.stdin.write("skip:sourceEmpty\n");
    }
    assert.equal((await ended)[0], 2);
    assert.deepEqual(
      events.map((e) => e.type),
      ["scan", "output", "checkpoint", "failed"],
    );
    assert.equal(events.at(-1).error, "sourceEmpty");
  } finally {
    child.kill();
    await fs.rm(root, { recursive: true, force: true });
  }
});
