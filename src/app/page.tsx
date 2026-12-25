"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AudioManagerProvider,
  useAudio,
} from "@/components/media/audio-manager";
import { MediaControlGroup } from "@/components/media/media-control-group";
import { useMediaControl } from "@/lib/media/control";
import { CinematicBackground } from "@/components/ui/cinematic-background";
import { StarMotif } from "@/components/ui/star-motif";
import { Icon } from "@/components/ui/icons";
import { ButtonLink, SecondaryButton } from "@/components/ui/buttons";
import { Modal } from "@/components/ui/modal";

type Panel = "story" | "settings" | "exit" | null;

export default function LandingPage() {
  return (
    <AudioManagerProvider>
      <LandingContent />
    </AudioManagerProvider>
  );
}

function LandingContent() {
  const { playSceneAudio, playSfx } = useAudio();
  const { settings } = useMediaControl();
  const [panel, setPanel] = useState<Panel>(null);

  // Opening scene audio (narration + main theme + winter ambience) starts on
  // the first user gesture, queued by the AudioManager until autoplay is allowed.
  useEffect(() => {
    playSceneAudio("opening", { fadeMs: 600 });
  }, [playSceneAudio]);

  const click = (action?: () => void) => {
    try {
      playSfx("button_click");
    } catch {
      // optional
    }
    action?.();
  };

  const replayOpening = () => {
    click(() =>
      playSceneAudio("opening", { restartMusic: true, fadeMs: 400 })
    );
  };

  return (
    <CinematicBackground
      variant="opening"
      overlay="light"
      snowCount={40}
      className="h-screen overflow-hidden"
    >
      <div className="relative flex h-screen w-full flex-col overflow-hidden">
        {/* Top bar: church logo + discreet navigation */}
        <header className="relative z-20 flex items-start justify-between gap-4 p-5 md:p-7">
          <div className="flex items-center gap-3 text-right">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-warm-gold/50 bg-midnight/45 text-warm-gold shadow-[0_6px_18px_rgba(0,0,0,0.4)] backdrop-blur-sm">
              <Icon name="cross" className="h-5 w-5" />
            </span>
            <div>
              <div className="font-display text-base font-bold leading-tight text-candlelight drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] md:text-lg">
                كنيسة الصليب المقدس
              </div>
              <div
                dir="ltr"
                className="font-display text-[10px] uppercase tracking-[0.22em] text-candlelight/70"
              >
                Holy Cross Church
              </div>
            </div>
          </div>

          <nav className="flex items-center gap-2" aria-label="روابط سريعة">
            <Link
              href="/map"
              onClick={() => click()}
              className="inline-flex items-center gap-1.5 rounded-full border border-warm-gold/35 bg-midnight/45 px-3.5 py-2 font-display text-xs font-bold text-candlelight/85 backdrop-blur-sm transition hover:border-warm-gold hover:text-candlelight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-gold"
            >
              <Icon name="map" className="h-4 w-4" />
              خريطة الرحلة
            </Link>
            <Link
              href="/display"
              onClick={() => click()}
              className="inline-flex items-center gap-1.5 rounded-full border border-warm-gold/35 bg-midnight/45 px-3.5 py-2 font-display text-xs font-bold text-candlelight/85 backdrop-blur-sm transition hover:border-warm-gold hover:text-candlelight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-gold"
            >
              <Icon name="media" className="h-4 w-4" />
              شاشة العرض
            </Link>
          </nav>
        </header>

        {/* Faith / Hope / Love signpost */}
        <div
          className="pointer-events-none absolute bottom-10 left-5 z-10 hidden lg:block xl:left-10"
          aria-hidden="true"
        >
          <div className="relative h-44 w-40">
            <span className="absolute left-1/2 top-0 block h-44 w-2.5 -translate-x-1/2 rounded bg-[linear-gradient(90deg,#2a1c12,#4a3524,#2a1c12)] shadow-[0_5px_12px_rgba(0,0,0,0.5)]" />
            <div className="absolute inset-x-0 top-2 flex flex-col items-center gap-2.5">
              <span className="signpost-plank w-28 -rotate-3 rounded-md py-1.5 text-center font-display text-sm font-bold">
                إيمان
              </span>
              <span className="signpost-plank w-28 translate-x-2 rotate-2 rounded-md py-1.5 text-center font-display text-sm font-bold">
                رجاء
              </span>
              <span className="signpost-plank w-28 -rotate-2 rounded-md py-1.5 text-center font-display text-sm font-bold">
                محبة
              </span>
            </div>
          </div>
        </div>

        {/* Center hero: star, ornate title, ribbon tagline, action stack */}
        <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pb-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: "easeOut" }}
            className="flex flex-col items-center"
          >
            <StarMotif className="mb-3 h-16 w-16 md:h-20 md:w-20" />
            <h1 className="text-shadow-deep font-display text-[clamp(3rem,8vw,7.5rem)] font-extrabold leading-[1.15] text-gold-gradient">
              رحلة إلى بيت لحم
            </h1>
            <p
              dir="ltr"
              className="mt-2 font-display text-[11px] font-semibold uppercase tracking-[0.42em] text-candlelight/85 md:text-sm"
            >
              The Journey to Bethlehem
            </p>
            <div className="ribbon mt-6 text-sm md:text-base">
              <span className="mx-2 text-[#6b4a22]" aria-hidden="true">
                ✦
              </span>
              نجم واحد. رحلة واحدة. ليلة استثنائية
              <span className="mx-2 text-[#6b4a22]" aria-hidden="true">
                ✦
              </span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.25, ease: "easeOut" }}
            className="mt-8 flex w-full max-w-[330px] flex-col gap-3"
          >
            <ButtonLink
              href="/organizer/setup"
              size="lg"
              icon="play"
              onClick={() => click()}
              className="w-full rounded-full! py-4 text-lg shadow-[0_12px_30px_rgba(0,0,0,0.45)]"
            >
              ابدأ الرحلة
            </ButtonLink>
            <SecondaryButton
              size="lg"
              icon="book"
              onClick={() => click(() => setPanel("story"))}
              className="w-full rounded-full! py-3.5"
            >
              عن القصة
            </SecondaryButton>
            <SecondaryButton
              size="lg"
              icon="settings"
              onClick={() => click(() => setPanel("settings"))}
              className="w-full rounded-full! py-3.5"
            >
              الإعدادات
            </SecondaryButton>
            <SecondaryButton
              size="lg"
              icon="exit"
              onClick={() => click(() => setPanel("exit"))}
              className="w-full rounded-full! py-3.5"
            >
              خروج
            </SecondaryButton>
          </motion.div>
        </main>

        <footer className="relative z-10 pb-4 text-center font-display text-[10px] uppercase tracking-[0.3em] text-candlelight/45">
          One Star · One Journey · One Extraordinary Night
        </footer>
      </div>

      {/* About the story */}
      <Modal
        open={panel === "story"}
        onClose={() => setPanel(null)}
        title="عن القصة"
        icon="book"
      >
        <div className="space-y-3 text-sm leading-7 text-candlelight/85">
          <p>
            «رحلة إلى بيت لحم» مسابقة تفاعلية جماعية تعيشون فيها أحداث ليلة
            الميلاد الأولى، محطةً بعد محطة: من بشارة الملاك للعذراء مريم، إلى
            الرحلة الطويلة، إلى المذود والرعاة والمجوس، وصولًا إلى النجمة
            الأخيرة.
          </p>
          <p>
            تتنافس الفرق عبر سبع مراحل، وتجيبون عن الأسئلة وتجمعون النقاط
            وتستخدمون المساعدات لتصلوا معًا إلى قلب الحكاية.
          </p>
          <div className="gold-divider my-4" />
          <p className="text-xs text-candlelight/60">
            «وُلد لكم اليوم في مدينة داود مخلّص هو المسيح الرب» — لوقا 2: 11
          </p>
        </div>
      </Modal>

      {/* Sound settings */}
      <Modal
        open={panel === "settings"}
        onClose={() => setPanel(null)}
        title="الإعدادات"
        icon="settings"
      >
        <div className="space-y-4">
          <p className="text-xs text-candlelight/60">
            يُطبَّق الصوت على شاشة العرض وجميع شاشات التحكم تلقائيًا.
          </p>
          <MediaControlGroup mode="settings" />
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={replayOpening}
              className="btn-ghost inline-flex items-center gap-2 rounded-full px-4 py-2 font-display text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-gold"
            >
              <Icon name="refresh" className="h-4 w-4" />
              إعادة الافتتاحية
            </button>
            <span className="text-xs text-candlelight/55">
              {settings.muted ? "الصوت مكتوم حاليًا" : "الصوت مفعّل"}
            </span>
          </div>
        </div>
      </Modal>

      {/* Exit confirmation */}
      <Modal
        open={panel === "exit"}
        onClose={() => setPanel(null)}
        title="إنهاء العرض"
        icon="exit"
        className="max-w-md"
      >
        <p className="text-sm leading-7 text-candlelight/85">
          هل تريد إنهاء شاشة الافتتاح والانتقال إلى لوحة تحكم المنظم؟
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-2.5">
          <SecondaryButton size="sm" onClick={() => setPanel(null)}>
            البقاء هنا
          </SecondaryButton>
          <ButtonLink
            href="/organizer"
            size="sm"
            variant="gold"
            icon="home"
            onClick={() => click()}
          >
            لوحة المنظم
          </ButtonLink>
        </div>
      </Modal>
    </CinematicBackground>
  );
}
