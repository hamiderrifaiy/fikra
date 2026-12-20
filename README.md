# فكرة — من فكرة الفيديو إلى عنوان ووصف ووسوم

أداة ويب صغيرة، عربية أولًا، تساعد صانع المحتوى على يوتيوب على تحويل فكرة الفيديو إلى عناوين جاهزة، ووصف منظّم بالفصول والوسوم، ونصوص قصيرة للصورة المصغرة. تعمل بالكامل داخل المتصفح: لا خادم، ولا حساب، ولا مفاتيح API، ولا تتبّع.

**النسخة المنشورة:** <https://hamiderrifaiy.github.io/fikra/>

![لقطة من الأداة](screenshot.png)

## ما الجديد في الإصدار 2

- **تصدير النتيجة كاملة:** زر ينتج ملف Markdown واحدًا فيه الفكرة، والعناوين، والوصف، والفصول، ونصوص الصورة المصغرة، والوسوم — جاهزًا للحفظ أو للمشاركة مع محرّرك. وزر ثانٍ لنسخ كل ذلك إلى الحافظة.
- **فصول على مقاس مدة الفيديو:** تُدخل المدة (مثل `8:45` أو `12` أو `1:02:30`، وتقبل الأرقام العربية) فتوزّع الأداة علامات الفصول عليها بصيغة يوتيوب: `00:00` ثم `mm:ss`. التوقيتات **مقترحة** وموزّعة على المدة، وليست مكتشفة من محتوى الفيديو؛ عدّلها بعد المونتاج.
- **نصوص الصورة المصغرة:** أربعة خيارات عربية وأربعة إنجليزية، كل واحد من كلمتين إلى أربع. الإنجليزية تُبنى من كلماتك الإنجليزية إن كتبتها، وإلا فعبارات قصيرة جاهزة للصورة.
- **أفكار محفوظة:** قائمة محلية بآخر ثماني أفكار، مع زر «استرجاع» يعيد الفكرة ونتائجها كما كانت، وزر «حذف» لكل واحدة. لا مزامنة ولا حساب.
- **وسوم أنظف:** حذف التكرار (مع توحيد الهمزات والتاء المربوطة)، وإسقاط الوسوم العامة والحشو، ودمج كلماتك المفتاحية مع وسوم النوع والموضوع، مع عدّاد أحرف يبقى تحت حد يوتيوب (500 حرف).
- **زر الإنجليزية يعمل في كل الميزات الجديدة:** العناوين والوصف والفصول والنصوص والوسوم ولوحة الأفكار المحفوظة.

## ماذا تفعل

- **٨ عناوين مقترحة** مبنية على فكرة الفيديو ونوع المحتوى، مع عدّاد أحرف لكل عنوان (حد يوتيوب 100 حرف).
- **وصف جاهز** فيه سطر افتتاحي، نقاط «في هذا الفيديو»، فصول بعلامات وقت، دعوة للتفاعل، ووسوم هاشتاغ.
- **فصول مقترحة** موزّعة على مدة الفيديو التي تدخلها، مع زر نسخ مستقل.
- **نصوص صورة مصغرة** بالعربية والإنجليزية، مع زر نسخ لكل واحد.
- **قائمة وسوم** مدمجة ومنقّاة، مع عدد الأحرف والوسوم والمتبقي حتى 500.
- **تصدير كامل** إلى ملف Markdown أو إلى الحافظة.
- **حفظ محلي للأفكار** السابقة مع استرجاع وحذف.
- **واجهة عربية من اليمين إلى اليسار** مع زر تبديل قصير إلى الإنجليزية (الواجهة والنتائج معًا).
- زر **«اقتراحات أخرى»** لترتيب مختلف لنفس الفكرة، وزر **«تفريغ»** للبدء من جديد.

## ما لا تفعله (بصراحة)

- **لا يوجد ذكاء اصطناعي هنا.** كل النتائج تُبنى من قوالب نصية محلية وقواعد بسيطة للكلمات المفتاحية. لا يوجد نموذج لغوي، ولا اتصال بأي خدمة.
- لا تحليلات، لا كوكيز، لا تتبّع، ولا إرسال لأي بيانات إلى أي مكان.
- لا مفاتيح API ولا اشتراكات ولا تسجيل دخول.
- الفصول ونصوص الصورة المصغرة **اقتراحات كتابية**، وليست تحليلًا للفيديو: الأداة لا تفتح الفيديو ولا تسمعه ولا ترى صورته.

هذه أداة مساعدة للكتابة: تعطيك مسودة أولى وبدائل، وأنت من يعدّلها ويجعلها بصوته.

## كيف تستخدمها

