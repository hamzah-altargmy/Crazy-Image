const themePanel = document.getElementById("appearance");
const themeToggle = document.getElementById("show-appearance");
const themeBody = document.getElementById("appearance-controls");
function showAppearance(show) {
  themePanel.classList.toggle("expanded", show);
  themeBody.inert = !show;
  themeToggle.setAttribute("aria-expanded", String(show));
}
themeToggle.onclick = () =>
  showAppearance(!themePanel.classList.contains("expanded"));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && themePanel.classList.contains("expanded")) {
    showAppearance(false);
    themeToggle.focus();
  }
});
for (const key of ["display", "accent"]) {
  const field = document.getElementById(key);
  const saved = localStorage.getItem(key);
  if (Array.from(field.options).some((option) => option.value === saved))
    field.value = saved;
  const system = matchMedia("(prefers-color-scheme: dark)");
  const apply = () =>
    (document.documentElement.dataset[key] =
      key === "display" && field.value === "system"
        ? system.matches
          ? "dark"
          : "light"
        : field.value);
  apply();
  if (key === "display") system.addEventListener("change", apply);
  field.onchange = () => {
    apply();
    localStorage.setItem(key, field.value);
  };
}
showAppearance(false);
