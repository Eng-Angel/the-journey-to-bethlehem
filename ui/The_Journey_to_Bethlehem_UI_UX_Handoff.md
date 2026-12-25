# The Journey to Bethlehem — UI/UX Design Handoff

## 1. Purpose
This document is the implementation reference for the complete visual redesign of **The Journey to Bethlehem**. The accompanying visual mockup is the visual source of truth for the overall art direction and screen composition. Implement the design in the existing Next.js application; do not rebuild gameplay or change game rules.

**Audience:** High-school students.  
**Experience:** Premium, cinematic, atmospheric, biblical Christmas journey — never childish, cartoonish, or overly gamified.  
**Primary display:** 1920×1080 projector (16:9).  
**Language:** Arabic-first, RTL, with clean support for English labels where already needed.

## 2. Creative Direction
Build a quiet, beautiful winter night around Bethlehem:
- Deep midnight-blue sky, distant hills, a small warm-lit Bethlehem village.
- A clear guiding star and restrained celestial details.
- Snowfall used gently, not as visual noise.
- Warm candlelight and muted gold for important actions and highlights.
- Dark walnut / deep navy surfaces with subtle parchment accents.
- Cinematic scene transitions and layered depth.
- Elegant, confident typography with generous spacing.

Avoid:
- Children's-game illustration styles, mascots, toy-like cards.
- Neon colors, excessive gradients, excessive glow, thick outlines.
- Too many decorative elements competing with the question.
- Generic SaaS dashboard styling on the audience display.

## 3. Design Tokens

### Colors
| Token | Value | Usage |
|---|---|---|
| Midnight | `#081426` | Main background |
| Deep Navy | `#10243A` | Secondary background / panels |
| Night Blue | `#172D45` | Elevated cards |
| Warm Gold | `#D6AD62` | Primary actions, active states, star |
| Candlelight | `#F4D9A0` | Soft highlights |
| Snow | `#F5F7FA` | Main text on dark surfaces |
| Parchment | `#E9DFC9` | Light content surfaces / secondary text |
| Pine | `#173D35` | Success / selected positive states |
| Burgundy | `#762D3B` | Wrong answer / danger |
| Muted Slate | `#8795A6` | Secondary text |

Use gold sparingly. Contrast and readability take priority over decoration.

### Typography
- Arabic: Cairo or Tajawal. Prefer Cairo for headings and Tajawal for UI/body if both are available.
- Headings: confident, medium/semibold, not excessively bold.
- Question text: large and highly legible from a distance.
- Supporting text: muted but accessible.
- Use consistent line-height and avoid cramped Arabic text.

### Shape, depth, and spacing
- Card radius: 16–22px.
- Buttons: 12–16px radius, clear hover/focus/disabled states.
- Borders: subtle, low-contrast; avoid heavy outlines.
- Shadows: soft, deep navy shadows; gold glow only for key moments.
- Use an 8px spacing rhythm; keep layouts spacious.
- Use consistent icon stroke weight and avoid mixing icon styles.

## 4. Screen Specifications

### A. Opening / Title Screen
**Purpose:** Establish the story and atmosphere before the host starts.
- Full-screen cinematic Bethlehem-at-night background.
- Main title: “رحلة إلى بيت لحم” with a small English subtitle “THE JOURNEY TO BETHLEHEM”.
- Guiding star as the visual focal point.
- One prominent gold action: “ابدأ الرحلة”.
- Secondary discreet action for sound settings.
- Keep all text away from busy background areas; use a subtle dark overlay for contrast.
- Opening should feel like a film title sequence, not a landing-page hero.

### B. Journey Map / Stage Selection
**Purpose:** Let the audience understand the journey and current progress.
- A winding illuminated path through a restrained Bethlehem winter landscape.
- Seven distinct story stops: البشارة، الرحلة إلى بيت لحم، لا موضع لهما، الميلاد، الرعاة، المجوس، التحدي النهائي.
- Current stage is highlighted with a warm gold light.
- Completed stages are subtly marked; locked stages remain visible but subdued.
- Stage labels must remain readable and not overlap decorative scenery.
- Organizer can select/advance stages from their control view.

