(() => {
  const flow = $("guide-flow");
  function pauseOthers(current) {
    for (const video of flow.querySelectorAll("video")) {
      if (video !== current && !video.paused) video.pause();
    }
  }
  const near = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (isIntersecting && !target.hasAttribute("src")) {
        target.poster = target.dataset.poster;
        target.src = target.dataset.src;
        target.preload = "metadata";
      } else if (!isIntersecting && !target.paused) target.pause();
    }
  }, {rootMargin:"180px 0px"});
  function render() {
    near.disconnect();
    pauseOthers(null);
    flow.replaceChildren();
    const [developer, version] = guideCredits[lang];
    const [heading, description, license] = guideIntroduction[lang];
    $("about-heading").textContent = heading;
    $("about-description").textContent = description;
    $("developer-label").textContent = developer;
    $("version-label").textContent = version + " " + window.crazyImageVersion;
    $("project-license").querySelector("summary").textContent = license + " · MIT";
    const numbers = new Intl.NumberFormat(lang);
    guideStarts.forEach((start, groupIndex) => {
      const section = document.createElement("section");
      const heading = document.createElement("h2");
      heading.textContent = guideTopics[lang][groupIndex];
      section.append(heading);
      for (let i = start; i < (guideStarts[groupIndex + 1] ?? guideIds.length); i++) {
        const step = document.createElement("div");
        step.className = "guide-step";
        const title = document.createElement("h3");
        title.id = "guide-" + guideIds[i];
        title.textContent = numbers.format(i + 1) + " · " + guideContent[lang][i][0];
        const list = document.createElement("ol");
        for (const line of guideDirections(lang, i)) {
          const item = document.createElement("li");
          item.textContent = line;
          list.append(item);
        }
        const video = document.createElement("video");
        video.controls = video.muted = video.playsInline = true;
        const asset = guideAsset(lang, guideIds[i]);
        video.dataset.src = asset + ".mp4";
        video.dataset.poster = asset + ".webp";
        video.setAttribute("aria-labelledby", title.id);
        video.addEventListener("play", () => pauseOthers(video));
        step.append(title, list, video);
        section.append(step);
        near.observe(video);
      }
      flow.append(section);
    });
  }
  $("language").addEventListener("change", render);
  document.querySelector("nav").addEventListener("click", () => {
    if ($("help").hidden) pauseOthers(null);
  });
  $("project-license").addEventListener("toggle", async (event) => {
    const panel = event.currentTarget, body = panel.querySelector("pre");
    if (!panel.open || body.textContent.startsWith("MIT License")) return;
    try {
      const response = await fetch("project-license.txt");
      if (!response.ok) throw new Error();
      body.textContent = await response.text();
    } catch {
      body.textContent = "LICENSE · https://github.com/hamzah-altargmy/Crazy-Image/blob/main/LICENSE";
    }
  });
  render();
})();
