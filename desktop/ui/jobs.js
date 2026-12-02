const runs = new Map();
function submitJob(reverse) {
  const chosen = reverse
    ? workspace.images
    : workspace.docs.filter(matchesSelection);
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
      '<div class="job-head"><strong></strong><small></small></div><div class="job-source" dir="auto"></div><div class="job-meter"><progress></progress><i aria-hidden="true"></i></div><div class="job-foot"><bdi></bdi><div class="job-actions"><button class="job-result"></button><button class="job-pause"></button><button class="job-cancel"></button></div></div><section class="job-issues" hidden><h3></h3><ul></ul></section>';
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
  const result = el.querySelector(".job-result");
  result.textContent = t("open");
  result.hidden =
    !j.Output ||
    !j.Images ||
    !["done", "partial", "canceled"].includes(j.Status);
  result.onclick = () => post("jobResult", { id: j.Id });
  const pause = el.querySelector(".job-pause"),
    cancel = el.querySelector(".job-cancel");
  const resumable = j.Status === "pausing" || j.Status === "paused";
  pause.hidden = !resumable && j.Status !== "working";
  pause.textContent = t(resumable ? "resumeTask" : "pauseTask");
  cancel.hidden = !["working", "queued", "pausing", "paused"].includes(
    j.Status,
  );
  cancel.textContent = t("cancelTask");
  pause.onclick = () =>
    post("jobControl", { id: j.Id, command: resumable ? "resume" : "pause" });
  cancel.onclick = () => post("jobControl", { id: j.Id, command: "cancel" });
  const panel = el.querySelector(".job-issues"),
    list = panel.querySelector("ul");
  panel.hidden = !j.Failed.length;
  panel.querySelector("h3").textContent =
    "⚠ " + t("errors") + " · " + j.Errors.toLocaleString(lang);
  // Keep an expanded diagnostic open while other files in the same job finish.
  for (const [i, issue] of j.Failed.entries()) {
    let li = list.children[i];
    if (li && li.lang === lang) continue;
    if (!li) {
      li = document.createElement("li");
      li.innerHTML =
        "<details><summary><bdi></bdi><span></span></summary><bdi></bdi><code></code></details>";
      list.append(li);
    }
    li.lang = lang;
    li.querySelector("summary bdi").textContent =
      issue.Name.split(/[\\/]/).pop();
    li.querySelector("summary span").textContent =
      t(issue.Reason) || t("conversion");
    li.querySelector("details > bdi").textContent = issue.Name;
    li.querySelector("code").textContent = issue.Detail;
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
  const newIssue = j.Failed.length > (runs.get(j.Id)?.Failed.length || 0);
  runs.set(j.Id, j);
  jobCard(j);
  $("no-jobs").hidden = true;
  if (newIssue) {
    const issue = j.Failed.at(-1);
    showNotice("failed");
    clearTimeout(noticeTimer);
    $("notice").classList.add("warning");
    $("notice-title").textContent = t(issue.Reason) || t("conversion");
    $("notice-detail").textContent = issue.Name.split(/[\\/]/).pop();
    $("notice").querySelector(".notice-icon").textContent = "!";
  }
  if (
    previous !== j.Status &&
    ["done", "failed", "partial", "empty", "canceled"].includes(j.Status)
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
    if (j.Errors && j.Failed.length) {
      clearTimeout(noticeTimer);
      const issue = j.Failed.at(-1);
      $("notice-detail").textContent =
        (t(issue.Reason) || t("conversion")) +
        " · " +
        issue.Name.split(/[\\/]/).pop();
    }
    $("notice").classList.toggle("warning", j.Errors > 0);
    $("notice").querySelector(".notice-icon").textContent = j.Errors
      ? "!"
      : j.Status === "canceled"
        ? "×"
        : "✓";
  }
});
$("language").addEventListener("change", refreshTasks);
