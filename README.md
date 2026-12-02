![Crazy Image | مجنون الصور](docs/brand/crazy-image.webp)

# مجنون الصور · Crazy Image

تطبيق سطح مكتب لويندوز يحوّل مستنداتك إلى صور، ويجمع صورك في ملف PDF أو Word أو HTML. اختر ملفات بعينها أو مجلدات بفروعها، وافحص المحتوى داخل التطبيق قبل بدء التحويل.

[تنزيل إصدار Windows x64](https://github.com/hamzah-altargmy/Crazy-Image/releases/latest) · [التثبيت من PowerShell](#powershell) · [الدليل المصوّر على GitHub](docs/VISUAL-AR.md) · [English guide](docs/EN.md)

![شاشة اختيار اتجاه التحويل في مجنون الصور](desktop/ui/guide-media/home.webp)

**المطوّر** · [hamzah-altargmy](https://github.com/hamzah-altargmy)　 **الرخصة** · [MIT](LICENSE)　 **الإصدار** · 1.3.4

## جهّز مراجع بصرية لوكيل التصميم

حوّل نماذج المشروع أو جداول Excel أو صفحات HTML إلى صور، وراجعها داخل التطبيق. اختر الصفحات التي توضح الواجهة المطلوبة وأرفقها في محادثتك مع وكيل الذكاء الاصطناعي. مثلًا، أرفق صورة نموذج طلب الصرف واكتب «صمّم شاشة إدخال عربية تحافظ على ترتيب الحقول في الصورة، وضع جدول البنود أسفل بيانات المستفيد». يجهّز التطبيق الصور محليًا، وأنت تختار ما تشاركه مع الوكيل.

تغطي رخصة MIT كود المشروع الأصلي. للمكتبات والخطوط والأصول المضمّنة شروطها المذكورة في [إشعارات المكونات](docs/NOTICES.md).

## شاهد التطبيق أثناء الاستخدام

**اختيار المستندات قبل التحويل** · افحص بطاقات المعاينة وحدّد الملفات التي تريد تصديرها.

[![معاينة متحركة لمراجعة بطاقات المستندات وتحديد الملفات](docs/samples/cards.gif)](desktop/ui/guide-media/cards.mp4)

<details>
<summary>شاهد كيف تتابع مهمتين وتتحكّم في كل واحدة</summary>

تعرض بطاقة كل مهمة مصدرها وتقدّمها، ومنها يمكنك الإيقاف المؤقت أو الاستئناف أو الإلغاء.

[![معاينة متحركة لبطاقات المهام وأزرار التحكم](docs/samples/jobs.gif)](desktop/ui/guide-media/jobs.mp4)

</details>

<details>
<summary>شاهد كيف ترتّب الصور قبل جمعها في مستند</summary>

قدّم الصورة أو أخّرها في قائمة المصادر لتضبط ترتيب الصفحات في المستند الناتج.

[![معاينة متحركة لترتيب الصور قبل إنشاء المستند](docs/samples/reverse.gif)](desktop/ui/guide-media/reverse.mp4)

</details>

## شغّل التطبيق لأول مرة

المثبّت غير موقّع رقميًا. قد يعرض Windows SmartScreen تحذيرًا عند التشغيل، وقد تمنع سياسة أجهزة العمل تثبيته. تتوفر بصمة SHA-256 في صفحة الإصدار للتحقق من أن الملف يطابق النسخة المنشورة.

1. نزّل [مثبّت Windows x64](https://github.com/hamzah-altargmy/Crazy-Image/releases/download/v1.3.4/Crazy-Image-1.3.4-Setup.exe) وشغّله لتثبيت التطبيق لحسابك وإضافة اختصار في قائمة ابدأ. تتوفر أيضًا نسخة ZIP محمولة في صفحة الإصدار.
2. تأكّد من تثبيت متطلبات التشغيل أدناه. افتح **Crazy Image** من قائمة ابدأ، أو فكّ ضغط النسخة المحمولة بالكامل وشغّل **Crazy Image.exe**.
3. من الرئيسية اختر **تحويل المستندات إلى صور** أو **من صور إلى مستند**. يمكنك تغيير اللغة والمظهر من الشريط العلوي.

| ما تريد تشغيله | ما تحتاجه على Windows x64 |
| --- | --- |
| نافذة التطبيق | [.NET 10 Desktop Runtime](https://dotnet.microsoft.com/download/dotnet/10.0) و[Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) |
| محرك تحويل المستندات إلى صور | [Node.js 22 أو أحدث](https://nodejs.org/) مع إتاحة الأمر `node.exe` في PATH |
| صفحات PDF والطباعة والصور الكاملة لأوراق Excel | [Poppler](https://poppler.freedesktop.org/) مع إتاحة `pdftoppm.exe` |
| مستندات Word وExcel، وإنشاء PDF أو DOCX من الصور | [LibreOffice](https://www.libreoffice.org/download/download-libreoffice/) |
| صفحات HTML | Microsoft Edge، ويُستخدم Poppler أيضًا عند اختيار صفحات الطباعة |

عند تثبيت المحركات في مسارات مخصّصة، عيّن `CRAZY_IMAGE_POPPLER` إلى ملف `pdftoppm.exe` و`CRAZY_IMAGE_OFFICE` إلى ملف `soffice.com` ثم أعد تشغيل التطبيق.

<a id="powershell"></a>

## التثبيت من PowerShell

على Windows x64، افتح PowerShell بحسابك المعتاد. إذا كنت تحدّث نسخة سابقة، انتظر انتهاء مهام التحويل وأغلق التطبيق أولًا. تنزّل الأوامر مثبّت **1.3.4** وتتحقق من بصمته ثم تثبّته بصمت لحسابك وتضيف اختصاره إلى قائمة ابدأ. متطلبات التشغيل مذكورة في الجدول أعلاه.

```powershell
$version = '1.3.4'
$name = "Crazy-Image-$version-Setup.exe"
$url = "https://github.com/hamzah-altargmy/Crazy-Image/releases/download/v$version/$name"
$setup = Join-Path ([IO.Path]::GetTempPath()) $name
$expected = 'be61f11e8c91dc9d5d5b1aad4d42e494b6ecb04509a2792438627e842510275a'

Invoke-WebRequest -Uri $url -OutFile $setup -UseBasicParsing -ErrorAction Stop
if ((Get-FileHash -LiteralPath $setup -Algorithm SHA256 -ErrorAction Stop).Hash -ne $expected) {
    throw 'SHA-256 mismatch. Installation stopped.'
}

$installer = Start-Process -FilePath $setup -ArgumentList '/S' -Wait -PassThru -ErrorAction Stop
if ($installer.ExitCode -ne 0) {
    throw "Installer exited with code $($installer.ExitCode)."
}
```

**تحقّق من الإصدار وافتح التطبيق.** بعد التثبيت يُفترض أن ترى `1.3.4` في خانة `DisplayVersion`.

```powershell
$app = Get-ItemProperty -LiteralPath 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\Crazy Image' -ErrorAction Stop
$app | Select-Object DisplayName, DisplayVersion, InstallLocation
Start-Process -FilePath (Join-Path $app.InstallLocation 'Crazy Image.exe')
```

البصمة تخص هذه النسخة. عند التحديث استخدم رابط المثبّت وبصمته من [صفحة الإصدار الجديد](https://github.com/hamzah-altargmy/Crazy-Image/releases).

## نفّذ أول تحويل

1. اضغط **إضافة ملفات** لاختيار مستندات بعينها، أو **إضافة مجلدات** للبحث في المجلدات الفرعية. استخدم Ctrl للتحديد المتفرق وShift للتحديد المتتابع.
2. اضغط مصغّر الملف لمعاينة محتواه. يمكنك تحديد ملفات معيّنة من قائمة المجلد، أو الضغط على بطاقة نوع مثل Excel لإخفاء ملفاته واستبعادها من المهمة.
3. اختر صيغة الإخراج ثم اضغط **بدء التحويل**. افتح النتيجة من بطاقة المهمة لمراجعة الصفحات. تُحفظ كل دفعة في مجلد مستقل داخل `Crazy Image Output` عند المصدر الأول، ويمكن العودة إليها من الأعمال الأخيرة في الرئيسية.

| المصدر | النتيجة التي يمكنك اختيارها |
| --- | --- |
| PDF أو DOCX | صورة PNG أو JPEG لكل صفحة |
| HTML أو HTM | صفحات الطباعة للنماذج، أو صورة بطول صفحة الويب |
| XLSX أو XLS أو XLSM أو XLSB | صورة كاملة لكل ورقة بحسب محتواها مع هامش حول الأطراف، أو صور تتبع صفحات الطباعة |
| صور PNG أو JPEG أو BMP | ملف PDF أو DOCX أو HTML واحد بترتيب بطاقات الصور |

**في Excel** تعرض البطاقة المعاينة المحفوظة داخل المصنف إن وُجدت، أو عيّنة سريعة من قيم الخلايا. اضغطها لفحص الرسوم والتنسيق والأوراق كاملة. يشمل تصدير الورقة الكاملة الأوراق المخفية. وقد تختلف الخطوط وفواصل الصفحات بين LibreOffice وMicrosoft Office.

## تابع المهمة وتعامل مع الأخطاء

تعمل مهمتان بالتوازي. لكل مهمة اسم ومصادر وشريط تقدّم مستقل. يسري الإيقاف المؤقت عند نقطة آمنة بين الملفات أو قبل حفظ الصور، ويمكن الاستئناف من البطاقة نفسها. عند الإلغاء تظل النتائج المكتملة متاحة.

إذا تعذّر ملف، اقرأ السبب في الإشعار ولوحة الأخطاء، ثم اضغط اسمه لعرض المسار والتفاصيل. إذا أكّد التطبيق تلف المصدر، جرّب نسخة سليمة. أما أخطاء الصلاحيات أو المساحة أو محرّك التصدير، فعالج السبب المعروض وأعد تشغيل الملفات المتأثرة فقط.

## اختر الشرح المناسب

[العربية](docs/VISUAL-AR.md) · [English](docs/VISUAL-EN.md) · [Français](docs/VISUAL-FR.md) · [Español](docs/VISUAL-ES.md) · [Deutsch](docs/VISUAL-DE.md) · [Türkçe](docs/VISUAL-TR.md) · [Português](docs/VISUAL-PT.md) · [简体中文](docs/VISUAL-ZH.md)

- **داخل المستودع** تجد 15 خطوة متتابعة بالصور والأسهم، من اختيار المصادر حتى مراجعة النتائج وتخصيص المظهر. [تصفّح الدليل المصوّر](docs/VISUAL-AR.md)
- **داخل التطبيق** افتح **دليل الاستخدام** ومرّر داخل كل موضوع. ترافق التعليمات مقاطع قصيرة صامتة تعمل دون اتصال. تتبع نصوص الشرح وصور المعاينة والفيديوهات لغة الواجهة في اللغات الثماني.
- **بعد تنزيل الحزمة** افتح `docs/guide.html` في المتصفح إذا أردت الشرح المصوّر دون اتصال.
- **للتشغيل والصيانة** راجع [دليل المستخدم](docs/AR.md) و[دليل البناء والاختبار](docs/DEVELOPMENT.md) و[تراخيص المكونات](docs/NOTICES.md).

تُحفظ نتائج التحويل محليًا. قد تطلب صفحات HTML موارد خارجية عند تحويلها إذا كانت مراجعها مضمّنة في المصدر.
