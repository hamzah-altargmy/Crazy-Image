const $ = (id) => document.getElementById(id);
const names = {
  ar: "العربية",
  en: "English",
  fr: "Français",
  es: "Español",
  de: "Deutsch",
  tr: "Türkçe",
  pt: "Português",
  zh: "简体中文",
};
let lang = localStorage.getItem("language") || "ar";
if (!messages[lang]) lang = "ar";
const state = {
  folder: "",
  output: "",
  busy: false,
  status: "ready",
  file: "",
  total: 0,
  processed: 0,
  images: 0,
  errors: 0,
  rows: [],
};
const checks = [...document.querySelectorAll(".checks input")];
const post = (action, data = {}) =>
  window.chrome.webview.postMessage({ action, ...data });
const t = (key) => messages[lang][key];
function refresh() {
  $("path").textContent = state.folder
    ? state.folder +
      (state.chosen ? " · " + t("selected") + " " + state.chosen : "")
    : t("choose");
  $("status").textContent =
    t(state.status) + (state.busy && state.file ? " · " + state.file : "");
  for (const key of ["total", "images", "errors"])
    $(key).textContent = state[key].toLocaleString(lang);
  $("settings").disabled = state.busy;
  $("open").disabled = !state.output;
  $("run").disabled =
    state.busy || !state.folder || !checks.some((c) => c.checked);
  $("progress").max = Math.max(1, state.total);
  $("progress").value = state.processed;
  $("empty").hidden = state.busy || state.rows.length > 0;
  $("live").hidden = !state.busy && !state.total;
  $("live").classList.toggle("running", state.busy);
  $("phase").textContent = t(
    state.busy && !state.total ? "scan" : state.status,
  );
  $("current-file").textContent = state.busy ? state.file : t("files");
  $("fraction").textContent = state.processed + " / " + state.total;
  $("meter").max = Math.max(1, state.total);
  if (state.busy && !state.total) $("meter").removeAttribute("value");
  else $("meter").value = state.processed;
  $("browse-output").disabled = !state.output;
  $("review-errors").hidden = !state.errors;
}
function addRow(row) {
  const li = document.createElement("li");
  li.textContent =
    row.name +
    " — " +
    (row.type === "ok" ? t("ok") + " · " + row.images : t(row.error));
  $("log").prepend(li);
}
function translate() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  document
    .querySelectorAll("[data-t]")
    .forEach((e) => (e.textContent = t(e.dataset.t)));
  document
    .querySelectorAll("[data-label]")
    .forEach((e) => e.setAttribute("aria-label", t(e.dataset.label)));
  $("brand").textContent = lang === "ar" ? "مجنون الصور" : "Crazy Image";
  $("log").replaceChildren();
  state.rows.forEach(addRow);
  document
    .querySelectorAll("[data-count]")
    .forEach((el) => (el.textContent = t("images") + " · " + el.dataset.count));
  $("notice").hidden = true;
  refresh();
}
Object.entries(names).forEach(([value, label]) =>
  $("language").add(new Option(label, value)),
);
$("language").value = lang;
$("language").onchange = (e) => {
  lang = e.target.value;
  localStorage.setItem("language", lang);
  translate();
};
function collapse(value) {
  document.body.classList.toggle("compact", value);
  $("sidebar").inert = value;
  $("menu").setAttribute("aria-expanded", String(!value));
}
const narrow = matchMedia("(max-width:700px)");
collapse(narrow.matches);
narrow.addEventListener("change", (event) => collapse(event.matches));
$("menu").onclick = () =>
  collapse(!document.body.classList.contains("compact"));
document.querySelectorAll("[data-tab]").forEach(
  (button) =>
    (button.onclick = () => {
      for (const tab of document.querySelectorAll("[data-tab]")) {
        const active = tab === button;
        $(tab.dataset.tab).hidden = !active;
        if (active) tab.setAttribute("aria-current", "page");
        else tab.removeAttribute("aria-current");
      }
      if (matchMedia("(max-width:700px)").matches) collapse(true);
    }),
);
checks.forEach((c) => (c.onchange = refresh));
$("review-errors").onclick = () =>
  document.querySelector('[data-tab="activity"]').click();

$("open").onclick = $("browse-output").onclick = () => post("open");
$("run").onclick = () => {
  Object.assign(state, {
    busy: true,
    file: "",
    status: "working",
    rows: [],
    total: 0,
    processed: 0,
    errors: 0,
    images: 0,
    output: "",
  });
  $("log").replaceChildren();
  refresh();
  resetGallery();
  $("notice").hidden = true;
  document.querySelector('[data-tab="activity"]').click();
  post("run", {
    types: checks.filter((c) => c.checked).map((c) => c.value),
    format: $("format").value,
    html: $("html").value,
    excel: $("excel").value,
  });
};
window.chrome?.webview?.addEventListener("message", ({ data: e }) => {
  switch (e.type) {
    case "folder":
      state.folder = e.path;
      state.chosen = e.count || 0;
      if (e.kinds?.length)
        checks.forEach((c) => (c.checked = e.kinds.includes(c.value)));
      break;
    case "scan":
      state.total = e.total;
      break;
    case "output":
      state.output = e.path;
      galleryState.origin = e.origin;
      break;
    case "file":
      state.file = e.name;
      break;
    case "ok":
    case "failed":
      state.processed++;
      if (e.type === "ok") {
        state.images += e.images;
        addResult(e);
      } else state.errors++;
      state.rows.push(e);
      addRow(e);
      break;
    case "fatal":
      state.status = "failed";
      break;
    case "done":
      state.busy = false;
      state.status = e.code
        ? state.images
          ? "partial"
          : "failed"
        : state.total
          ? "done"
          : "empty";
      if (state.images) document.querySelector('[data-tab="results"]').click();
      showNotice(state.status);
      break;
  }
  refresh();
});
translate();
