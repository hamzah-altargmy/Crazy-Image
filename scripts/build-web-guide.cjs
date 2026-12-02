const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const source = fs.readFileSync(path.join(root,"desktop/ui/guide-content.js"),"utf8");
const {guideIds, guideContent, guideStarts, guideTopics, guideDirections} =
  vm.runInNewContext(source + ";({guideIds,guideContent,guideStarts,guideTopics,guideDirections})");
const escape = text => text.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const title = "دليل مجنون الصور المصوّر";
const html = [], markdown = ["# " + title];
guideStarts.forEach((start, group) => {
  const topic = guideTopics.ar[group];
  html.push("<section><h2>" + escape(topic) + "</h2>");
  markdown.push("## " + topic);
  for (let i=start; i<(guideStarts[group+1] ?? guideIds.length); i++) {
    const heading = (i+1).toLocaleString("ar") + " · " + guideContent.ar[i][0];
    const lines = guideDirections("ar", i);
    const img = "../desktop/ui/guide-media/" + guideIds[i] + ".webp";
    html.push("<h3>" + escape(heading) + "</h3><ol>" + lines.map(line=>"<li>"+escape(line)+"</li>").join("") +
      '</ol><a href="'+img+'"><img loading="lazy" alt="'+escape(heading)+'" src="'+img+'"></a>');
    markdown.push("### " + heading, lines.map((line,n)=>(n+1)+". "+line).join("\n"), "!["+heading+"]("+img+")");
  }
  html.push("</section>");
});
const styles = "html{color-scheme:light dark}body{font:1rem/1.8 'Segoe UI',Tahoma,sans-serif;max-width:54rem;margin:auto;padding:1rem}h2{margin-top:2.5rem;border-block-end:2px solid #16847b}h3{margin-bottom:.25rem}ol{margin-top:0;padding-inline-start:2rem}img{display:block;max-width:100%;height:auto;margin-bottom:1.75rem}";
fs.writeFileSync(path.join(root,"docs/guide.html"),'<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+'</title><style>'+styles+'</style><main><h1>'+title+'</h1>\n'+html.join("\n")+'</main></html>\n');
fs.writeFileSync(path.join(root,"docs/VISUAL-AR.md"),markdown.join("\n\n")+"\n");
