const fs = require("node:fs/promises");
const path = require("node:path");
const os = require("node:os");

const { office, poppler } = require("./render.cjs");
const exec = require("node:util").promisify(
  require("node:child_process").execFile,
);
async function main() {
  const [source, kind] = process.argv.slice(2);
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "crazy-thumb-"));
  try {
    const pdf =
      kind === "pdf" ? source : await office(source, dir, kind, "print", true);
    const prefix = path.join(dir, "thumb");
    await exec(
      await poppler(),
      [
        "-f",
        "1",
        "-l",
        "1",
        "-singlefile",
        "-scale-to",
        "320",
        "-jpeg",
        pdf,
        prefix,
      ],
      { windowsHide: true, timeout: 45000 },
    );
    const bytes = await fs.readFile(prefix + ".jpg");
    process.stdout.write(bytes.toString("base64"));
  } finally {
    await fs.rm(dir, { force: true, recursive: true });
  }
}
main().catch(() => {
  process.exitCode = 1;
});
