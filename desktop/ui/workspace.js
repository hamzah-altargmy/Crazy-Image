document.body.dataset.tab = "home";
function tab(name) {
  document.querySelector('nav [data-tab="' + name + '"]').click();
}
$("start-forward").onclick = () => tab("convert");
$("start-reverse").onclick = () => tab("reverse");
const covers = new Map();
function recentCards() {
  $("recent-list").replaceChildren();
  $("recent-empty").hidden = workspace.jobs.length > 0;
  for (const job of workspace.jobs) {
    const card = document.createElement("button");
    card.className = "recent-card";
    card.disabled = false;
    const frame = document.createElement("div");
    frame.className = "recent-thumb";
    frame.dataset.cover = job.Id;
    frame.textContent = job.Kind === "images" ? "▧" : job.Kind.toUpperCase();
    if (covers.get(job.Id)) {
      const im = new Image();
      im.alt = "";
      im.src = covers.get(job.Id);
      frame.replaceChildren(im);
    }
    const title = document.createElement("bdi");
    title.textContent = job.Name;
    const meta = document.createElement("small");
    meta.textContent =
      (job.Kind === "images" ? t("images") : job.Kind.toUpperCase()) +
      " · " +
      job.Count +
      " · " +
      new Intl.DateTimeFormat(lang, { month: "short", day: "numeric" }).format(
        new Date(job.Time),
      );
    card.append(frame, title, meta);
    card.onclick = () => post("recent", { id: job.Id });
    $("recent-list").append(card);
  }
}
$("make-doc").onclick = () => submitJob(true);
window.chrome?.webview?.addEventListener("message", ({ data: e }) => {
  switch (e.type) {
    case "fileIcons":
      for (const el of document.querySelectorAll("[data-type-icon]")) {
        const src = e.icons[el.dataset.typeIcon];
        if (src) {
          el.src = src;
          el.hidden = false;
        }
      }
      break;
    case "picked":
      picked(e);
      break;
    case "pickError":
      workspace.picking = false;
      syncWorkspace();
      $(e.images ? "doc-status" : "status").textContent = t("browseError");
      break;
    case "thumb":
      receiveThumb(e);
      break;
    case "history":
      workspace.jobs = e.jobs;
      recentCards();
      for (const job of e.jobs)
        if (!covers.has(job.Id)) {
          covers.set(job.Id, null);
          post("recentCover", { id: job.Id });
        }
      break;
    case "cover":
      covers.set(e.id, e.src);
      recentCards();
      break;
    case "missingRecent":
      $("recent-empty").hidden = false;
      $("recent-empty").textContent = t("missing");
      break;
    case "restored":
      resetGallery();
      galleryState.origin = e.origin;
      e.items.forEach(addResult);
      Object.assign(state, {
        output: e.path,
        total: e.items.length,
        processed: e.items.length,
        images: e.items.reduce((n, i) => n + i.images, 0),
        errors: 0,
        rows: e.items,
        status: "done",
      });
      $("log").replaceChildren();
      e.items.forEach(addRow);
      refresh();
      tab("results");
      break;
    case "done":
      syncWorkspace();
      recentCards();
      break;
  }
});
$("language").addEventListener("change", () => {
  drawSources("docs");
  drawSources("images");
  recentCards();
  syncWorkspace();
});
syncWorkspace();
