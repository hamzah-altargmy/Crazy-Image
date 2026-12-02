const workspace = {
  docs: [],
  images: [],
  jobs: [],
  creating: false,
  picking: false,
  lastDoc: null,
};
const thumbs = new Map(),
  pending = new Set();
const observer = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) continue;
    const id = target.dataset.thumb;
    observer.unobserve(target);
    if (!pending.has(id) && !thumbs.has(id)) {
      pending.add(id);
      post("thumbnail", { id });
    }
  }
});
function button(text, key, handler) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = text;
  b.setAttribute("aria-label", t(key));
  b.title = t(key);
  b.onclick = handler;
  return b;
}
const shown = { docs: 24, images: 24 };
function drawSources(which) {
  const items = workspace[which],
    box = $(which === "docs" ? "source-list" : "image-list");
  box.querySelectorAll("[data-thumb]").forEach((el) => observer.unobserve(el));
  box.replaceChildren();
  items.slice(0, shown[which]).forEach((item, index) => {
    const card = document.createElement("article");
    card.className = "source-card";
    card.title = item.File;
    const figure = document.createElement("div");
    figure.className = "source-preview";
    figure.dataset.thumb = item.Id;
    const pic = thumbs.get(item.Id);
    if (pic) {
      const img = new Image();
      img.alt = "";
      img.src = pic;
      figure.append(img);
    } else if (thumbs.has(item.Id)) {
      figure.textContent = t("noPreview");
    } else {
      figure.textContent = "…";
      observer.observe(figure);
    }
    const name = document.createElement("bdi");
    name.textContent = item.Name;
    const tools = document.createElement("div");
    tools.className = "card-tools";
    const order = document.createElement("small");
    order.textContent =
      which === "images"
        ? String(index + 1)
        : item.Name.split(".").pop().toUpperCase();
    tools.append(order);
    const move = (delta) => {
      [items[index], items[index + delta]] = [
        items[index + delta],
        items[index],
      ];
      drawSources(which);
    };
    if (which === "images") {
      for (const [delta, label, sign] of [
        [-1, "earlier", "−1"],
        [1, "later", "+1"],
      ]) {
        const b = button(sign, label, () => move(delta));
        b.disabled =
          index + delta < 0 ||
          index + delta >= items.length ||
          workspace.creating;
        tools.append(b);
      }
    }
    const remove = button("×", "remove", () => {
      items.splice(index, 1);
      drawSources(which);
      syncWorkspace();
    });
    remove.disabled = workspace.creating || state.busy;
    tools.append(remove);
    card.append(figure, name, tools);
    box.append(card);
  });
  if (items.length > shown[which])
    box.append(
      button(t("more"), "more", () => {
        shown[which] += 24;
        drawSources(which);
      }),
    );
}
function syncWorkspace() {
  const locked = workspace.picking;
  for (const id of ["pick", "pick-folders", "image-files", "image-dirs"])
    $(id).disabled = locked;
  $("run").disabled =
    locked ||
    !workspace.docs.some((d) =>
      checks.some((c) => c.checked && d.Kind === c.value),
    );
  $("make-doc").disabled = locked || !workspace.images.length;
  $("document-format").disabled = locked;
  for (const [which, id] of [
    ["docs", "path"],
    ["images", "reverse-path"],
  ]) {
    const paths = [...new Set(workspace[which].map((item) => item.Root))];
    const field = $(id);
    field.textContent = paths.length ? paths.join("\n") : t("choose");
    field.title = field.textContent;
  }
}
function pickNative(images, folders) {
  workspace.picking = true;
  syncWorkspace();
  post("pickNative", { images, folders });
}
$("pick").onclick = () => pickNative(false, false);
$("pick-folders").onclick = () => pickNative(false, true);
$("image-files").onclick = () => pickNative(true, false);
$("image-dirs").onclick = () => pickNative(true, true);
function picked(e) {
  workspace.picking = false;
  const which = e.images ? "images" : "docs",
    items = workspace[which],
    known = new Set(items.map((i) => i.Id));
  for (const row of e.rows)
    if (!known.has(row.Id)) {
      items.push(row);
      known.add(row.Id);
    }
  if (e.launch && e.rows.length)
    document
      .querySelector(e.images ? '[data-tab="reverse"]' : '[data-tab="convert"]')
      .click();
  drawSources(which);
  syncWorkspace();
}
function receiveThumb(e) {
  pending.delete(e.id);
  thumbs.set(e.id, e.src);
  for (const el of document.querySelectorAll('[data-thumb="' + e.id + '"]')) {
    el.replaceChildren();
    if (e.src) {
      const img = new Image();
      img.alt = "";
      img.src = e.src;
      el.append(img);
    } else el.textContent = t("noPreview");
  }
}