1. افتح النسخة المنشورة: <https://hamiderrifaiy.github.io/fikra/>
2. اكتب فكرة الفيديو، مثال: «أفضل إعدادات اللعب في ماينكرافت للمبتدئين».
3. اختر نوع المحتوى (ألعاب، تعليمي، تقني، عام).
4. أضف كلمات مفتاحية إن أردت، مفصولة بفواصل.
5. أدخل مدة الفيديو إن أردت فصولًا موزّعة عليها (مثل `10:30`).
6. اضغط **أنشئ النتائج**، ثم انسخ ما يعجبك، أو **حمّل ملف Markdown** بالنتيجة كاملة.
7. عدّل النص قبل النشر: أضف تفاصيلك، احذف ما لا يناسب فيديوك، واضبط التوقيتات.

## الأفكار المحفوظة والتخزين

- تُحفظ آخر ثماني أفكار في تخزين المتصفح المحلي (`localStorage`) وحده، على جهازك وفي متصفحك.
- «استرجاع» يعيد الفكرة وإعداداتها ونتائجها، و«حذف» يزيل فكرة واحدة، و«حذف الكل» يفرّغ القائمة.
- مسح بيانات الموقع من المتصفح يمسح القائمة. لا يوجد تصدير أو مزامنة للقائمة.

## الخصوصية

- لا طلبات شبكة من الصفحة: لا خطوط خارجية، لا صور خارجية، لا سكربتات تتبّع.
- الملف الواحد يعمل من القرص أيضًا: افتح `index.html` مباشرة بلا خادم.

## التطوير المحلي

```
git clone https://github.com/Hamiderrifaiy/fikra.git
cd fikra
# افتح index.html في المتصفح — لا حاجة إلى build ولا إلى npm
```

الملفات: `index.html` (البنية)، `styles.css` (التنسيق)، `app.js` (التوليد والواجهة).

## الرخصة

MIT — انظر [LICENSE](LICENSE).

---

# Fikra — from a video idea to a title, description and tags

A small, Arabic-first web tool that turns a YouTube video idea into ready titles, a structured description with chapters, tags, and short thumbnail text. It runs entirely in the browser: no server, no account, no API keys, no tracking.

**Live version:** <https://hamiderrifaiy.github.io/fikra/>

![The tool](screenshot.png)

## What is new in version 2

- **Export the whole result:** one Markdown file with the idea, titles, description, chapters, thumbnail text and tags — ready to save or hand to an editor. A second button copies all of it.
- **Chapters that fit your length:** enter the video length (`8:45`, `12`, or `1:02:30`; Arabic digits work too) and the tool spreads chapter marks across it in YouTube format: `00:00` first, then `mm:ss`. The marks are **suggestions** spread over the length, not detected from the video — adjust them after editing.
- **Thumbnail text:** four short Arabic options and four English ones, each two to four words. English options are built from your English keywords when you write them, otherwise from short ready-made phrases.
- **Saved ideas:** a local list of the last eight ideas, with Restore (reopens the idea and its result) and Delete. No sync, no account.
- **Cleaner tags:** duplicates removed (with Arabic letter normalization), generic filler dropped, your keywords merged with category and topic tags, and a character counter that stays under YouTube's 500-character limit.
- **The English toggle covers every new feature:** titles, description, chapters, thumbnail text, tags and the saved-ideas panel.

## What it does

- **8 suggested titles** built from your idea and content type, with a character count per title (YouTube's limit is 100).
- **A ready description** with an opening line, "In this video" bullets, chapters, a call to action and hashtags.
- **Suggested chapters** spread across the length you enter, with their own copy button.
- **Thumbnail text** in Arabic and English, each option copyable.
- **A tag list** that is merged and cleaned, with the character count, tag count and what is left of 500.
- **Full export** to a Markdown file or to the clipboard.
- **Local idea history** with restore and delete.
- **Right-to-left Arabic interface** with a short toggle to English (interface and results together).

## What it does not do (plainly)

- **There is no AI here.** Every result comes from local text templates and simple keyword rules. No language model, no calls to any service.
- No analytics, no cookies, no tracking, nothing sent anywhere.
- No API keys, subscriptions or sign-in.
- Chapters and thumbnail text are **writing suggestions**, not analysis: the tool never opens, watches or listens to your video.

## How to use it

1. Open <https://hamiderrifaiy.github.io/fikra/>
2. Write your video idea, for example "the best Minecraft settings for beginners".
3. Pick the content type (gaming, educational, tech, general).
4. Add keywords if you want, separated by commas.
5. Enter the video length if you want chapters spread across it (for example `10:30`).
6. Press **Generate**, then copy what you like, or **Download Markdown** for the whole result.
7. Edit before publishing: add your details, drop what does not fit, adjust the timestamps.

## Saved ideas and storage

- The last eight ideas live in this browser's local storage only.
- Restore reopens an idea with its settings and result; Delete removes one; Delete all empties the list.
- Clearing site data clears the list. There is no export or sync for it.

## Privacy

- The page makes no network requests: no external fonts, images or tracking scripts.
- It also works from disk: open `index.html` directly, no server needed.

## Local development

```
git clone https://github.com/Hamiderrifaiy/fikra.git
cd fikra
# open index.html in a browser — no build step, no npm
```

Files: `index.html` (markup), `styles.css` (styles), `app.js` (generation and UI).

## License

MIT — see [LICENSE](LICENSE).
