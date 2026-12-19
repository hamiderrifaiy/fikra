# فكرة — من فكرة الفيديو إلى عنوان ووصف ووسوم

أداة ويب صغيرة، عربية أولًا، تساعد صانع المحتوى على يوتيوب على تحويل فكرة الفيديو إلى عنوان جاهز، ووصف منظّم بالفصول والوسوم، وقائمة وسوم. تعمل بالكامل داخل المتصفح: لا خادم، ولا حساب، ولا مفاتيح API، ولا تتبّع.

![لقطة من الأداة](screenshot.png)

## ماذا تفعل

- **٨ عناوين مقترحة** مبنية على فكرة الفيديو ونوع المحتوى، مع عدّاد أحرف لكل عنوان (حد يوتيوب 100 حرف).
- **وصف جاهز** فيه سطر افتتاحي، نقاط "في هذا الفيديو"، فصول بعلامات وقت، دعوة للتفاعل، ووسوم هاشتاغ.
- **قائمة وسوم** تدمج كلماتك المفتاحية مع وسوم نوع المحتوى، وتُقصّ تلقائيًا عند حد 500 حرف الذي يفرضه يوتيوب.
- **نسخ بضغطة** لكل عنوان، وللوصف، وللوسوم.
- **واجهة عربية من اليمين إلى اليسار** مع زر تبديل قصير إلى الإنجليزية (الواجهة والنتائج معًا).
- **إعدادات افتراضية مناسبة للمحتوى العربي**: ألعاب، تعليمي، تقني، عام.
- زر **«اقتراحات أخرى»** لترتيب مختلف لنفس الفكرة، وزر **«تفريغ»** للبدء من جديد.
- حفظ آخر إدخال في تخزين المتصفح المحلي فقط، لتعود إليه عند إعادة الفتح.

## ما لا تفعله (بصراحة)

- **لا يوجد ذكاء اصطناعي هنا.** كل النتائج تُبنى من قوالب نصية محلية وقواعد بسيطة للكلمات المفتاحية. لا يوجد نموذج لغوي، ولا اتصال بأي خدمة.
- لا تحليلات، لا كوكيز، لا تتبّع، ولا إرسال لأي بيانات إلى أي مكان.
- لا مفاتيح API ولا اشتراكات ولا تسجيل دخول.

هذه أداة مساعدة للكتابة: تعطيك مسودة أولى وبدائل، وأنت من يعدّلها ويجعلها بصوته.

## كيف تستخدمها

1. افتح النسخة المنشورة: <https://hamiderrifaiy.github.io/fikra/>
2. اكتب فكرة الفيديو في الخانة الأولى، مثال: «أفضل إعدادات اللعب في ماينكرافت للمبتدئين».
3. اختر نوع المحتوى (ألعاب، تعليمي، تقني، عام).
4. أضف كلمات مفتاحية إن أردت، مفصولة بفواصل.
5. اضغط **أنشئ النتائج**، ثم **نسخ** بجانب ما يعجبك.
6. عدّل النص قبل النشر: أضف تفاصيلك، احذف ما لا يناسب فيديوك، واضبط التوقيتات في الفصول.

اختصار: `Ctrl + Enter` (أو `Cmd + Enter` على ماك) داخل خانة الفكرة يولّد النتائج.

## التشغيل محليًا

لا يوجد بناء ولا تبعيات. يكفي فتح الملف:

```bash
git clone https://github.com/Hamiderrifaiy/fikra.git
cd fikra
# افتح index.html مباشرة في المتصفح، أو شغّل خادمًا محليًا بسيطًا:
python3 -m http.server 8000
# ثم افتح http://localhost:8000
```

يفضّل تشغيله عبر خادم محلي إن أردت أن يعمل زر النسخ عبر `navigator.clipboard`؛ الأداة تحتوي على بديل يعمل أيضًا عند فتح الملف مباشرة.

## بنية المشروع

```
fikra/
├── index.html   الواجهة (عربية RTL + نصوص إنجليزية)
├── styles.css   التنسيقات (بدون خطوط أو مكتبات خارجية)
├── app.js       توليد العناوين والوصف والوسوم + الواجهة
├── README.md
└── LICENSE
```

## الرخصة

هذا المشروع منشور تحت رخصة MIT. راجع ملف [LICENSE](LICENSE).

## المساهمة

المساهمات مرحّب بها: أضف قوالب جديدة، حسّن الصياغة العربية، أو أضف نوع محتوى (رياضة، طبخ، سفر…).

- افتح Issue لوصف الفكرة أو الخطأ.
- أو أرسل Pull Request صغيرًا وواضحًا: تعديل ملف واحد، مع شرح مختصر لما تغيّر.
- حافظ على الشرطين الأساسيين: **بدون خدمات خارجية** و**بدون ادعاء ذكاء اصطناعي**.

---

## English

**Fikra** (فكرة, "idea") is a small Arabic-first web tool that turns a YouTube video idea into a ready title, a structured description with chapters and hashtags, and a tag list.

It runs entirely in the browser: no backend, no build step, no external services, no API keys, no tracking. Open `index.html` directly or serve it with any static host — it works both ways (and on GitHub Pages).

### What it does

- 8 title variants generated from your idea and content type, each with a character count against YouTube's 100-character limit.
- A description with a hook line, "in this video" bullets, chapter placeholders, a call to action and hashtags.
- A tag list that merges your keywords with category tags and is trimmed to YouTube's 500-character limit.
- One-click copy for every title, the description and the tags.
- A right-to-left Arabic interface with a short English toggle that also switches the generated output.
- Category presets for Arabic gaming, educational, tech and general content, plus a "more variants" reshuffle.

### Honest limits

There is **no AI** in this project. Results come from local text templates and simple keyword rules — no model, no API call. It is a drafting aid: it gives you a first draft and alternatives; you edit them into your own voice.

### Usage

1. Open <https://hamiderrifaiy.github.io/fikra/>
2. Type your video idea, pick a content type, add keywords if you like.
3. Press **Generate**, then **Copy** next to what you like.
4. Adjust the text (and the chapter timestamps) before publishing.

### Run locally

```bash
git clone https://github.com/Hamiderrifaiy/fikra.git
cd fikra
python3 -m http.server 8000   # then open http://localhost:8000
```

### License

MIT — see [LICENSE](LICENSE).

### Contributing

Issues and small, focused pull requests are welcome (new templates, better Arabic phrasing, a new content type). Two ground rules: no external services, and no AI claims.

---

Built by [Hamid Errifaiy](https://github.com/Hamiderrifaiy).
