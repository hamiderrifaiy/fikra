/*
 * فكرة (Fikra) — من فكرة الفيديو إلى عنوان ووصف ووسوم.
 * لا خدمات خارجية، لا مفاتيح API، لا تتبّع. كل شيء يُبنى محليًا من قوالب نصية.
 */
(function () {
  'use strict';

  var LIMITS = { title: 100, description: 5000, tags: 500 };
  var YEAR = new Date().getFullYear();
  var STORAGE_KEY = 'fikra:last-input:v2';
  var LANG_KEY_STORE = 'fikra:lang';
  var SAVED_KEY = 'fikra:saved:v2';
  var MAX_SAVED = 8;

  /* ---------- أدوات نصية ---------- */

  var SPLIT;
  try {
    SPLIT = new RegExp('[^\\p{L}\\p{N}]+', 'u');
  } catch (e) {
    SPLIT = /[^0-9A-Za-z\u0600-\u06FF]+/;
  }

  var STOPWORDS = {
    ar: ('في من على عن إلى الى مع هذا هذه ذلك التي الذي أن ان كان كانت ما لا هل ثم أو او كل بعد قبل بين حتى قد هو هي هم نحن أنا انا لكن كما عند عندما حول دون ضد خلال ضمن أي اي كيف لماذا متى أين اين يتم تم يكون تكون و يا جدا جدًا مثل أيضا أيضًا عبر ضد نحو منذ إلا الا غير سوف').split(' '),
    en: 'the a an and or but for with about how to of in on is are be best my your this that it from by at as i we you do does what why when where which who will can should'.split(' ')
  };

  var STOP = {};
  STOPWORDS.ar.concat(STOPWORDS.en).forEach(function (w) { STOP[w] = 1; });

  function normalize(text) {
    return String(text || '').replace(/\s+/g, ' ').trim();
  }

  function tokenize(text) {
    var raw = normalize(text).toLowerCase().split(SPLIT);
    var out = [];
    for (var i = 0; i < raw.length; i++) {
      var w = raw[i].replace(/^[#@]+/, '');
      if (!w) continue;
      if (w.length < 3 && !/[0-9]/.test(w)) continue;
      if (STOP[w]) continue;
      if (out.indexOf(w) === -1) out.push(w);
    }
    return out;
  }

  // كلمتان متجاورتان في الفكرة نفسها، مع تجاهل كلمات الوصل
  function bigrams(text) {
    var words = normalize(text).toLowerCase().split(SPLIT);
    var out = [];
    for (var i = 0; i < words.length - 1; i++) {
      var a = words[i].replace(/^[#@]+/, '');
      var b = words[i + 1].replace(/^[#@]+/, '');
      if (!a || !b || a.length < 3 || b.length < 3) continue;
      if (STOP[a] || STOP[b]) continue;
      out.push(a + ' ' + b);
    }
    return out;
  }

  function hashSeed(text) {
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function makeRng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), 1 | t);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(list, rng) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function pick(list, rng) {
    return list[Math.floor(rng() * list.length) % list.length];
  }

  function trimToLength(text, max) {
    if (text.length <= max) return text;
    var cut = text.slice(0, max - 1);
    var lastSpace = cut.lastIndexOf(' ');
    if (lastSpace > max * 0.5) cut = cut.slice(0, lastSpace);
    return cut.replace(/[\s،,.:;-]+$/, '') + '…';
  }

  function plainWords(text) {
    return String(text || '').toLowerCase().split(SPLIT).filter(function (w) { return !!w; });
  }

  function trimWords(text, max) {
    var words = normalize(text).split(' ');
    if (words.length <= max) return normalize(text);
    return words.slice(0, max).join(' ');
  }

  // شكل مختصر من فكرة الفيديو للقوالب التي تضعها في وسط الجملة
  function shortTopic(idea) {
    var words = normalize(idea).split(' ');
    if (words.length <= 7) return normalize(idea);
    var cut = words.slice(0, 7).join(' ');
    return cut.replace(/[\s]+(في|من|على|عن|مع|إلى|الى|و|and|with|of|to|in|on)$/i, '');
  }

  function t(ar, en) { return state.lang === 'ar' ? ar : en; }

  /* ---------- الوقت والفصول ---------- */

  var AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

  function toLatinDigits(text) {
    return String(text || '').replace(/[٠-٩]/g, function (d) {
      var i = AR_DIGITS.indexOf(d);
      return i === -1 ? d : String(i);
    });
  }

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  // يقبل «٨:٤٥» أو «8:45» أو «12» (دقائق) أو «1:02:30»، ويعيد الثواني أو صفرًا
  function parseLength(raw) {
    var s = toLatinDigits(normalize(raw)).replace(/[^0-9:.,]/g, '');
    if (!s) return 0;
    var parts = s.split(':');
    if (parts.length > 3) return 0;
    var total = 0;
    var mult = 1;
    for (var i = parts.length - 1; i >= 0; i--) {
      var n = parseFloat(parts[i].replace(',', '.'));
      if (!isFinite(n) || n < 0) return 0;
      total += n * mult;
      mult *= 60;
    }
    total = Math.round(total);
    if (total < 30 || total > 12 * 3600) return 0;
    return total;
  }

  // صيغة يوتيوب للفصول: mm:ss، أو h:mm:ss عند تجاوز الساعة
  function fmtTime(sec) {
    var s = Math.max(0, Math.round(sec));
    var h = Math.floor(s / 3600);
    var m = Math.floor((s % 3600) / 60);
    var r = s % 60;
    if (h > 0) return h + ':' + pad2(m) + ':' + pad2(r);
    return pad2(m) + ':' + pad2(r);
  }

  // يوزّع علامات الفصول على مدة الفيديو: مقدمة قصيرة ثم توزيع متقارب
  function chapterPlan(totalSec, lang, topic) {
    var labels = CHAPTER_LABELS[lang] || CHAPTER_LABELS.ar;
    var list = [];
    if (!totalSec) {
      var fallback = [0, 45, 150, 300, 450];
      for (var f = 0; f < fallback.length; f++) {
        list.push({
          seconds: fallback[f],
          time: fmtTime(fallback[f]),
          label: f === 1 ? trimWords(topic || labels[1], 5) : labels[f]
        });
      }
      return { list: list, estimated: true };
    }
    var count = totalSec < 90 ? 3 : 5;
    var weights = count === 3 ? [0, 0.2, 0.6] : [0, 0.1, 0.32, 0.58, 0.82];
    var index = count === 3 ? [0, 1, 4] : [0, 1, 2, 3, 4];
    var prev = -30;
    for (var i = 0; i < count; i++) {
      var sec = Math.round((totalSec * weights[i]) / 5) * 5;
      if (sec < prev + 15) sec = prev + 15;
      if (sec > totalSec - 10) sec = Math.max(prev + 15, totalSec - 10);
      prev = sec;
      list.push({
        seconds: sec,
        time: fmtTime(sec),
        label: i === 1 ? trimWords(topic || labels[index[i]], 5) : labels[index[i]]
      });
    }
    return { list: list, estimated: false };
  }

  /* ---------- محتوى القوالب ---------- */

  var SHARED_TITLES = {
    ar: [
      'كيف تحترف {i}؟ دليل عملي من الصفر',
      '{i}: ما لا يخبرك به أحد',
      'أسرار {i} التي تعلمتها بعد سنوات من التجربة',
      'جربت {i} لمدة 30 يومًا — وهذه النتيجة',
      '{i} للمبتدئين: خطوة بخطوة وبالعربي',
      '{n} أخطاء شائعة في {i} (وكيف تتجنبها)',
      'الطريقة العملية لـ {i} في {y}',
      '{i} — شرح مبسّط في 5 دقائق',
      'من الصفر إلى الاحتراف: {i}',
      'هل {i} يستحق وقتك؟ رأيي الصريح'
    ],
    en: [
      'How to master {i} — a practical guide from zero',
      '{i}: what nobody tells you',
      'I tried {i} for 30 days. Here is what happened',
      '{i} for beginners, step by step',
      '{n} common mistakes in {i} (and how to fix them)',
      'The best way to {i} in {y}',
      '{i} explained in 5 minutes',
      'From zero to confident: {i}',
      'Is {i} worth your time? My honest take'
    ]
  };

  var CATEGORIES = {
    gaming: {
      ar: {
        titles: [
          'أفضل إعدادات {i} لـ {y}',
          'تحدي {i} — بدون أي مساعدة',
          '{i} للمبتدئين: أول 10 دقائق في اللعبة',
          '{n} حِيَل في {i} يستخدمها المحترفون',
          'جولة كاملة في {i} + نصائح احترافية',
          'شرح {i} في 5 دقائق (بدون حرق أحداث)'
        ],
        tags: ['جيمنج', 'قيمنق', 'ألعاب', 'العاب', 'بلايستيشن', 'اكس بوكس', 'بي سي', 'جيم بلاي', 'شروحات الألعاب', 'تحديات', 'ماينكرافت', 'العاب عربية'],
        hooks: [
          'في هذا الفيديو نتحدث عن {i} بشكل عملي ومباشر، بدون حشو.',
          'إذا كنت تبدأ في {i}، فهذا الفيديو يوفّر عليك ساعات من التجربة والخطأ.',
          'جمعت هنا كل ما تحتاجه عن {i} في فيديو واحد: خطوات واضحة ونصائح مجرّبة.'
        ],
        cta: 'لو استفدت: اشترك في القناة وفعّل الجرس 🔔 واكتب في التعليقات: ما أكبر تحدٍّ واجهته في {i}؟'
      },
      en: {
        titles: [
          'The best {i} settings for {y}',
          '{i} challenge — no help allowed',
          '{i} for beginners: your first 10 minutes',
          '{n} tricks in {i} that pros actually use',
          '{i} — a full walkthrough with pro tips',
          '{i} explained in 5 minutes'
        ],
        tags: ['gaming', 'gameplay', 'gamer', 'lets play', 'arabic gaming', 'walkthrough', 'gaming tips', 'minecraft'],
        hooks: [
          'This video is a straight, practical look at {i} — no filler.',
          'If you are starting with {i}, this saves you hours of trial and error.',
          'Everything you need about {i} in one video: clear steps and tested tips.'
        ],
        cta: 'If this helped: subscribe and hit the bell 🔔 then tell me in the comments — what was the hardest part of {i} for you?'
      }
    },

    education: {
      ar: {
        titles: [
          'شرح {i} بالعربي ببساطة',
          '{i}: الدرس الذي كنت تتمنى معرفته مبكرًا',
          'كل ما تحتاج معرفته عن {i} في فيديو واحد',
          'أسئلة شائعة عن {i} — إجابات واضحة',
          'تعلّم {i} في {n} خطوات عملية',
          '{i} من البداية: أمثلة وتمارين'
        ],
        tags: ['تعلم', 'تعليم', 'شرح', 'بالعربي', 'دورة', 'درس', 'مهارات', 'دراسة', 'تعليم عربي', 'شرح مبسط'],
        hooks: [
          'في هذا الفيديو نشرح {i} بطريقة مباشرة، مع أمثلة وتمارين قصيرة.',
          'إذا وجدت {i} صعبًا من قبل، فهذا الشرح يبدأ من الأساسيات خطوة بخطوة.',
          'سنجيب هنا عن الأسئلة التي تتكرر دائمًا حول {i}.'
        ],
        cta: 'إذا كان الشرح واضحًا: اشترك في القناة 🔔 واكتب في التعليقات السؤال الذي ما زال يشغلك حول {i}.'
      },
      en: {
        titles: [
          '{i} explained simply',
          '{i}: the lesson I wish I had earlier',
          'Everything you need to know about {i} in one video',
          'Common questions about {i}, answered clearly',
          'Learn {i} in {n} practical steps',
          '{i} from scratch, with examples'
        ],
        tags: ['education', 'tutorial', 'explained', 'learn', 'lesson', 'study', 'arabic tutorial', 'beginner guide'],
        hooks: [
          'This video explains {i} directly, with short examples and exercises.',
          'If {i} felt hard before, this starts from the basics, step by step.',
          'Here are clear answers to the questions people keep asking about {i}.'
        ],
        cta: 'If this was clear: subscribe and hit the bell 🔔 and tell me in the comments which part of {i} still feels unclear.'
      }
    },

    tech: {
      ar: {
        titles: [
          '{i}: مراجعة صريحة بعد شهر من الاستخدام',
          'هل يستحق {i} الشراء في {y}؟',
          '{i} للمبتدئين: كل ما تحتاج معرفته',
          '{n} إعدادات في {i} توفّر عليك وقتًا',
          '{i} مقابل البدائل: أيهما تختار؟',
          'جربت {i} — وهذا رأيي بدون مجاملة'
        ],
        tags: ['تقنية', 'مراجعة', 'شرح تقني', 'هواتف', 'لابتوب', 'تطبيقات', 'نصائح تقنية', 'تيك'],
        hooks: [
          'في هذا الفيديو نراجع {i} بصراحة: ما نجح، وما لم ينجح، ولمن يناسب.',
          'إذا كنت تفكر في {i}، هذه التجربة العملية تساعدك على القرار.',
          'نشرح {i} خطوة بخطوة مع نصائح من الاستخدام اليومي.'
        ],
        cta: 'لو أفادك الفيديو: اشترك وفعّل الجرس 🔔 واكتب تجربتك مع {i} في التعليقات.'
      },
      en: {
        titles: [
          '{i}: an honest review after a month',
          'Is {i} worth buying in {y}?',
          '{i} for beginners: everything you need to know',
          '{n} {i} settings that save you time',
          '{i} vs the alternatives: which one should you pick?',
          'I tried {i}. Here is my unfiltered take'
        ],
        tags: ['tech', 'review', 'technology', 'gadgets', 'apps', 'tech tips', 'setup'],
        hooks: [
          'This video is an honest review of {i}: what worked, what did not, and who it suits.',
          'If you are considering {i}, this hands-on experience helps you decide.',
          'A step-by-step look at {i} with tips from everyday use.'
        ],
        cta: 'If this helped: subscribe and hit the bell 🔔 and share your own experience with {i} in the comments.'
      }
    },

    general: {
      ar: {
        titles: [
          '{i}: تجربتي الكاملة',
          'كل شيء عن {i} في فيديو واحد',
          'لماذا {i} مهم أكثر مما تظن',
          '{n} دروس من {i}',
          '{i} — دليل سريع للمبتدئين',
          'حول {i}: أسئلة وأجوبة'
        ],
        tags: ['فيديو', 'عربي', 'محتوى عربي', 'نصائح', 'تجارب', 'يوتيوب'],
        hooks: [
          'في هذا الفيديو أتحدث عن {i} من زاوية عملية، مع تفاصيل مفيدة.',
          'جمعت في هذا الفيديو أهم ما تعلمته عن {i}.',
          'هذا الفيديو إجابة مباشرة عن أكثر ما يُسأل عن {i}.'
        ],
        cta: 'إذا أعجبك الفيديو: اشترك وفعّل الجرس 🔔 وشارك رأيك حول {i} في التعليقات.'
      },
      en: {
        titles: [
          '{i}: my full experience',
          'Everything about {i} in one video',
          'Why {i} matters more than you think',
          '{n} lessons from {i}',
          '{i} — a quick guide for beginners',
          'About {i}: questions and answers'
        ],
        tags: ['video', 'arabic', 'tips', 'experience', 'youtube'],
        hooks: [
          'A practical look at {i}, with the details that actually help.',
          'Here is the most useful of what I learned about {i}.',
          'A direct answer to the questions people ask most about {i}.'
        ],
        cta: 'If you enjoyed this: subscribe and hit the bell 🔔 and share your thoughts on {i} in the comments.'
      }
    }
  };

  var BULLETS = {
    ar: [
      '{i}: الفكرة الأساسية في دقيقتين',
      '{k1}: نصائح عملية وأمثلة مباشرة',
      '{k2}: أخطاء شائعة وكيف تتجنبها',
      'خلاصة عملية وخطة تبدأ بها اليوم',
      'الخطوات الأولى للمبتدئين',
      'أدوات ومصادر مفيدة'
    ],
    en: [
      '{i}: the core idea in two minutes',
      '{k1}: practical tips and examples',
      '{k2}: common mistakes and how to avoid them',
      'A practical recap and a plan you can start today',
      'First steps for beginners',
      'Useful tools and resources'
    ]
  };

  var CHAPTER_LABELS = {
    ar: ['مقدمة', 'الفكرة الأساسية', 'خطوات عملية', 'أخطاء يجب تجنبها', 'الخلاصة والأسئلة'],
    en: ['Intro', 'The core idea', 'Practical steps', 'Mistakes to avoid', 'Recap and questions']
  };

  var CHAP_NOTE = {
    estimate: {
      ar: '(أمثلة فقط — أدخل مدة الفيديو في الأعلى لتوزيع الفصول عليها، ثم عدّل التوقيتات)',
      en: '(examples only — enter the video length above to spread chapters across it, then adjust)'
    },
    spread: {
      ar: '(توقيتات مقترحة موزّعة على مدة الفيديو، وليست مستخرجة من محتواه — عدّلها بعد المونتاج)',
      en: '(suggested marks spread across your video length, not detected from its content — adjust after editing)'
    }
  };

  var THUMB_TEMPLATES = {
    ar: ['أسرار {t}', '{t} من الصفر', 'أخطاء {t}', 'جربت {t}', '{t} للمبتدئين', 'كل شيء عن {t}'],
    en: ['{t} from zero', '{t} secrets', '{t} mistakes', 'I tried {t}', 'the best {t}', 'everything about {t}']
  };

  var THUMB_CATEGORY = {
    gaming: { ar: 'تحدي {t}', en: '{t} challenge' },
    education: { ar: 'شرح {t}', en: '{t} explained' },
    tech: { ar: 'مراجعة {t}', en: '{t} review' },
    general: { ar: 'دليلك إلى {t}', en: 'all about {t}' }
  };

  // عبارات إنجليزية قصيرة جاهزة عندما تكون الفكرة عربية بلا كلمات إنجليزية
  var THUMB_EN_STANDALONE = {
    gaming: ['BEST SETTINGS', 'PRO TRICKS', 'NO HELP RUN', 'FULL GAMEPLAY'],
    education: ['EXPLAINED SIMPLY', 'FROM ZERO', 'NO JARGON', 'FULL LESSON'],
    tech: ['HONEST REVIEW', 'WORTH IT?', 'AFTER 30 DAYS', 'FULL TEST'],
    general: ['THE FULL STORY', 'WHAT I LEARNED', 'START HERE', 'NO FLUFF']
  };

  // والعكس: عبارات عربية قصيرة عندما تكون الفكرة إنجليزية بلا كلمات عربية
  var THUMB_AR_STANDALONE = {
    gaming: ['أفضل الإعدادات', 'حيل احترافية', 'تحدي كامل', 'جولة كاملة'],
    education: ['شرح مبسّط', 'من الصفر', 'بدون تعقيد', 'الدرس كامل'],
    tech: ['مراجعة صريحة', 'هل يستحق؟', 'بعد شهر', 'تجربة كاملة'],
    general: ['الحكاية كاملة', 'ما تعلمته', 'ابدأ من هنا', 'بدون حشو']
  };

  var TAG_STOP = ('أفضل أحسن احسن جديد best top new the').split(' ');

  var CATEGORY_LABELS = {
    ar: { gaming: 'ألعاب', education: 'تعليمي', tech: 'تقني', general: 'عام' },
    en: { gaming: 'Gaming', education: 'Educational', tech: 'Tech', general: 'General' }
  };

  var NOISE_TAGS = ('يوتيوب youtube فيديو فيديوهات video videos محتوى عربي عربي arabic how to guide tutorial نصائح tips').split(' ');

  var TAG_CLEAN;
  try {
    TAG_CLEAN = new RegExp('[^\\p{L}\\p{N} ]+', 'gu');
  } catch (e) {
    TAG_CLEAN = /[^0-9A-Za-z\u0600-\u06FF ]+/g;
  }

  /* ---------- التوليد ---------- */

  function fillTemplate(tpl, ctx) {
    var ideaForm = tpl.indexOf('{i}') === 0 ? ctx.idea : (ctx.topic || ctx.idea);
    return tpl
      .replace(/\{i\}/g, ideaForm)
      .replace(/\{k1\}/g, ctx.k1 || ctx.idea)
      .replace(/\{k2\}/g, ctx.k2 || ctx.k1 || '')
      .replace(/\{n\}/g, String(ctx.number))
      .replace(/\{y\}/g, String(YEAR))
      .replace(/\s+([،,.!؟?])/g, '$1');
  }

  // يتجنّب قالبًا يكرّر بداية الفكرة أو نهايتها فينتج عنوانًا مثل «أفضل إعدادات أفضل إعدادات…»
  function repeatsIdea(tpl, ideaWords) {
    if (!ideaWords.length) return false;
    var at = tpl.indexOf('{i}');
    if (at === -1) return false;
    var prefix = plainWords(tpl.slice(0, at));
    var suffix = plainWords(tpl.slice(at + 3));

    var ideaFirst = ideaWords[0];
    var ideaLast = ideaWords[ideaWords.length - 1];

    if (prefix.length) {
      var pLast = prefix[prefix.length - 1];
      if (pLast === ideaFirst) return true;
      if (prefix.length >= 2 && ideaWords.length >= 2) {
        if (prefix[prefix.length - 2] + ' ' + pLast === ideaFirst + ' ' + ideaWords[1]) return true;
      }
    }

    if (suffix.length) {
      if (suffix[0] === ideaLast) return true;
      if (suffix[0] === ideaFirst) return true;
      if (suffix.length >= 2 && ideaWords.length >= 2) {
        if (suffix[0] + ' ' + suffix[1] === ideaWords[ideaWords.length - 2] + ' ' + ideaLast) return true;
      }
    }

    return false;
  }

  function capitalize(text) {
    if (!text) return text;
    var first = text.charAt(0);
    if (first !== first.toUpperCase()) return first.toUpperCase() + text.slice(1);
    return text;
  }

  function buildTitles(ctx) {
    var cat = CATEGORIES[ctx.category] || CATEGORIES.general;
    var specific = shuffle((cat[ctx.lang] || cat.ar).titles, ctx.rng);
    var shared = shuffle(SHARED_TITLES[ctx.lang], ctx.rng);
    var pool = specific.concat(shared);
    var seen = {};
    var out = [];
    var ideaWords = plainWords(ctx.idea);
    var ideaFirst = ideaWords[0] || '';
    var ideaLast = ideaWords[ideaWords.length - 1] || '';

    for (var i = 0; i < pool.length && out.length < 8; i++) {
      var tpl = pool[i];
      if (repeatsIdea(tpl, ideaWords)) continue;
      var title = capitalize(trimToLength(fillTemplate(tpl, ctx), LIMITS.title));
      var key = title.toLowerCase();
      if (seen[key]) continue;
      seen[key] = 1;
      out.push(title);
    }
    return out;
  }

  function buildHashtags(ctx) {
    var cat = CATEGORIES[ctx.category] || CATEGORIES.general;
    var words = ctx.keywords.slice(0, 3);
    var tags = [];
    var seen = {};
    function addHashtag(raw) {
      var tag = '#' + String(raw).replace(/[\s#]+/g, '');
      var key = tag.toLowerCase();
      if (seen[key]) return;
      seen[key] = 1;
      tags.push(tag);
    }
    for (var i = 0; i < words.length; i++) addHashtag(words[i]);
    var catTags = (cat[ctx.lang] || cat.ar).tags;
    for (var j = 0; j < catTags.length && tags.length < 5; j++) addHashtag(catTags[j]);
    return tags.slice(0, 5);
  }

  function buildDescription(ctx) {
    var cat = CATEGORIES[ctx.category] || CATEGORIES.general;
    var lang = ctx.lang;
    var catText = cat[lang] || cat.ar;
    var lines = [];

    lines.push(fillTemplate(pick(catText.hooks, ctx.rng), ctx));
    lines.push('');

    lines.push(lang === 'ar' ? 'في هذا الفيديو:' : 'In this video:');
    var bullets = shuffle(BULLETS[lang], ctx.rng).slice(0, 4);
    for (var i = 0; i < bullets.length; i++) {
      lines.push('• ' + fillTemplate(bullets[i], ctx));
    }
    lines.push('');

    var plan = chapterPlan(ctx.lengthSec, lang, ctx.topic);
    lines.push(lang === 'ar' ? '⏱ الفصول:' : '⏱ Chapters:');
    for (var c = 0; c < plan.list.length; c++) {
      lines.push(plan.list[c].time + ' ' + plan.list[c].label);
    }
    lines.push(plan.estimated ? CHAP_NOTE.estimate[lang] : CHAP_NOTE.spread[lang]);
    lines.push('');

    lines.push(fillTemplate(catText.cta, ctx));
    lines.push('');
    lines.push(buildHashtags(ctx).join(' '));

    var text = lines.join('\n');
    return text.length > LIMITS.description ? text.slice(0, LIMITS.description) : text;
  }

  function normTagKey(text) {
    var s = String(text || '').toLowerCase();
    s = s.replace(/[\u064B-\u0652\u0670\u0640]/g, '');
    s = s.replace(/[أإآٱ]/g, 'ا').replace(/[ىي]/g, 'ي').replace(/ة/g, 'ه');
    s = s.replace(TAG_CLEAN, ' ');
    return s.replace(/\s+/g, ' ').trim();
  }

  // وسوم: كلمات المستخدم ثم وسوم موضوعية من الفكرة ثم وسوم النوع، بدون تكرار أو حشو
  function buildTags(ctx) {
    var cat = CATEGORIES[ctx.category] || CATEGORIES.general;
    var catTags = (cat[ctx.lang] || cat.ar).tags;
    var noise = {};
    for (var n = 0; n < NOISE_TAGS.length; n++) noise[normTagKey(NOISE_TAGS[n])] = 1;
    var stop = {};
    for (var s = 0; s < TAG_STOP.length; s++) stop[normTagKey(TAG_STOP[s])] = 1;

    var candidates = [];

    var userWords = normalize(ctx.rawKeywords).split(/[,،\n;]+/);
    for (var u = 0; u < userWords.length; u++) {
      var w = normalize(userWords[u]);
      if (w) candidates.push(w);
    }

    var ideaWords = tokenize(ctx.idea);
    var pairs = bigrams(ctx.idea);
    for (var b = 0; b < pairs.length && b < 4; b++) candidates.push(pairs[b]);
    for (var k = 0; k < ideaWords.length && k < 8; k++) candidates.push(ideaWords[k]);

    for (var c = 0; c < catTags.length; c++) candidates.push(catTags[c]);

    var seen = {};
    var tags = [];
    var total = 0;
    for (var i = 0; i < candidates.length; i++) {
      var tag = normalize(String(candidates[i]).replace(/["'<>|]/g, ' ').replace(TAG_CLEAN, ' '));
      if (!tag || tag.length < 2 || tag.length > 45) continue;
      var key = normTagKey(tag);
      if (!key || seen[key] || noise[key]) continue;
      if (key.indexOf(' ') === -1 && stop[key]) continue;
      var addition = (tags.length ? 2 : 0) + tag.length;
      if (total + addition > LIMITS.tags) continue;
      seen[key] = 1;
      tags.push(tag);
      total += addition;
    }

    var text = tags.join(', ');
    return { list: tags, text: text, chars: text.length, remaining: LIMITS.tags - text.length };
  }

  /* ---------- نصوص الصورة المصغرة ---------- */

  // يرتب كلمات الفكرة: الكلمات غير المسبوقة بأداة تعريف أولًا، والأطول أولًا
  function thumbTopics(ctx) {
    var words = tokenize(ctx.rawKeywords).concat(tokenize(ctx.idea));
    var seen = {};
    var clean = [];
    var plain = [];
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      if (seen[w]) continue;
      seen[w] = 1;
      if (/^(ال|لل|بال|كال|وال)/.test(w) && w.length > 3) plain.push(w);
      else clean.push(w);
    }
    var byLength = function (a, b) { return b.length - a.length; };
    return clean.sort(byLength).concat(plain.sort(byLength));
  }

  function fillThumbList(templates, topics, lang) {
    var out = [];
    var seen = {};
    for (var i = 0; i < templates.length && out.length < 4; i++) {
      var tpl = templates[i];
      var fixedWords = plainWords(tpl.replace(/\{t\}/g, ''));
      var tplWords = {};
      for (var f = 0; f < fixedWords.length; f++) tplWords[fixedWords[f]] = 1;
      if (4 - fixedWords.length < 1) continue;
      var topic = '';
      if (tpl.indexOf('{t}') !== -1) {
        for (var k = 0; k < topics.length; k++) {
          if (!tplWords[topics[k]]) { topic = topics[k]; break; }
        }
        if (!topic) continue;
      }
      var text = normalize(tpl.replace(/\{t\}/g, topic)).replace(/\s+([،,.!؟?])/g, '$1');
      if (lang === 'en') text = capitalize(text);
      var key = text.toLowerCase();
      if (!text || seen[key]) continue;
      seen[key] = 1;
      out.push(text);
    }
    return out;
  }

  function buildThumbnails(ctx) {
    var cat = THUMB_CATEGORY[ctx.category] ? ctx.category : 'general';
    var words = thumbTopics(ctx);
    var arTopics = words.filter(function (w) { return /[\u0600-\u06FF]/.test(w); }).slice(0, 4);
    var latin = words.filter(function (w) { return /^[a-z0-9]+$/i.test(w); }).slice(0, 4);
    var out = { ar: [], en: [] };

    out.ar = arTopics.length
      ? fillThumbList([THUMB_CATEGORY[cat].ar].concat(shuffle(THUMB_TEMPLATES.ar, ctx.rng)), arTopics, 'ar')
      : shuffle(THUMB_AR_STANDALONE[cat].slice(), ctx.rng).slice(0, 4);

    out.en = latin.length
      ? fillThumbList([THUMB_CATEGORY[cat].en].concat(shuffle(THUMB_TEMPLATES.en, ctx.rng)), latin, 'en')
      : shuffle(THUMB_EN_STANDALONE[cat].slice(), ctx.rng).slice(0, 4);

    return out;
  }

  /* ---------- التصدير ---------- */

  function buildExport(ctx, res) {
    var ar = ctx.lang === 'ar';
    var catLabel = (CATEGORY_LABELS[ctx.lang] || CATEGORY_LABELS.ar)[ctx.category] || ctx.category;
    var lines = [];
    lines.push(ar ? '# نتيجة فكرة' : '# Fikra result');
    lines.push('');
    lines.push((ar ? '**الفكرة:** ' : '**Idea:** ') + ctx.idea);
    lines.push((ar ? '**نوع المحتوى:** ' : '**Content type:** ') + catLabel);
    lines.push((ar ? '**مدة الفيديو:** ' : '**Video length:** ') + (ctx.lengthSec ? fmtTime(ctx.lengthSec) : (ar ? 'غير محددة' : 'not set')));
    lines.push((ar ? '**التاريخ:** ' : '**Date:** ') + new Date().toISOString().slice(0, 10));
    lines.push('');

    lines.push(ar ? '## العناوين المقترحة' : '## Suggested titles');
    lines.push('');
    for (var i = 0; i < res.titles.length; i++) {
      lines.push((i + 1) + '. ' + res.titles[i]);
    }
    lines.push('');

    lines.push(ar ? '## الوصف' : '## Description');
    lines.push('');
    lines.push('```');
    lines.push(res.description);
    lines.push('```');
    lines.push('');

    lines.push(ar ? '## الفصول (اقتراحات قابلة للتعديل)' : '## Chapters (suggestions to adjust)');
    lines.push('');
    for (var c = 0; c < res.chapters.list.length; c++) {
      lines.push(res.chapters.list[c].time + ' ' + res.chapters.list[c].label);
    }
    lines.push('');

    lines.push(ar ? '## نصوص الصورة المصغرة' : '## Thumbnail text');
    lines.push('');
    lines.push((ar ? '**عربي:** ' : '**Arabic:** ') + res.thumbs.ar.join(' · '));
    lines.push((ar ? '**إنجليزي:** ' : '**English:** ') + res.thumbs.en.join(' · '));
    lines.push('');

    lines.push((ar ? '## الوسوم (' : '## Tags (') + res.tags.chars + ' / ' + LIMITS.tags + (ar ? ' حرفًا)' : ' characters)'));
    lines.push('');
    lines.push(res.tags.text);
    lines.push('');
    lines.push('---');
    lines.push(ar
      ? 'أُنشئت هذه النتيجة بأداة فكرة: قوالب نصية محلية داخل المتصفح، بدون خادم وبدون تتبّع. عدّل النصوص قبل النشر.'
      : 'Generated with Fikra: local text templates running in the browser, no server and no tracking. Edit the text before publishing.');
    return lines.join('\n');
  }

  /* ---------- الواجهة ---------- */

  var els = {};
  var state = {
    lang: 'ar',
    seed: 0,
    last: null,
    result: null,
    exportText: ''
  };

  function $(id) { return document.getElementById(id); }

  function detectLang() {
    var stored = null;
    try { stored = localStorage.getItem(LANG_KEY_STORE); } catch (e) {}
    return stored === 'en' ? 'en' : 'ar';
  }

  function applyLang(lang, skipRender) {
    state.lang = lang === 'en' ? 'en' : 'ar';
    var isAr = state.lang === 'ar';
    document.documentElement.lang = state.lang;
    document.documentElement.dir = isAr ? 'rtl' : 'ltr';

    var nodes = document.querySelectorAll('[data-ar]');
    for (var i = 0; i < nodes.length; i++) {
      var v = nodes[i].getAttribute('data-' + state.lang);
      if (v !== null) nodes[i].textContent = v;
    }
    var phNodes = document.querySelectorAll('[data-ar-ph]');
    for (var j = 0; j < phNodes.length; j++) {
      var p = phNodes[j].getAttribute('data-' + state.lang + '-ph');
      if (p !== null) phNodes[j].setAttribute('placeholder', p);
    }

    els.langToggle.textContent = isAr ? 'EN' : 'عربي';
    els.langToggle.setAttribute('aria-label', isAr ? 'Switch to English' : 'التبديل إلى العربية');
    document.title = isAr
      ? 'فكرة — مولّد عناوين ووصف ووسوم ليوتيوب'
      : 'Fikra — YouTube title, description and tag generator';

    try { localStorage.setItem(LANG_KEY_STORE, state.lang); } catch (e) {}

    renderSaved();

    if (!skipRender && state.last) render();
  }

  function showError(show) {
    els.ideaError.hidden = !show;
    if (show) els.idea.focus();
  }

  function copyText(text, btn) {
    var finish = function () {
      if (!btn) return;
      var original = btn.getAttribute('data-' + state.lang) || btn.textContent;
      btn.classList.add('copied');
      btn.textContent = state.lang === 'ar' ? 'تم النسخ ✓' : 'Copied ✓';
      window.setTimeout(function () {
        btn.classList.remove('copied');
        btn.textContent = original;
      }, 1600);
    };

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(finish, function () {
        fallbackCopy(text);
        finish();
      });
    } else {
      fallbackCopy(text);
      finish();
    }
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
  }

  /* ---------- الأفكار المحفوظة (تخزين محلي فقط) ---------- */

  function readSaved() {
    var raw = null;
    try { raw = localStorage.getItem(SAVED_KEY); } catch (e) { return []; }
    if (!raw) return [];
    try {
      var data = JSON.parse(raw);
      if (!Array.isArray(data)) return [];
      return data.filter(function (x) { return x && typeof x.idea === 'string' && x.idea; });
    } catch (e) {
      return [];
    }
  }

  function writeSaved(list) {
    try { localStorage.setItem(SAVED_KEY, JSON.stringify(list.slice(0, MAX_SAVED))); } catch (e) {}
  }

  function categoryLabel(value) {
    return (CATEGORY_LABELS[state.lang] || CATEGORY_LABELS.ar)[value] || value;
  }

  function formatDate(ts) {
    try {
      return new Date(ts).toLocaleDateString(
        state.lang === 'ar' ? 'ar-MA-u-nu-latn' : 'en-GB',
        { day: 'numeric', month: 'short' }
      );
    } catch (e) {
      return new Date(ts).toISOString().slice(0, 10);
    }
  }

  function saveCurrentIdea() {
    var idea = normalize(els.idea.value);
    if (!idea) return;
    var list = readSaved();
    var entry = {
      id: 'i' + Date.now().toString(36),
      ts: Date.now(),
      idea: idea,
      keywords: normalize(els.keywords.value),
      category: els.category.value,
      length: normalize(els.length.value),
      lang: state.lang,
      seed: state.seed,
      bump: bump
    };
    for (var i = 0; i < list.length; i++) {
      if (normalize(list[i].idea) === idea && list[i].category === entry.category) {
        if (list[i].id) entry.id = list[i].id;
        list.splice(i, 1);
        break;
      }
    }
    list.unshift(entry);
    writeSaved(list);
    renderSaved();
  }

  function restoreIdea(item) {
    els.idea.value = item.idea || '';
    els.keywords.value = item.keywords || '';
    els.length.value = item.length || '';
    if (item.category && CATEGORIES[item.category]) els.category.value = item.category;
    if (item.lang === 'en' || item.lang === 'ar') applyLang(item.lang, true);
    state.seed = item.seed || 0;
    bump = item.bump || 0;
    state.last = { idea: item.idea };
    render();
    saveInputs();
    if (typeof els.results.scrollIntoView === 'function') {
      els.results.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function deleteIdea(id) {
    writeSaved(readSaved().filter(function (item) { return item.id !== id; }));
    renderSaved();
  }

  function clearSaved() {
    writeSaved([]);
    renderSaved();
  }

  function renderSaved() {
    if (!els.savedList) return;
    var list = readSaved();
    els.savedList.innerHTML = '';
    els.savedEmpty.hidden = list.length > 0;
    els.savedClear.disabled = list.length === 0;
    for (var i = 0; i < list.length; i++) {
      (function (item) {
        var li = document.createElement('li');
        li.className = 'saved-item';

        var text = document.createElement('div');
        text.className = 'saved-text';
        var idea = document.createElement('span');
        idea.className = 'saved-idea';
        idea.textContent = item.idea;
        var meta = document.createElement('span');
        meta.className = 'saved-meta';
        meta.textContent = formatDate(item.ts) + ' · ' + categoryLabel(item.category) + (item.length ? ' · ' + item.length : '');
        text.appendChild(idea);
        text.appendChild(meta);

        var actions = document.createElement('div');
        actions.className = 'saved-actions';

        var load = document.createElement('button');
        load.type = 'button';
        load.className = 'copy small';
        load.textContent = t('استرجاع', 'Restore');
        load.addEventListener('click', function () { restoreIdea(item); });

        var del = document.createElement('button');
        del.type = 'button';
        del.className = 'copy small danger';
        del.textContent = t('حذف', 'Delete');
        del.addEventListener('click', function () { deleteIdea(item.id); });

        actions.appendChild(load);
        actions.appendChild(del);
        li.appendChild(text);
        li.appendChild(actions);
        els.savedList.appendChild(li);
      })(list[i]);
    }
  }

  /* ---------- التحميل والتصدير ---------- */

  function exportFilename() {
    var d = new Date();
    return 'fikra-' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-' + pad2(d.getHours()) + pad2(d.getMinutes()) + '.md';
  }

  function downloadText(filename, text) {
    try {
      var blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    } catch (e) {
      copyText(text, null);
    }
  }

  function renderThumbList(el, items) {
    el.innerHTML = '';
    for (var i = 0; i < items.length; i++) {
      (function (text) {
        var li = document.createElement('li');
        var span = document.createElement('span');
        span.className = 'thumb-text';
        span.textContent = text;
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'copy';
        btn.textContent = t('نسخ', 'Copy');
        btn.addEventListener('click', function () { copyText(text, btn); });
        li.appendChild(span);
        li.appendChild(btn);
        el.appendChild(li);
      })(items[i]);
    }
  }

  function buildContext(seed) {
    var idea = normalize(els.idea.value);
    var rawKeywords = normalize(els.keywords.value);
    var words = tokenize(rawKeywords).concat(tokenize(idea));
    return {
      idea: idea,
      topic: shortTopic(idea),
      rawKeywords: rawKeywords,
      keywords: words,
      k1: words[0] || '',
      k2: words[1] || '',
      number: [3, 5, 7, 10][seed % 4],
      category: els.category.value,
      lengthSec: parseLength(els.length.value),
      lang: state.lang,
      rng: makeRng(seed)
    };
  }

  function render() {
    if (!state.last) return;
    var ctx = buildContext(state.seed);

    // العناوين
    var titles = buildTitles(ctx);
    els.titlesList.innerHTML = '';
    var frag = document.createDocumentFragment();
    titles.forEach(function (title, index) {
      var li = document.createElement('li');

      var span = document.createElement('span');
      span.className = 'title-text';
      span.textContent = title;

      var meta = document.createElement('span');
      meta.className = 'title-meta' + (title.length > LIMITS.title ? ' over' : '');
      meta.textContent = (state.lang === 'ar' ? 'عدد الأحرف: ' : 'Characters: ') + title.length + ' / ' + LIMITS.title;
      span.appendChild(meta);

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'copy';
      btn.textContent = state.lang === 'ar' ? 'نسخ' : 'Copy';
      btn.setAttribute('aria-label', (state.lang === 'ar' ? 'نسخ العنوان ' : 'Copy title ') + (index + 1));
      btn.addEventListener('click', function () { copyText(title, btn); });

      li.appendChild(span);
      li.appendChild(btn);
      frag.appendChild(li);
    });
    els.titlesList.appendChild(frag);
    els.titlesCount.textContent = state.lang === 'ar'
      ? titles.length + ' عناوين'
      : titles.length + ' titles';

    // الوصف
    var description = buildDescription(ctx);
    els.descOutput.value = description;
    els.descCounter.textContent = (state.lang === 'ar' ? 'عدد الأحرف: ' : 'Characters: ') + description.length + ' / ' + LIMITS.description;
    els.descCounter.className = 'counter' + (description.length > LIMITS.description ? ' over' : '');

    // الوسوم
    var tags = buildTags(ctx);
    els.tagsOutput.value = tags.text;
    els.tagsCounter.textContent = t(
      'عدد الأحرف: ' + tags.chars + ' / ' + LIMITS.tags + ' — ' + tags.list.length + ' وسمًا، والمتبقي ' + tags.remaining + ' حرفًا',
      'Characters: ' + tags.chars + ' / ' + LIMITS.tags + ' — ' + tags.list.length + ' tags, ' + tags.remaining + ' left'
    );
    els.tagsCounter.className = 'counter' + (tags.chars > LIMITS.tags ? ' over' : '');

    // الفصول
    var chapters = chapterPlan(ctx.lengthSec, state.lang, ctx.topic);
    els.chaptersList.innerHTML = '';
    for (var ch = 0; ch < chapters.list.length; ch++) {
      var chLi = document.createElement('li');
      var chTime = document.createElement('span');
      chTime.className = 'chapter-time';
      chTime.textContent = chapters.list[ch].time;
      var chLabel = document.createElement('span');
      chLabel.className = 'chapter-label';
      chLabel.textContent = chapters.list[ch].label;
      chLi.appendChild(chTime);
      chLi.appendChild(chLabel);
      els.chaptersList.appendChild(chLi);
    }
    els.chaptersNote.textContent = chapters.estimated ? CHAP_NOTE.estimate[state.lang] : CHAP_NOTE.spread[state.lang];

    // نصوص الصورة المصغرة
    var thumbs = buildThumbnails(ctx);
    renderThumbList(els.thumbAr, thumbs.ar);
    renderThumbList(els.thumbEn, thumbs.en);
    els.thumbCount.textContent = t(
      (thumbs.ar.length + thumbs.en.length) + ' خيارًا',
      (thumbs.ar.length + thumbs.en.length) + ' options'
    );

    state.result = { titles: titles, description: description, chapters: chapters, thumbs: thumbs, tags: tags };
    state.exportText = buildExport(ctx, state.result);
    els.exportInfo.textContent = t(
      'حجم الملف: ' + state.exportText.length + ' حرفًا',
      'File size: ' + state.exportText.length + ' characters'
    );

    els.results.hidden = false;
    els.regenerate.disabled = false;
  }

  function generate(nextSeed) {
    var idea = normalize(els.idea.value);
    if (!idea) {
      showError(true);
      return;
    }
    showError(false);

    var base = hashSeed(idea + '|' + normalize(els.keywords.value) + '|' + els.category.value + '|' + state.lang);
    state.seed = nextSeed ? (base + nextSeed * 2654435761) >>> 0 : base;
    state.last = { idea: idea };

    render();
    saveInputs();
    saveCurrentIdea();

    if (!nextSeed && typeof els.results.scrollIntoView === 'function') {
      els.results.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  var bump = 0;

  function saveInputs() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        idea: els.idea.value,
        keywords: els.keywords.value,
        category: els.category.value,
        length: els.length.value
      }));
    } catch (e) {}
  }

  function restoreInputs() {
    var raw = null;
    try { raw = localStorage.getItem(STORAGE_KEY); } catch (e) {}
    if (!raw) return;
    try {
      var data = JSON.parse(raw);
      if (data && typeof data.idea === 'string') {
        els.idea.value = data.idea;
        els.keywords.value = data.keywords || '';
        els.length.value = data.length || '';
        if (data.category && CATEGORIES[data.category]) els.category.value = data.category;
      }
    } catch (e) {}
  }

  function init() {
    els.idea = $('idea');
    els.keywords = $('keywords');
    els.category = $('category');
    els.length = $('length');
    els.generate = $('generate');
    els.regenerate = $('regenerate');
    els.reset = $('reset');
    els.results = $('results');
    els.titlesList = $('titles-list');
    els.titlesCount = $('titles-count');
    els.descOutput = $('desc-output');
    els.descCounter = $('desc-counter');
    els.tagsOutput = $('tags-output');
    els.tagsCounter = $('tags-counter');
    els.chaptersList = $('chapters-list');
    els.chaptersNote = $('chapters-note');
    els.thumbAr = $('thumb-ar');
    els.thumbEn = $('thumb-en');
    els.thumbCount = $('thumb-count');
    els.exportInfo = $('export-info');
    els.download = $('download');
    els.copyAll = $('copy-all');
    els.savedList = $('saved-list');
    els.savedEmpty = $('saved-empty');
    els.savedClear = $('saved-clear');
    els.ideaError = $('idea-error');
    els.langToggle = $('lang-toggle');

    applyLang(detectLang(), true);
    restoreInputs();

    els.generate.addEventListener('click', function () {
      bump = 0;
      generate(0);
    });

    els.regenerate.addEventListener('click', function () {
      bump += 1;
      generate(bump);
    });

    els.reset.addEventListener('click', function () {
      els.idea.value = '';
      els.keywords.value = '';
      els.length.value = '';
      els.results.hidden = true;
      els.regenerate.disabled = true;
      state.last = null;
      state.result = null;
      state.exportText = '';
      bump = 0;
      showError(false);
      saveInputs();
      els.idea.focus();
    });

    els.langToggle.addEventListener('click', function () {
      applyLang(state.lang === 'ar' ? 'en' : 'ar');
    });

    els.idea.addEventListener('input', function () {
      if (normalize(els.idea.value)) showError(false);
    });

    els.idea.addEventListener('keydown', function (event) {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        bump = 0;
        generate(0);
      }
    });

    var copyButtons = document.querySelectorAll('[data-copy]');
    for (var i = 0; i < copyButtons.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var target = btn.getAttribute('data-copy');
          var text = '';
          if (target === 'desc') {
            text = els.descOutput.value;
          } else if (target === 'tags') {
            text = els.tagsOutput.value;
          } else if (target === 'chapters' && state.result) {
            text = state.result.chapters.list.map(function (ch) {
              return ch.time + ' ' + ch.label;
            }).join('\n');
          }
          if (text) copyText(text, btn);
        });
      })(copyButtons[i]);
    }

    els.download.addEventListener('click', function () {
      if (state.exportText) downloadText(exportFilename(), state.exportText);
    });

    els.copyAll.addEventListener('click', function () {
      if (state.exportText) copyText(state.exportText, els.copyAll);
    });

    els.savedClear.addEventListener('click', function () {
      if (readSaved().length) clearSaved();
    });

    renderSaved();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
