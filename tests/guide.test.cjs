const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

test("each localized guide step includes an offline illustration and recording", () => {
  const ui = path.join(__dirname, "../desktop/ui");
  const source = fs.readFileSync(path.join(ui, "guide-content.js"), "utf8");
  const { guideContent, guideIds, guideAsset } = vm.runInNewContext(
    source + "; ({guideContent, guideIds, guideAsset})",
  );
  assert.equal(Object.keys(guideContent).length, 8);
  assert.equal(new Set(guideIds).size, 15);
  for (const steps of Object.values(guideContent)) {
    assert.equal(steps.length, guideIds.length);
    for (const [title, body] of steps) assert.ok(title && body.trim());
  }
  for (const [language, steps] of Object.entries(guideContent)) {
    const doc = language === "ar" ? "guide.html" : "guide-" + language + ".html";
    const html = fs.readFileSync(path.join(ui, "../../docs", doc), "utf8");
    assert.ok(html.includes('lang="' + language + '"'));
    for (const [index, id] of guideIds.entries()) {
      const media = guideAsset(language, id);
      assert.ok(html.includes(media + ".webp") && html.includes(steps[index][0]));
      const asset = path.join(ui, media);
      assert.equal(fs.readFileSync(asset + ".webp").toString("ascii",8,12), "WEBP");
      assert.equal(fs.readFileSync(asset + ".mp4").toString("ascii",4,8), "ftyp");
    }
  }
});
