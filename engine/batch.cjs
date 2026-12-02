const fs = require("node:fs/promises");
const path = require("node:path");
const { convert } = require("./render.cjs");
const kinds = require("./formats.json");
const outputName = "Crazy Image Output";
const emit = (data) => console.log(JSON.stringify(data));

async function* discover(dir, selected) {
  for (const item of await fs.readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, item.name);
    if (
      item.isDirectory() &&
      item.name.toLowerCase() !== outputName.toLowerCase()
    )
      yield* discover(file, selected);
    else if (item.isFile() && !item.name.startsWith("~$")) {
      const kind = kinds[path.extname(item.name).toLowerCase()];
      if (kind && selected.includes(kind)) yield { file, kind };
    }
  }
}
async function main() {
  let input = process.argv[2];
  let commands;
  if (process.env.CRAZY_IMAGE_BATCH_CONTROL === "1") {
    commands = require("node:readline")
      .createInterface({ input: process.stdin, crlfDelay: Infinity })
      [Symbol.asyncIterator]();
    input = (await commands.next()).value;
  }
  if (input === undefined) {
    process.stdin.setEncoding("utf8");
    input = "";
    for await (const chunk of process.stdin) input += chunk;
  }
  const settings = JSON.parse(input);
  if (
    !Array.isArray(settings.types) ||
    !settings.types.length ||
    !settings.types.every((type) => Object.values(kinds).includes(type)) ||
    !["png", "jpg"].includes(settings.format) ||
    !["screen", "print"].includes(settings.html) ||
    !["sheet", "print"].includes(settings.excel)
  )
    throw Error("INVALID_OPTIONS");
  const root = await fs.realpath(settings.root);
  const files = [];
  if (settings.sources != null) {
    if (!Array.isArray(settings.sources)) throw Error("INVALID_SOURCES");
    for (const { file, name } of settings.sources) {
      if (
        typeof file !== "string" ||
        !path.isAbsolute(file) ||
        typeof name !== "string" ||
        path.isAbsolute(name) ||
        name.split(/[\\/]/).some((s) => !s || s === ".." || s === ".")
      )
        throw Error("INVALID_SOURCE");
      const kind = kinds[path.extname(file).toLowerCase()];
      if (kind && settings.types.includes(kind))
        files.push({ file, kind, name });
    }
  } else if (settings.files != null) {
    if (
      !Array.isArray(settings.files) ||
      settings.files.some(
        (name) => typeof name !== "string" || path.basename(name) !== name,
      )
    )
      throw Error("INVALID_FILES");
    for (const name of new Set(settings.files)) {
      const kind = kinds[path.extname(name).toLowerCase()];
      if (kind && settings.types.includes(kind) && !name.startsWith("~$")) {
        const file = path.join(root, name);
        files.push({ file, kind });
      }
    }
  } else {
    for await (const f of discover(root, settings.types)) files.push(f);
  }
  emit({ type: "scan", total: files.length });
  if (!files.length) return;
  const base = path.join(root, outputName);
  await fs.mkdir(base, { recursive: true });
  if ((await fs.lstat(base)).isSymbolicLink()) throw Error("OUTPUT_LINK");
  const output = await fs.mkdtemp(
    path.join(base, new Date().toISOString().replace(/[:.]/g, "-") + "-"),
  );
  emit({ type: "output", path: output });
  for (const { file, kind, name: displayName } of files) {
    if (commands) {
      emit({ type: "checkpoint", file });
      const command = (await commands.next()).value;
      if (command?.startsWith("skip:")) {
        emit({
          type: "failed",
          name: displayName ?? path.relative(root, file),
          error: command.slice(5),
          kind,
        });
        process.exitCode = 2;
        continue;
      }
      if (command !== "continue") break;
    }
    const name = displayName ?? path.relative(root, file);
    emit({ type: "file", name });
    try {
      const source = await fs.lstat(file).catch(() => null);
      if (!source?.isFile()) throw Error("SOURCE_UNAVAILABLE");
      const pages = await convert(
        file,
        path.join(output, name + ".images"),
        kind,
        settings,
        commands &&
          (async () => {
            emit({ type: "publishCheck" });
            if ((await commands.next()).value !== "continue")
              throw Object.assign(new Error("Canceled"), {
                code: "USER_CANCEL",
              });
          }),
      );
      emit({ type: "ok", name, images: pages.length, pages });
    } catch (err) {
      if (err.code === "USER_CANCEL") break;
      const reason = {
        EACCES: "accessFailed",
        EPERM: "accessFailed",
        ENOSPC: "spaceFailed",
        ENAMETOOLONG: "pathFailed",
        OFFICE_NO_PDF: "officeFailed",
        MODULE_NOT_FOUND: "dependency",
      };
      const diagnostic = String(err.stderr || "");
      const pdfIssue =
        kind === "pdf" &&
        (/incorrect password/i.test(diagnostic)
          ? "sourcePassword"
          : /couldn.t read xref table|couldn.t find trailer dictionary/i.test(
                diagnostic,
              )
            ? "sourceCorrupt"
            : null);
      const error =
        pdfIssue ||
        reason[err.code] ||
        (err.killed
          ? "timeoutFailed"
          : err.code === "ENOENT" && err.syscall?.startsWith("spawn")
            ? "dependency"
            : err.stage || "conversion");
      const detail = String(
        err.diagnostic || err.stderr || err.code || err.message || "",
      )
        .trim()
        .slice(-350);
      emit({ type: "failed", name, error, detail, kind });
      process.exitCode = 2;
    }
  }
}
main()
  .finally(() => {
    if (process.env.CRAZY_IMAGE_BATCH_CONTROL === "1") process.stdin.destroy();
  })
  .catch(() => {
    emit({ type: "fatal" });
    process.exitCode = 1;
  });
