const fs = require("node:fs/promises");
const path = require("node:path");
const os = require("node:os");
const { pathToFileURL } = require("node:url");
const { office, poppler, automation } = require("./render.cjs");
const exec = require("node:util").promisify(
  require("node:child_process").execFile,
);
async function main() {
  const [source, kind] = process.argv.slice(2);
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "crazy-thumb-"));
  try {
    let bytes;
    if (kind === "html") {
      const browser = await automation().chromium.launch({
        channel: "msedge",
        chromiumSandbox: true,
      });
      try {
        const page = await browser.newPage({
          viewport: { width: 640, height: 440 },
          javaScriptEnabled: false,
          acceptDownloads: false,
        });
        await page.route(/^https?:/, (route) => route.abort());
        await page.goto(pathToFileURL(source).href, { timeout: 15000 });
        bytes = await page.screenshot({
          type: "jpeg",
          quality: 55,
          timeout: 10000,
        });
      } finally {
        await browser.close();
      }
    } else {
      const pdf =
        kind === "pdf" ? source : await office(source, dir, kind, "print");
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
      bytes = await fs.readFile(prefix + ".jpg");
    }
    process.stdout.write(bytes.toString("base64"));
  } finally {
    await fs.rm(dir, { force: true, recursive: true });
  }
}
main().catch(() => {
  process.exitCode = 1;
});
