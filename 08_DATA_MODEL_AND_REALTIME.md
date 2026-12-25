# 08 — Data Model & Realtime

## مبدأ التخزين

لا تحتاج النسخة الأولى إلى Backend معقد إذا كانت المسابقة على جهاز واحد. ابدأ بحالة محلية قابلة للحفظ، ثم أضف Supabase عند الحاجة إلى مشاركة الحالة بين أجهزة أو حفظ جلسات متعددة.

## الكيانات

### GameSession
- id
- title
- status
- currentStageId
- currentChallengeId
- settings
- createdAt
- updatedAt
- finishedAt

### Team
- id
- sessionId
- name
- color
- avatar
- createdAt

### Stage
- id
- title
- titleAr
- description
- order
- bibleReference
- introVideo
- musicTrack

### Challenge
- id
- stageId
- type
- title
- order
- difficulty
- points
- timeLimitSeconds
- content

### ScoreEvent
- id
- sessionId
- teamId
- delta
- reason
- challengeId
- createdAt
- undoneAt

### PowerUpUsage
- id
- sessionId
- teamId
- powerUpType
- challengeId
- usedAt

### MediaAsset
- id
- type
- path
- duration
- mimeType
- licenseSource
- metadata

## قواعد البيانات

إذا استُخدم Supabase:
- صمم الجداول وفق الكيانات السابقة دون تخزين الحالة كلها في حقل JSON واحد إذا كانت تحتاج استعلامات.
- أضف Foreign Keys وIndexes المناسبة.
- استخدم RLS عند وجود اتصال خارجي.
- لا تكشف Service Role Key في المتصفح.
- قيّد الكتابة على الجلسة من Organizer فقط.
- اجعل Audience Display قراءة فقط.
- خزّن الأسرار في Environment Variables.

## Realtime

إذا كان العرض على جهاز ثانٍ:
- انشر تغييرات حالة الجلسة.
- انشر تحديثات النقاط.
- انشر أحداث تشغيل الوسائط.
- أضف heartbeat أو حالة اتصال.
- عالج reconnect بإعادة جلب الحالة الكاملة.
- لا تعتمد على وصول كل حدث منفردًا؛ يجب أن يستطيع العميل إعادة المزامنة من snapshot.

## المؤقت

لا تعتمد على عداد ينقص محليًا فقط عند وجود جهازين. خزّن:
- `timerEndsAt`
- `isPaused`
- `remainingSeconds` عند الإيقاف المؤقت

يحسب كل جهاز الوقت المتبقي من timestamp موحد قدر الإمكان.

## العمل دون إنترنت

لنسخة جهاز واحد:
- حمّل الأسئلة والأصول محليًا.
- احفظ حالة الجلسة محليًا.
- لا تجعل بدء اللعبة يتطلب اتصالًا بخدمة خارجية.
- وضّح أن المزامنة السحابية غير متاحة عند انقطاع الإنترنت إذا كانت مفعلة.
