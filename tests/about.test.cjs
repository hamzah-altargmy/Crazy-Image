const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
test("all guides link the official developer profile and the shipped MIT license", () => {
  const {license,version} = require("../package.json");
  assert.equal(license,"MIT");
  assert.match(fs.readFileSync(path.join(root,"LICENSE"),"utf8"),/Copyright \(c\) 2026 hamz-a11y/);
  for (const lang of ["ar","en","fr","es","de","tr","pt","zh"]) {
    const doc = lang === "ar" ? "guide.html" : "guide-"+lang+".html";
    const html = fs.readFileSync(path.join(root,"docs",doc),"utf8");
    assert.ok(html.includes('href="https://github.com/hamzah-altargmy"'));
    assert.ok(html.includes('href="../LICENSE"') && html.includes(version));
  }
});
