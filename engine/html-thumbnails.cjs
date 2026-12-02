const { pathToFileURL } = require("node:url");
const { createInterface } = require("node:readline");
const { automation } = require("./render.cjs");

async function screenshot(browser, source) {
  const page = await browser.newPage({
    viewport: { width: 640, height: 440 },
    javaScriptEnabled: false,
    acceptDownloads: false,
    serviceWorkers: "block",
  });
  try {
    await page.route(/^https?:/, (route) => route.abort());
    await page.goto(pathToFileURL(source).href, { timeout: 15000 });
    return await page.screenshot({ type: "jpeg", quality: 55, timeout: 10000 });
  } finally {
    await page.close();
  }
}

async function serve() {
  const input = createInterface({ input: process.stdin, crlfDelay: Infinity });
  let browser;
  try {
    for await (const line of input) {
      try {
        if (!browser?.isConnected()) {
          browser = await automation().chromium.launch({
            channel: "msedge",
            chromiumSandbox: true,
          });
        }
        const bytes = await screenshot(browser, JSON.parse(line));
        process.stdout.write(bytes.toString("base64") + "\n");
      } catch {
        process.stdout.write("\n");
      }
    }
  } finally {
    await browser?.close();
  }
}
serve().catch(() => {
  process.exitCode = 1;
});
