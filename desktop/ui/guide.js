(() => {
  const group = document.getElementById("guide-step");
  const video = document.getElementById("guide-video");
  const picture = document.getElementById("guide-picture");
  const detail = document.getElementById("guide-detail");
  const mediaTitle = {
    ar: ["لقطة مشروحة", "تسجيل الخطوة", "اختر خطوة"],
    en: ["Annotated screenshot", "Step recording", "Choose a step"],
    fr: ["Capture annotée", "Vidéo de l’étape", "Choisir une étape"],
    es: ["Captura anotada", "Vídeo del paso", "Elegir un paso"],
    de: ["Bild mit Anleitung", "Video zum Schritt", "Schritt auswählen"],
    tr: ["Açıklamalı ekran görüntüsü", "Adım kaydı", "Adım seçin"],
    pt: ["Captura anotada", "Vídeo da etapa", "Escolher uma etapa"],
    zh: ["步骤图解", "操作录像", "选择步骤"],
  };
  let index = 0;
  function displayStep() {
    index = group.selectedIndex;
    const [title, instruction] = guideContent[lang][index];
    const base = "guide-media/" + guideIds[index];
    const [imageLabel, videoLabel] = mediaTitle[lang];
    $("guide-copy").textContent = instruction;
    $("guide-image-label").textContent = imageLabel;
    $("guide-video-label").textContent = videoLabel;
    $("guide-prev").disabled = index === 0;
    $("guide-next").disabled = index === guideIds.length - 1;
    picture.alt = imageLabel + " · " + title;
    picture.src = base + ".webp";
    $("guide-enlarge").setAttribute("aria-label", t("zoom") + " · " + title);
    video.pause();
    video.poster = picture.src;
    video.src = base + ".mp4";
    video.setAttribute("aria-label", videoLabel + " · " + title);
  }
  function translateGuide() {
    const format = new Intl.NumberFormat(lang);
    group.replaceChildren(
      ...guideContent[lang].map(
        ([title], i) =>
          new Option(format.format(i + 1) + " · " + title, guideIds[i]),
      ),
    );
    group.selectedIndex = index;
    $("guide-label").textContent = mediaTitle[lang][2];
    displayStep();
  }
  group.onchange = displayStep;
  for (const [id, delta] of [
    ["guide-prev", -1],
    ["guide-next", 1],
  ]) {
    $(id).onclick = () => {
      group.selectedIndex = index + delta;
      displayStep();
      if ($(id).disabled) group.focus();
    };
  }
  $("guide-enlarge").onclick = () => {
    $("guide-large").src = picture.src;
    $("guide-large").alt = picture.alt;
    detail.showModal();
  };
  $("guide-close").onclick = () => detail.close();
  $("language").addEventListener("change", translateGuide);
  document.querySelector("nav").addEventListener("click", () => {
    if ($("help").hidden) video.pause();
  });
  translateGuide();
})();
