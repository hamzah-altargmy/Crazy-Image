const runs = new Map();
function submitJob(reverse) {
  const chosen = reverse
    ? workspace.images
    : workspace.docs.filter((d) =>
        checks.some((c) => c.checked && c.value === d.Kind),
      );
  if (!chosen.length) return;
  const title = $(reverse ? "reverse-title" : "forward-title").value;
  post(reverse ? "makeDocument" : "run", {
    ids: chosen.map((x) => x.Id),
    title,
    types: checks.filter((c) => c.checked).map((c) => c.value),
    format: reverse
      ? document.querySelector('input[name="doc-target"]:checked').value
      : $("format").value,
    html: $("html").value,
    excel: $("excel").value,
  });
  tab("activity");
}
function jobCard(j) {
  let el = document.getElementById("job-" + j.Id);
  if (!el) {
    el = document.createElement("article");
    el.className = "job-card";
    el.id = "job-" + j.Id;
    el.innerHTML =
      '<div class="job-head"><strong></strong><small></small></div><div class="job-source" dir="auto"></div><progress></progress><div class="job-foot"><bdi></bdi><button></button></div><ul hidden></ul>';
    $("jobs").prepend(el);
  }
  el.dataset.status = j.Status;
  el.querySelector("strong").textContent = j.Name;
  el.querySelector("small").textContent = t(j.Status);
  el.querySelector(".job-source").textContent = j.Sources.join("\n");
  const bar = el.querySelector("progress");
  bar.max = Math.max(1, j.Total);
  bar.value = j.Processed;
  bar.setAttribute("aria-label", j.Name);
  el.querySelector("bdi").textContent =
    j.Processed + " / " + j.Total + (j.Current ? " · " + j.Current : "");
  const result = el.querySelector("button");
  result.textContent = t("open");
  result.hidden = !j.Output || !["done", "partial"].includes(j.Status);
  result.onclick = () => post("jobResult", { id: j.Id });
  const list = el.querySelector("ul");
  list.hidden = !j.Failed.length;
  list.replaceChildren();
  for (const file of j.Failed) {
    const li = document.createElement("li");
    li.textContent = file + " · " + t("conversion");
    list.append(li);
  }
}
function refreshTasks() {
  $("no-jobs").hidden = runs.size > 0;
  for (const j of runs.values()) jobCard(j);
}
$("new-job").onclick = () => tab("home");
window.chrome?.webview?.addEventListener("message", ({ data: e }) => {
  if (e.type === "busyJobs") {
    tab("activity");
    return;
  }
  if (e.type !== "job") return;
  const j = e.job,
    previous = runs.get(j.Id)?.Status;
  runs.set(j.Id, j);
  jobCard(j);
  $("no-jobs").hidden = true;
  if (
    previous !== j.Status &&
    ["done", "failed", "partial", "empty"].includes(j.Status)
  ) {
    showNotice(j.Status);
    $("notice-title").textContent = j.Name + " · " + t(j.Status);
    $("notice-detail").textContent =
      t("files") +
      " · " +
      j.Processed +
      " / " +
      j.Total +
      " · " +
      t("errors") +
      " " +
      j.Errors;
    $("notice").classList.toggle("warning", j.Errors > 0);
    $("notice").querySelector(".notice-icon").textContent = j.Errors
      ? "!"
      : "✓";
  }
});
$("language").addEventListener("change", refreshTasks);
