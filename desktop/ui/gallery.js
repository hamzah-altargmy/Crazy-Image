const galleryState = { files: [], origin: "", file: 0, page: 0, zoom: false };
function imageURL(file, index) {
  const parts = (file.name + ".images")
    .split(/[\\/]/)
    .concat(file.pages[index]);
  return galleryState.origin + "/" + parts.map(encodeURIComponent).join("/");
}
function resetGallery() {
  galleryState.files = [];
  galleryState.origin = "";
  document.getElementById("gallery").replaceChildren();
  document.getElementById("gallery-empty").hidden = false;
}
function galleryCard(file, index) {
  const card = document.createElement("button");
  card.className = "result-card";
  if (/\.(xlsx|xlsb|xlsm|xls)$/i.test(file.name)) card.dataset.kind = "excel";
  const frame = document.createElement("div");
  frame.className = "thumb";
  const image = new Image();
  image.loading = "lazy";
  image.decoding = "async";
  image.alt = "";
  image.src = imageURL(file, 0);
  frame.append(image);
  const name = document.createElement("bdi");
  name.textContent = file.name;
  const count = document.createElement("small");
  count.dataset.count = file.pages.length;
  count.textContent = t("images") + " · " + file.pages.length;
  card.append(frame, name, count);
  card.onclick = () => openViewer(index);
  document.getElementById("gallery").append(card);
}
function addResult(file) {
  if (!file.pages?.length || !galleryState.origin) return;
  const index = galleryState.files.push(file) - 1;
  galleryCard(file, index);
  document.getElementById("gallery-empty").hidden = true;
}
let inspected = null;
let inspectionSequence = 0;
function viewerFile() {
  return inspected ?? galleryState.files[galleryState.file];
}
function drawViewer() {
  const file = viewerFile();
  const index = galleryState.page;
  const img = document.getElementById("large");
  img.src = inspected ? file.pages[index] : imageURL(file, index);
  img.alt = file.name + " · " + t("page") + " " + (index + 1);
  document.getElementById("image-title").textContent = file.name;
  document.getElementById("page-count").textContent =
    index + 1 + " / " + file.pages.length;
  document.getElementById("prev").disabled = index === 0;
  document.getElementById("next").disabled = index === file.pages.length - 1;
  document
    .getElementById("canvas")
    .classList.toggle("actual", galleryState.zoom);
  document.getElementById("zoom").textContent = t(
    galleryState.zoom ? "fit" : "zoom",
  );
}
function openViewer(index) {
  inspected = null;
  viewerReady(true);
  Object.assign(galleryState, { file: index, page: 0, zoom: false });
  drawViewer();
  document.getElementById("viewer").showModal();
}
function turnPage(delta) {
  const pages = viewerFile()?.pages.length;
  if (!pages) return;
  galleryState.page = Math.max(
    0,
    Math.min(pages - 1, galleryState.page + delta),
  );
  galleryState.zoom = false;
  drawViewer();
}
document.getElementById("prev").onclick = () => turnPage(-1);
document.getElementById("next").onclick = () => turnPage(1);
document.getElementById("zoom").onclick = () => {
  galleryState.zoom = !galleryState.zoom;
  drawViewer();
};
document.getElementById("close-viewer").onclick = () =>
  document.getElementById("viewer").close();
document.getElementById("viewer").onkeydown = (e) => {
  const rtl = document.documentElement.dir === "rtl";
  if (e.key === "ArrowRight") turnPage(rtl ? -1 : 1);
  if (e.key === "ArrowLeft") turnPage(rtl ? 1 : -1);
};
let noticeTimer;
function showNotice(key) {
  const box = document.getElementById("notice");
  box.classList.toggle("warning", !!state.errors || key === "failed");
  box.querySelector(".notice-icon").textContent =
    state.errors || key === "failed" ? "!" : key === "empty" ? "ⓘ" : "✓";
  document.getElementById("notice-title").textContent = t(key);
  document.getElementById("notice-detail").textContent =
    t("images") +
    " · " +
    state.images +
    "   /   " +
    t("errors") +
    " · " +
    state.errors;
  box.hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => {
    box.hidden = true;
  }, 7500);
}
document.getElementById("dismiss").onclick = () => {
  document.getElementById("notice").hidden = true;
};

function viewerReady(ready) {
  document.getElementById("inspect-status").hidden = ready;
  document.getElementById("large").hidden = !ready;
  document.querySelector("#viewer .viewer-nav").hidden = !ready;
}
function inspectSource(item) {
  const request = ++inspectionSequence;
  inspected = { name: item.Name, pages: [] };
  Object.assign(galleryState, { page: 0, zoom: false });
  viewerReady(false);
  $("large").removeAttribute("src");
  $("image-title").textContent = item.Name;
  $("inspect-status").textContent = t("previewLoading");
  $("viewer").showModal();
  post("inspect", {
    id: item.Id,
    request,
    html: $("html").value,
    excel: $("excel").value,
  });
}
document.getElementById("viewer").addEventListener("close", () => {
  if (!inspected) return;
  inspected = null;
  ++inspectionSequence;
  $("large").removeAttribute("src");
  post("closeInspection");
});
window.chrome.webview.addEventListener("message", ({ data }) => {
  if (
    data.type !== "inspection" ||
    !inspected ||
    data.request !== inspectionSequence
  )
    return;
  if (!data.urls.length) {
    $("inspect-status").textContent = t("noPreview");
    return;
  }
  inspected.pages = data.urls;
  viewerReady(true);
  drawViewer();
});
