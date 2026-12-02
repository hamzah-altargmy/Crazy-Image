let listing = null,
  shown = 100;
const selectedNames = new Set();
function summarizeSelection() {
  $("chosen-files").disabled = !listing || !selectedNames.size;
  $("picker-summary").textContent =
    t("selected") + " · " + selectedNames.size.toLocaleString(lang);
}
function browse(location) {
  listing = null;
  selectedNames.clear();
  $("entries").replaceChildren();
  $("whole-dir").disabled = true;
  $("parent-dir").disabled = true;
  $("picker-info").textContent = t("scan");
  $("location").value = location;
  summarizeSelection();
  post("browse", { location });
}
function drawEntries() {
  if (!listing) return;
  const filter = $("search-files").value.toLocaleLowerCase(lang);
  const matching = listing.Entries.filter((e) =>
    e.Name.toLocaleLowerCase(lang).includes(filter),
  );
  const list = document.createDocumentFragment();
  for (const entry of matching.slice(0, shown)) {
    const row = document.createElement(entry.IsFolder ? "button" : "label");
    row.className = "entry";
    if (entry.IsFolder) {
      const icon = document.createElement("span");
      icon.textContent = "▸";
      icon.setAttribute("aria-hidden", "true");
      row.append(icon);
      row.onclick = () =>
        browse(listing.Path.replace(/[\\/]$/, "") + "\\" + entry.Name);
    } else {
      const check = document.createElement("input");
      check.type = "checkbox";
      check.checked = selectedNames.has(entry.Name);
      check.onchange = () => {
        if (check.checked) selectedNames.add(entry.Name);
        else selectedNames.delete(entry.Name);
        summarizeSelection();
      };
      row.append(check);
    }
    const label = document.createElement("bdi");
    label.textContent = entry.Name;
    row.append(label);
    if (!entry.IsFolder) {
      const ext = document.createElement("small");
      ext.textContent = entry.Name.split(".").pop().toUpperCase();
      row.append(ext);
    }
    list.append(row);
  }
  if (matching.length > shown) {
    const more = document.createElement("button");
    more.textContent = t("more");
    more.onclick = () => {
      shown += 100;
      drawEntries();
    };
    list.append(more);
  }
  $("entries").replaceChildren(list);
  $("picker-info").textContent = matching.length ? "" : t("noMatches");
}
$("pick").onclick = () => {
  $("picker").showModal();
  $("search-files").placeholder = t("search");
  $("supported").textContent =
    "PDF · DOCX · HTML · HTM · XLSX · XLS · XLSM · XLSB";
  browse(state.folder);
};
$("close-picker").onclick = () => $("picker").close();
$("parent-dir").onclick = () => {
  if (listing?.Parent) browse(listing.Parent);
};
$("path-form").onsubmit = (e) => {
  e.preventDefault();
  browse($("location").value.trim());
};
$("drives").onchange = (e) => {
  if (e.target.value) browse(e.target.value);
};
$("search-files").oninput = () => {
  shown = 100;
  drawEntries();
};
$("whole-dir").onclick = () => post("choose", { files: [] });
$("chosen-files").onclick = () => post("choose", { files: [...selectedNames] });
window.chrome?.webview?.addEventListener("message", ({ data: e }) => {
  if (!$("picker").open) return;
  if (e.type === "folder") {
    $("picker").close();
    return;
  }
  if (e.type === "browseError") {
    $("picker-info").textContent = t("browseError");
    return;
  }
  if (e.type !== "listing") return;
  listing = e.page;
  shown = 100;
  selectedNames.clear();
  $("search-files").value = "";
  $("location").value = listing.Path;
  $("drives").replaceChildren(
    new Option(t("drives"), ""),
    ...listing.Drives.map((d) => new Option(d, d)),
  );
  $("parent-dir").disabled = !listing.Parent;
  $("whole-dir").disabled = false;
  drawEntries();
  summarizeSelection();
});
