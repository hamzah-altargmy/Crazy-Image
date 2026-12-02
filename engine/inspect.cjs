const { office, html, rasterize } = require("./render.cjs");
async function inspect() {
  const [file, kind, directory, htmlMode, excelMode] = process.argv.slice(2);
  if (kind === "html") {
    await html(file, directory, {
      html: htmlMode,
      format: "png",
      preview: true,
    });
  } else {
    const pdf =
      kind === "pdf" ? file : await office(file, directory, kind, excelMode);
    await rasterize(pdf, directory, "png", kind === "excel" && excelMode === "sheet");
  }
}
inspect().catch(() => {
  process.exitCode = 1;
});