### C. Audience Question Screen
**Purpose:** Make the question the clearest element on the projector.
- Persistent small top bar: stage name, challenge number, and team/round context when relevant.
- Large centered question panel with strong hierarchy.
- Four answer choices in a balanced 2×2 grid for multiple choice.
- Large Arabic answer labels and generous click/tap targets.
- Timer is visually clear but secondary to the question.
- Keep the background atmospheric and low contrast behind content.
- Correct/wrong feedback uses Pine/Burgundy with a short restrained animation.
- Do not reveal the answer before the organizer confirms it.

### D. Organizer Console
**Purpose:** Give the host fast, reliable control without clutter.
- Separate, functional control layout; it may be more information-dense than the projector.
- Header with game status, current stage, and quick actions.
- Main area: current question/challenge and answer options.
- Team score panel with clear team names, colors, and score controls.
- Obvious actions: reveal answer, award points, mark correct/wrong, next challenge, previous, pause, skip, replay media.
- Media controls grouped together: narration, video, music, SFX, mute, volume.
- Confirm destructive actions such as reset/new game.
- Controls must be usable quickly during a live event; avoid tiny buttons and hidden critical actions.

### E. Results / Victory Screen
**Purpose:** Deliver a memorable ending.
- Return to the cinematic Bethlehem night environment.
- Winner receives a warm gold spotlight / star treatment.
- Show team rankings and scores clearly.
- Use restrained celebratory particles or light, not confetti overload.
- Include “الرحلة اكتملت” and a clear restart/new game action for organizer only.

## 5. Responsive and Display Rules
- `/display` is optimized for 16:9 at 1920×1080 and should scale down gracefully.
- `/organizer` must work on a laptop screen and remain usable at narrower widths.
- Keep the audience display free of organizer-only controls.
- Ensure RTL layout, Arabic punctuation, and number alignment are deliberate.
- Do not let decorative background animation reduce text legibility or frame rate.

## 6. Motion and Interaction
Use Framer Motion already present in the project:
- Scene changes: gentle cinematic fade / slow parallax.
- Cards and buttons: subtle hover and press feedback.
- Stage activation: restrained star glow / path illumination.
- Answer feedback: short, clear state transition.
- Snow: low-density, slow movement; respect reduced-motion preferences.
- Avoid constant pulsing, bouncing, spinning, or distracting movement.

Respect `prefers-reduced-motion`. Motion must never delay the host's controls or gameplay.

## 7. Component Direction
Build reusable components consistent with the tokens:
- `CinematicBackground`
- `StarMotif`
- `SceneHeader`
- `PrimaryButton` / `SecondaryButton`
- `GlassPanel` (use sparingly, with sufficient opacity)
- `StageNode` / `JourneyPath`
- `QuestionPanel`
- `AnswerOption`
- `CountdownTimer`
- `TeamScoreCard`
- `OrganizerToolbar`
- `MediaControlGroup`
- `ResultsPodium`

Use the existing component conventions where possible. Do not duplicate components or introduce a second design system.

## 8. Implementation Constraints
- Preserve all existing game logic, scoring rules, power-ups, stage content, and localStorage persistence.
- Preserve `/organizer`, `/display`, `/map`, and `/results` routes unless the existing architecture requires a justified adjustment.
- Keep the current stack: Next.js App Router, TypeScript, Tailwind CSS, Framer Motion.
- Do not add Supabase or two-device synchronization in this redesign.
- Keep media integration intact. Missing media must still fall back gracefully.
- Do not replace real content with placeholder content.
- Do not make the application depend on external image URLs at runtime. Use supplied local assets where appropriate.
- Avoid unrelated refactors.

## 9. Acceptance Checklist
- The opening, map, question, organizer, and results screens follow one coherent visual system.
- `/display` is legible from a distance on a 1920×1080 projector.
- `/organizer` supports fast live operation without clutter.
- Arabic RTL is correct across all screens.
- All existing interactions and game rules still work.
- Media playback and fallbacks still work.
- Responsive behavior is verified.
- Keyboard focus and visible focus states are present.
- Reduced-motion preference is respected.
- Run lint, typecheck, tests, and production build; fix regressions before completion.

## 10. Required Agent Workflow
1. Inspect the current application and identify the existing components/routes.
2. Review the accompanying visual mockup and this handoff document.
3. Map each mockup screen to the existing route/components.
4. Present a short implementation plan before editing.
5. Implement the design in coherent phases, starting with shared tokens and background primitives.
6. Verify the app after each phase.
7. Do not silently omit any screen; report any mismatch between the mockup and existing functionality.
8. At completion, provide a concise screen-by-screen summary and test/build results.
