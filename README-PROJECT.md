# The Journey to Bethlehem — رحلة إلى بيت لحم

مسابقة جماعية تفاعلية لطلاب المرحلة الثانوية، مستوحاة من أحداث ميلاد السيد المسيح. تُعرض على شاشة كبيرة (بروجكتور)، ويقودها مقدم من لوحة تحكم منفصلة.

**One Star. One Journey. One Extraordinary Night.**

---

## 틈 기술 스택 (Technical Stack)

- [Next.js 16](https://nextjs.org/) (App Router)
- [TypeScript](https://www.typescriptlang.org/)
- [Tailwind CSS v4](https://tailwindcss.com/)
- [Framer Motion](https://www.framer.com/motion/)
- HTML5 Video/Audio APIs

---

## هيكل المشروع (Project Structure)

```
AI/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── page.tsx            # Landing / Opening screen
│   │   ├── organizer/          # لوحة التحكم (المقدم)
│   │   │   ├── page.tsx        # لوحة التحكم الرئيسية
│   │   │   ├── layout.tsx      # AudioManagerProvider wrapper
│   │   │   ├── setup/          # إعداد الجلسة والفرق
│   │   │   └── control/        # التحكم بالتحدي والمؤقت والنقاط
│   │   ├── display/            # شاشة العرض للجمهور (البروجكتور)
│   │   ├── map/                # خريطة المراحل
│   │   └── results/            # النتائج النهائية
│   ├── components/
│   │   ├── media/              # VideoPlayer, AudioManager
│   │   ├── challenges/         # ChallengeScreen
│   │   ├── stages/             # StageIntro
│   │   ├── leaderboard/        # Leaderboard
│   │   └── ...
│   ├── features/game/
│   │   ├── types/              # TypeScript domain types
│   │   ├── services/           # game-engine.ts (pure domain logic)
│   │   └── hooks/              # use-game-state.ts (React hook + localStorage)
│   ├── content/
│   │   ├── stages/             # 7 stage definitions (Nativity story)
│   │   └── questions/          # 42 questions (6 per stage)
│   └── lib/
│       ├── media/              # manifest, preload
│       └── snowflakes.ts
├── public/media/               # video/, audio/, images/ (placeholders)
├── vitest.config.ts            # Test configuration
└── package.json
```

---

## التشغيل السريع (Quick Start)

### المتطلبات
- Node.js 18+ و npm

### التثبيت والتشغيل
```bash
# انتقل إلى مجلد المشروع
cd "D:\Desktop\web projects\المسابقه\The_Journey_to_Bethlehem_AI_Docs\AI"

# تثبيت التبعيات
npm install

# تشغيل بيئة التطوير
npm run dev

# بناء للإنتاج
npm run build

# تشغيل الإنتاج
npm start

# فحص النوعية (lint + typecheck + tests)
npm run lint
npx tsc --noEmit
npm run test
```

سيتم تشغيل التطبيق على `http://localhost:3000`.

---

## كيفية إدارة المسابقة

### الشاشة الرئيسية (Landing)
- افتح `http://localhost:3000`
- انقر على "Start Journey" للانتقال إلى لوحة التحكم

### لوحة التحكم (Organizer)
- الرابط: `http://localhost:3000/organizer`
- استخدم "إعداد الجلسة" لتحديد عدد الفرق (افتراضي: 4) وأسمائها
- استخدم "التحكم بالتحدي" لاختيار الأسئلة، بدء المؤقت، واعتماد الإجابات
- استخدم لوحة النقاط لإضافة وخصم النقاط مع خاصية التراجع (Undo)

### شاشة العرض (Display / المشروع)
- الرابط: `http://localhost:3000/display`
- افتح هذه الصفحة في متصفح منفصل أو نافذة أخرى موصلة بالبروجكتور
- تتزامن تلقائيًا مع لوحة التحكم عبر localStorage (لا تحتاج إنترنت)

### خريطة المراحل
- الرابط: `http://localhost:3000/map`
- عرض المراحل السبعة وتقدم الرحلة

### النتائج النهائية
- الرابط: `http://localhost:3000/results`
- عرض ترتيب الفرق والفائز

---

## الميزات الرئيسية

- ✅ 7 مراحل قصة من البشارة إلى النجمة الأخيرة، مع مراجع كتابية
- ✅ 42 سؤالاً (6 لكل مرحلة: 2 سهلة، 2 متوسطة، 1 صعبة، 1 خاصة)
- ✅ 4 فرق افتراضية، قابلة للتخصيص (أسماء وألوان)
- ✅ مؤقت قابل للتحكم (15/30/45/60 ثانية) مع إيقاف واستئناف
- ✅ نظام نقاط مع خاصية التراجع وسجل الأحداث (Score Events)
- ✅ مساعدات Power-Ups (50/50، وقت إضافي، مضاعفة النقاط، فرصة ثانية)
- ✅ كسر التعادل بسؤال تفاضلي
- ✅ حفظ تلقائي في المتصفح (localStorage) — لا يُفقد التقدم عند تحديث الصفحة
- ✅ مزامنة بين علامات التبويب (Organizer و Display)
- ✅ مشغل فيديو مع ملصق، تحميل، تخطي، إعادة تشغيل، ومعالجة الأخطاء
- ✅ مدير صوت مركزي (موسيقى، تعليق صوتي، مؤثرات، أجواء)
- ✅ واجهة سينمائية مع سقوط الثلج، إضاءة ذهبية، وخط عربي (Cairo/Tajawal)
- ✅ دعم RTL والخط العربي من اليوم الأول
- ✅ دعم Reduced Motion للوصول (Accessibility)

---

## المحتوى الكتابي (Biblical Content)

جميع الأسئلة والمراجع مستمدة من الأناجيل:
- البشارة: لوقا 1: 26–38
- الرحلة والميلاد والرعاة: لوقا 2: 1–20
- المجوس: متى 2: 1–12

يتم الحفاظ على دقة المحتوى وعدم دمج أحداث الرعاة والمجوس في مشهد واحد، وعدم تحديد عدد المجوس بثلاثة (النص لا يحدد عدد الأشخاص).

---

## الأصول الوسائطية (Media Assets)

المجلد `public/media/` يحتوي على مساحات احتياطية (placeholders). للاستخدام الفعلي، أضف الملفات التالية:

```
public/media/video/   # opening.mp4, annunciation.mp4, journey.mp4, ...
public/media/audio/   # annunciation.mp3, correct.mp3, wrong.mp3, ...
public/media/images/  # stage-poster.jpg, annunciation.jpg, ...
```

راجع `The_Journey_to_Bethlehem_Audio_Visual_Production_Brief.md` لقائمة الأصول الكاملة (سيتم提供ها بشكل منفصل).

---

## اختبار الجودة (Quality Gates)

```bash
# الفحص النوعي
npm run lint

# فحص أنواع TypeScript
npx tsc --noEmit

# تشغيل الاختبارات
npm run test

# بناء الإنتاج
npm run build
```

---

## ملاحظات التطوير

- لا توجد قاعدة بيانات أو نظام حسابات في النسخة الأولى (MVP)
- جميع البيانات تُحفظ محليًا في المتصفح (localStorage)
- Supabase مؤجل للنسخ المستقبلية (وضع الجهازين)
- التصميم مخصص لشاشة 1920×1080 (16:9) للبروجكتور
- الخط العربي (Cairo/Tajawal) مع اتجاه RTL

---

## الرخصة

مخصص للاستخدام في الفعاليات الكنسية والمدرسية. تأكد من الحصول على تراخيص مناسبة لأي أصول صوتية أو مرئية تضاف إلى المشروع.
