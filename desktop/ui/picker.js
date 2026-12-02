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
const subsetIds = new Set();
function matchesSelection(item) {
  return (
    matchesType(item) && (!$("subset-mode").checked || subsetIds.has(item.Id))
  );
}
$("subset-mode").onchange = () => {
  drawSources("docs");
  syncWorkspace();
};
function matchesType(item) {
  return checks.some(
    (control) => control.checked && control.value === item.Kind,
  );
}
function drawSources(which) {
  const items =
      which === "docs" ? workspace.docs.filter(matchesType) : workspace.images,
    box = $(which === "docs" ? "source-list" : "image-list");
  box.querySelectorAll("[data-thumb]").forEach((el) => observer.unobserve(el));
  box.replaceChildren();
  if (which === "docs")
    $("filter-empty").hidden = !workspace.docs.length || items.length > 0;
  items.slice(0, shown[which]).forEach((item, index) => {
    const card = document.createElement("article");
    card.className = "source-card";
    card.title = item.File;
    card.dataset.kind = item.Kind;
    const figure = document.createElement("button");
    figure.type = "button";
    figure.setAttribute("aria-label", t("previewSource") + " · " + item.Name);
    figure.title = t("previewSource");
    figure.onclick = () => inspectSource(item);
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
    const caption = document.createElement("div");
    caption.className = "source-caption";
    const kind = document.createElement("span");
    kind.className = "source-kind";
    kind.setAttribute("aria-hidden", "true");
    kind.textContent = item.Name.split(".").pop().toUpperCase();
    const template = document.querySelector(
      '.type-card img[data-type-icon="' + item.Kind + '"]',
    );
    if (template) kind.append(template.cloneNode());
    const name = document.createElement("bdi");
    name.className = "source-name";
    name.textContent = item.Name;
    name.title = item.Name;
    caption.append(kind, name);
    const tools = document.createElement("div");
    tools.className = "card-tools";
    const move = (delta) => {
      [items[index], items[index + delta]] = [
        items[index + delta],
        items[index],
      ];
      drawSources(which);
    };
    if (which === "images") {
      const order = document.createElement("small");
      order.textContent = String(index + 1);
      tools.append(order);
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
      const source = workspace[which];
      source.splice(source.indexOf(item), 1);
      subsetIds.delete(item.Id);
      if (!workspace.docs.some((d) => d.fromFolder))
        $("subset-mode").checked = false;
      drawSources(which);
      syncWorkspace();
    });
    remove.disabled = workspace.creating || state.busy;
    remove.className = "source-remove";
    remove.title = t("remove") + " · " + item.Name;
    remove.setAttribute("aria-label", remove.title);
    card.append(figure, remove, caption);
    if (which === "docs" && $("subset-mode").checked) {
      const select = document.createElement("input");
      select.type = "checkbox";
      select.className = "source-select";
      select.checked = subsetIds.has(item.Id);
      select.setAttribute("aria-label", item.Name);
      select.onchange = () => {
        if (select.checked) subsetIds.add(item.Id);
        else subsetIds.delete(item.Id);
        syncWorkspace();
      };
      card.append(select);
    }
    if (which === "images") card.append(tools);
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
  $("subset-control").hidden = !workspace.docs.some((d) => d.fromFolder);
  for (const id of ["pick", "pick-folders", "image-files", "image-dirs"])
    $(id).disabled = locked;
  $("run").disabled = locked || !workspace.docs.some(matchesSelection);
  $("make-doc").disabled = locked || !workspace.images.length;
  $("document-format").disabled = locked;
  for (const [which, id] of [
    ["docs", "path"],
    ["images", "reverse-path"],
  ]) {
    const paths = [
      ...new Set(workspace[which].map((item) => item.selectedPath)),
    ];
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
      row.fromFolder = !!e.folders;
      row.selectedPath = e.folders ? row.Root : row.File;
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
