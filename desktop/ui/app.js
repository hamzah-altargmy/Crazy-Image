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
  $("browse-output").disabled = !state.output;
  $("review-errors").hidden = !state.errors;
  window.syncWorkspace?.();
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
  for (const el of document.querySelectorAll("nav button")) {
    const label = el.querySelector("span").textContent;
    el.setAttribute("aria-label", label);
    el.title = label;
  }
  $("brand").textContent = lang === "ar" ? "مجنون الصور" : "Crazy Image";
  $("log").replaceChildren();
  state.rows.forEach(addRow);
  document
    .querySelectorAll("[data-count]")
    .forEach((el) => (el.textContent = t("images") + " · " + el.dataset.count));
  $("notice").hidden = true;
  refresh();
}
const flagCodes = { ar: "sa", en: "gb", fr: "fr", es: "es", de: "de", tr: "tr", pt: "pt", zh: "cn" };
for (const [value, label] of Object.entries(names)) {
  const option = new Option(label, value);
  option.lang = value;
  const flag = new Image();
  flag.alt = "";
  flag.src = "icons/flags/" + flagCodes[value] + ".svg";
  option.prepend(flag);
  $("language").add(option);
}
$("language").value = lang;
$("language").onchange = (e) => {
  lang = e.target.value;
  localStorage.setItem("language", lang);
  translate();
};
function collapse(value) {
  document.body.classList.toggle("compact", value);

  $("menu").setAttribute("aria-expanded", String(!value));
}
const narrow = matchMedia("(max-width:700px)");
collapse(narrow.matches);
narrow.addEventListener("change", (event) => collapse(event.matches));
$("menu").onclick = () =>
  collapse(!document.body.classList.contains("compact"));
document.querySelectorAll("nav [data-tab]").forEach(
  (button) =>
    (button.onclick = () => {
      for (const tab of document.querySelectorAll("nav [data-tab]")) {
        const active = tab === button;
        $(tab.dataset.tab).hidden = !active;
        if (active) tab.setAttribute("aria-current", "page");
        else tab.removeAttribute("aria-current");
      }
      document.body.dataset.tab = button.dataset.tab;
      if (matchMedia("(max-width:700px)").matches) collapse(true);
    }),
);
checks.forEach((c) => (c.onchange = () => {
  drawSources("docs");
  refresh();
}));
$("review-errors").onclick = () =>
  document.querySelector('[data-tab="activity"]').click();

$("open").onclick = $("browse-output").onclick = () => post("open");
$("run").onclick = () => submitJob(false);
translate();
