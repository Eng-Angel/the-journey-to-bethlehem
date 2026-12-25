# 03 — System Architecture

## التقنية المقترحة

هذه اختيارات مبدئية، وعلى الـ Agent فحص المستودع الحالي أولًا قبل إنشاء مشروع جديد أو تغيير الإصدارات.

- Next.js App Router
- TypeScript
- Tailwind CSS
- Framer Motion للحركة
- Supabase اختياري لحفظ الجلسات وRealtime إذا احتجنا أكثر من شاشة/جهاز
- HTML5 Video / Audio APIs لتشغيل الوسائط

إذا كان المشروع جديدًا، استخدم الإصدارات المستقرة المتوافقة وقت التنفيذ، ولا تثبّت إصدارًا قديمًا لمجرد وروده في هذه الوثيقة.

## مبدأ المعمارية

افصل بين:
1. **Game Domain:** قواعد المسابقة والفرق والنقاط والمراحل.
2. **Presentation:** شاشات العرض والمكونات.
3. **Organizer Operations:** أوامر المقدم.
4. **Media System:** تشغيل الفيديو والصوت.
5. **Persistence / Realtime:** حفظ الحالة ومزامنتها.

لا تضع قواعد اللعب داخل مكونات UI.

## تقسيم المسارات المقترح

```text
app/
  (public)/
    page.tsx
  (game)/
    display/page.tsx
    map/page.tsx
    results/page.tsx
  organizer/
    page.tsx
    setup/page.tsx
    control/page.tsx
  api/                    # فقط عند الحاجة

components/
  layout/
  world/
  stages/
  challenges/
  leaderboard/
  organizer/
  media/

features/
  game/
    domain/
    services/
    hooks/
    types/
  teams/
  challenges/
  media/

content/
  stages/
  questions/
  narration/

lib/
  supabase/
  audio/
  video/
  validation/

public/
  media/
    video/
    audio/
    images/
```

عدّل هذا التقسيم إذا كان المشروع الموجود له بنية سليمة بالفعل؛ لا تعِد هيكلته بلا داعٍ.

## Domain Models الأساسية

- GameSession
- Team
- Stage
- Challenge
- Question
- AnswerOption
- ScoreEvent
- PowerUp
- MediaAsset
- GameSettings

استخدم TypeScript types أو schemas واضحة، وتجنب `any`.

## Game State

الحالة الأساسية المقترحة:

```ts
type GameStatus = "setup" | "intro" | "in_progress" | "paused" | "finished";

type ChallengeStatus = "locked" | "ready" | "active" | "revealed" | "completed";

interface GameState {
  sessionId: string;
  status: GameStatus;
  currentStageId: string | null;
  currentChallengeId: string | null;
  teams: Team[];
  scores: Record<string, number>;
  timerEndsAt: string | null;
  isPaused: boolean;
}
```

هذا نموذج مبدئي، حسّنه حسب التطبيق الفعلي.

## إدارة الحالة

- استخدم state management بسيطًا في البداية.
- اجعل Game Engine مسؤولًا عن انتقالات الحالة والتحقق من الأوامر.
- لا تجعل شاشة العرض تكتب النتائج مباشرة.
- كل تعديل نقاط يجب أن ينتج ScoreEvent يمكن مراجعته.
- امنع تكرار تنفيذ نفس الأمر عند إعادة الإرسال.

## وضع جهاز واحد ووضع شاشتين

### MVP — جهاز واحد
يمكن تشغيل Organizer وAudience Display من نفس التطبيق/المتصفح، مع وضع عرض منفصل أو نافذة ثانية إذا كان ذلك مناسبًا.

### Optional — جهازان
إذا كان العرض على جهاز آخر:
- استخدم Supabase Realtime أو قناة WebSocket موثوقة.
- Organizer هو مصدر الأوامر.
- Audience Display يقرأ الحالة ويعرضها.
- تحقّق من صلاحيات أوامر الكتابة.
- أضف reconnect وحالة انقطاع الاتصال.

## مبادئ الأمان والاعتمادية

- لا تضع مفاتيح Supabase السرية في Client.
- لا تسمح لشاشة العرض بتعديل النقاط.
- تحقّق من كل مدخلات لوحة التحكم.
- لا تعتمد على ساعة المتصفح وحدها لمزامنة مؤقت بين جهازين؛ استخدم timestamp لنهاية المؤقت.
- وفّر fallback إذا تعطل اتصال Realtime.
- لا تجعل فشل تحميل فيديو يمنع إكمال المسابقة؛ وفر زر تخطي وصورة Poster.
