const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

test("forward task submits only visible types in the optional file selection", () => {
  const fields = new Map();
  const field = (id) => {
    if (!fields.has(id)) fields.set(id, { addEventListener() {}, value: "" });
    return fields.get(id);
  };
  let submitted;
  const context = vm.createContext({
    $: field,
    document: { querySelector() {} },
    window: {},
    checks: [
      { value: "pdf", checked: true },
      { value: "excel", checked: false },
    ],
    IntersectionObserver: class {},
    post: (_, data) => {
      submitted = data;
    },
    tab() {},
  });
  for (const name of ["picker", "jobs"]) {
    vm.runInContext(
      fs.readFileSync(
        path.join(__dirname, "../desktop/ui/" + name + ".js"),
        "utf8",
      ),
      context,
    );
  }
  vm.runInContext(
    'workspace.docs.push({Id:"a",Kind:"pdf"},{Id:"b",Kind:"pdf"},{Id:"c",Kind:"excel"}); subsetIds.add("b"); subsetIds.add("c")',
    context,
  );
  field("subset-mode").checked = true;
  vm.runInContext("submitJob(false)", context);
  assert.deepEqual(Array.from(submitted.ids), ["b"]);
  field("subset-mode").checked = false;
  vm.runInContext("submitJob(false)", context);
  assert.deepEqual(Array.from(submitted.ids), ["a", "b"]);
});
