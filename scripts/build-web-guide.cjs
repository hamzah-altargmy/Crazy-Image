const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const source = fs.readFileSync(path.join(root, "desktop/ui/guide-content.js"), "utf8");
const guide = vm.runInNewContext(source + ";({guideIds,guideContent,guideStarts,guideTopics,guideDirections,guideAsset,guideCredits,guideIntroduction})");
const {version} = require("../package.json");
const languages = {
  ar: ["العربية","دليل مجنون الصور المصوّر"], en: ["English","Crazy Image illustrated guide"],
  fr: ["Français","Guide illustré de Crazy Image"], es: ["Español","Guía ilustrada de Crazy Image"],
  de: ["Deutsch","Crazy Image – bebilderte Anleitung"], tr: ["Türkçe","Crazy Image görsel kılavuzu"],
  pt: ["Português","Guia ilustrado do Crazy Image"], zh: ["简体中文","Crazy Image 图解指南"],
};
const htmlName = lang => lang === "ar" ? "guide.html" : "guide-" + lang + ".html";
const mdName = lang => "VISUAL-" + lang.toUpperCase() + ".md";
const escape = text => text.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const styles = "html{color-scheme:light dark}body{font:1rem/1.8 'Segoe UI',Tahoma,sans-serif;max-width:54rem;margin:auto;padding:1rem}h2{margin-top:2.5rem;border-block-end:2px solid #16847b}h3{margin-bottom:.25rem}ol{margin-top:0;padding-inline-start:2rem}img{display:block;max-width:100%;height:auto;margin-bottom:1.75rem}";
for (const [lang, [, title]] of Object.entries(languages)) {
  const html = [], markdown = ["# " + title];
  const links = Object.entries(languages);
  markdown.push(links.map(([code,[name]])=>code === lang ? name : "["+name+"]("+mdName(code)+")").join(" · "));
  html.push("<nav>"+links.map(([code,[name]])=>code === lang ? name : '<a lang="'+code+'" href="'+htmlName(code)+'">'+name+'</a>').join(" · ")+"</nav>");
  const [developer, release] = guide.guideCredits[lang];
  const [about, description, license] = guide.guideIntroduction[lang];
  const profile = "https://github.com/hamzah-altargmy";
  html.push("<h2>"+escape(about)+"</h2><p>"+escape(description)+"</p><p>"+developer+' · <a href="'+profile+'">hamzah-altargmy</a> · '+release+" "+version+' · <a href="../LICENSE">'+license+" (MIT)</a></p>");
  markdown.push("## "+about, description, developer+" · [hamzah-altargmy]("+profile+") · "+release+" "+version+" · ["+license+" (MIT)](../LICENSE)");
  guide.guideStarts.forEach((start, group) => {
    const topic = guide.guideTopics[lang][group];
    html.push("<section><h2>" + escape(topic) + "</h2>");
    markdown.push("## " + topic);
    for (let i=start; i<(guide.guideStarts[group+1] ?? guide.guideIds.length); i++) {
      const heading = (i+1).toLocaleString(lang) + " · " + guide.guideContent[lang][i][0];
      const lines = guide.guideDirections(lang,i);
      const img = "../desktop/ui/" + guide.guideAsset(lang,guide.guideIds[i]) + ".webp";
      html.push("<h3>"+escape(heading)+"</h3><ol>"+lines.map(line=>"<li>"+escape(line)+"</li>").join("")+
        '</ol><a href="'+img+'"><img loading="lazy" alt="'+escape(heading)+'" src="'+img+'"></a>');
      markdown.push("### "+heading,lines.map((line,n)=>(n+1)+". "+line).join("\n"),"!["+heading+"]("+img+")");
      if (["cards","reverse","jobs"].includes(guide.guideIds[i]))
        markdown.push("[▶ "+heading+" (MP4)]("+img.replace(/\.webp$/, ".mp4")+")");
    }
    html.push("</section>");
  });
  fs.writeFileSync(path.join(root,"docs",htmlName(lang)),'<!doctype html><html lang="'+lang+'" dir="'+(lang==="ar"?"rtl":"ltr")+'"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+'</title><style>'+styles+'</style><main><h1>'+title+'</h1>\n'+html.join("\n")+'</main></html>\n');
  fs.writeFileSync(path.join(root,"docs",mdName(lang)),markdown.join("\n\n")+"\n");
}
