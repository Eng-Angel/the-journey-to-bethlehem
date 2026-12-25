# 06 — Audio / Video Experience

## الهدف

الميديا جزء من السرد وليست زينة فقط. كل مرحلة يمكن أن تبدأ بمشهد فيديو وتعليق صوتي وموسيقى مناسبة، ثم تنتقل إلى التحدي.

يوجد ملف إنتاج منفصل باسم `The_Journey_to_Bethlehem_Audio_Visual_Production_Brief.md` يحتوي على قائمة الأصول التفصيلية ونصوص التعليق الصوتي ومواصفات التسليم. يجب الرجوع إليه عند تجهيز الملفات.

## أنواع الأصول

- Stage intro videos.
- Main opening video.
- Finale video.
- Winter background loops.
- Background music.
- Scene-specific music.
- Voice-over recordings.
- Gameplay sound effects.
- Transition effects.
- Video posters/thumbnails.

## مشاهد الفيديو

1. Opening — بداية الرحلة.
2. Annunciation — البشارة.
3. Journey — الرحلة إلى بيت لحم.
4. No Room — لا موضع لهما.
5. Nativity — ليلة الميلاد.
6. Shepherds — الرعاة.
7. Wise Men — المجوس.
8. Finale — اكتشاف النور وإعلان الفائز.
9. Optional winter village loop — خلفية عالم اللعبة.

المدة المعتادة 15–30 ثانية، والافتتاحية والختام 30–45 ثانية تقريبًا.

## Audio Manager

أنشئ خدمة مركزية للتحكم في:
- Background music.
- Voice-over.
- Sound effects.
- Scene ambience.
- Master volume.
- Mute / Unmute.
- Stop all.
- Fade in / Fade out.
- Crossfade عند الانتقال بين الموسيقى إذا كان مناسبًا.

لا تنشئ Audio object جديدًا بلا داعٍ مع كل render. أدر دورة حياة الموارد بعناية.

## Video Player

المتطلبات:
- تشغيل Fullscreen.
- Poster قبل التشغيل.
- Loading indicator.
- Error fallback.
- Skip للمقدم.
- Replay.
- Ended callback للانتقال للمرحلة.
- عدم الاعتماد على autoplay غير المسموح به من المتصفح.
- عدم تعطيل بقية المسابقة عند فشل الفيديو.

## التحكم في الصوت

- لا تبدأ الصوت قبل أول تفاعل مستخدم بسبب سياسات المتصفحات.
- مستويات مستقلة للموسيقى والتعليق والمؤثرات.
- زر Mute واضح.
- لا تشغّل موسيقى خلفية فوق Voice Over بمستوى يضعف وضوح الكلام.
- لا تكرر مؤثرات مزعجة بكثرة.
- لا تجعل صوت الفوز أعلى بشكل مؤذٍ.

## الأداء والتخزين

- استخدم MP4/H.264 للفيديو الأساسي، مع WebM عند الحاجة.
- 1920×1080 و16:9 للشاشة الرئيسية.
- استخدم poster وpreload مناسبًا.
- لا تحمّل كل الفيديوهات دفعة واحدة.
- حمّل الفيديو التالي مسبقًا عند توفر مساحة ووقت.
- وفّر نسخة منخفضة الحجم عند الحاجة.
- في حال ضعف الإنترنت، يجب أن تكون الأصول المهمة متاحة محليًا أو مخزنة مسبقًا.

## حقوق الاستخدام

لا تستخدم موسيقى أو فيديو أو ترانيم تجارية دون إذن مناسب. سجّل المصدر والترخيص لكل أصل في `ASSET_CREDITS.csv`. لا تعتبر أن الملف مجاني التنزيل يعني أنه مجاني للعرض العام أو إعادة الاستخدام.
