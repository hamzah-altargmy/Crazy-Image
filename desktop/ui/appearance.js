const themePanel = $("appearance");
const themeToggle = $("show-appearance");
const themeBody = $("appearance-controls");
const modes = Array.from(themeBody.querySelectorAll("[data-mode]"));
const systemTheme = matchMedia("(prefers-color-scheme: dark)");
let selectedMode = modes.find(item => item.dataset.mode === localStorage.getItem("display")) ?? modes[0];

function applyDisplay() {
  const mode = selectedMode.dataset.mode;
  document.documentElement.dataset.display = mode === "system"
    ? (systemTheme.matches ? "dark" : "light") : mode;
  for (const item of modes) item.setAttribute("aria-checked", String(item === selectedMode));
}
function showAppearance(show) {
  themeBody.hidden = !show;
  themeToggle.setAttribute("aria-expanded", String(show));
  if (show) selectedMode.focus();
}
themeToggle.onclick = () => showAppearance(themeBody.hidden);
for (const item of modes) {
  item.onclick = () => {
    selectedMode = item;
    localStorage.setItem("display", item.dataset.mode);
    applyDisplay();
    showAppearance(false);
    themeToggle.focus();
  };
}
document.addEventListener("pointerdown", e => {
  if (!themePanel.contains(e.target)) showAppearance(false);
});
themePanel.addEventListener("focusout", e => {
  if (e.relatedTarget && !themePanel.contains(e.relatedTarget)) showAppearance(false);
});
themePanel.addEventListener("keydown", e => {
  const i = modes.indexOf(document.activeElement);
  if (themeBody.hidden) {
    if (!["ArrowDown", "ArrowUp"].includes(e.key)) return;
    e.preventDefault();
    showAppearance(true);
    return;
  }
  if (e.key === "Escape") {
    e.preventDefault();
    showAppearance(false);
    themeToggle.focus();
    return;
  }
  const target = { Home: 0, End: modes.length - 1,
    ArrowDown: (i + 1) % modes.length, ArrowUp: (i + modes.length - 1) % modes.length }[e.key];
  if (target === undefined) return;
  e.preventDefault();
  modes[target].focus();
});
systemTheme.addEventListener("change", applyDisplay);
applyDisplay();
