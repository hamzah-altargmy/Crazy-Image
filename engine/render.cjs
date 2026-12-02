const fs = require("node:fs/promises");
const path = require("node:path");
const os = require("node:os");
const { pathToFileURL } = require("node:url");
const { execFile } = require("node:child_process");
const run = require("node:util").promisify(execFile);
const bundle = path.join(
  os.homedir(),
  ".cache/codex-runtimes/codex-primary-runtime/dependencies",
);
const options = { windowsHide: true, timeout: 300000 };

async function installed(name, candidates) {
  for (const candidate of candidates.filter(Boolean)) {
    try {
      await fs.access(candidate);
      return candidate;
    } catch {}
  }
  return name;
}
async function poppler() {
  return installed("pdftoppm.exe", [
    process.env.CRAZY_IMAGE_POPPLER,
    path.join(bundle, "native/poppler/Library/bin/pdftoppm.exe"),
  ]);
}
async function rasterize(pdf, dir, format) {
  await run(
    await poppler(),
    [
      format === "jpg" ? "-jpeg" : "-png",
      "-r",
      "200",
      pdf,
      path.join(dir, "page"),
    ],
    options,
  );
}
async function office(source, dir, kind, sheetMode) {
  const tool = await installed("soffice.com", [
    process.env.CRAZY_IMAGE_OFFICE,
    path.join(process.env.ProgramFiles, "LibreOffice/program/soffice.com"),
  ]);
  let filter =
    kind === "word" ? "pdf:writer_pdf_Export" : "pdf:calc_pdf_Export";
  if (kind === "excel" && sheetMode === "sheet")
    filter +=
      ':{"SinglePageSheets":{"type":"boolean","value":"true"},"UseLosslessCompression":{"type":"boolean","value":"true"}}';
  await run(
    tool,
    [
      "-env:UserInstallation=" + pathToFileURL(path.join(dir, "profile")).href,
      "--headless",
      "--convert-to",
      filter,
      "--outdir",
      dir,
      source,
    ],
    options,
  );
  return path.join(dir, path.parse(source).name + ".pdf");
}
function automation() {
  let lib;
  try {
    lib = require("playwright-core");
  } catch {
    lib = require(path.join(bundle, "node/node_modules/playwright-core"));
  }
  return lib;
}
async function html(source, dir, settings) {
  const browser = await automation().chromium.launch({
    channel: "msedge",
    chromiumSandbox: true,
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      acceptDownloads: false,
    });
    await page.goto(pathToFileURL(source).href, { waitUntil: "load" });
    if (settings.html === "screen") {
      await page.screenshot({
        path: path.join(dir, "page-1." + settings.format),
        fullPage: true,
        timeout: 60000,
      });
      return;
    }
    await page.emulateMedia({ media: "print" });
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const pdf = path.join(dir, "print.pdf");
    await page.pdf({
      path: pdf,
      format: "A4",
      preferCSSPageSize: true,
      printBackground: true,
    });
    await rasterize(pdf, dir, settings.format);
  } finally {
    await browser.close();
  }
}
async function convert(source, dest, kind, settings) {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "crazy-image-"));
  try {
    if (kind === "html") await html(source, tmp, settings);
    else {
      const pdf =
        kind === "pdf"
          ? source
          : await office(source, tmp, kind, settings.excel);
      await rasterize(pdf, tmp, settings.format);
    }
    const images = (await fs.readdir(tmp)).filter((name) =>
      /^page-\d+\.(png|jpg)$/.test(name),
    );
    if (!images.length) throw Error("NO_IMAGES");
    await fs.mkdir(path.dirname(dest), { recursive: true });
    const staging = await fs.mkdtemp(
      path.join(path.dirname(dest), ".partial-"),
    );
    try {
      for (const file of images)
        await fs.copyFile(path.join(tmp, file), path.join(staging, file));
      await fs.rename(staging, dest);
    } finally {
      await fs.rm(staging, { force: true, recursive: true });
    }
    return images.sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  } finally {
    await fs.rm(tmp, { force: true, recursive: true });
  }
}
module.exports = { convert, office, poppler, automation };
