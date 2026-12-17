import { useEffect, useMemo, useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useScroll,
  useTransform,
  type MotionValue,
} from 'motion/react';
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  CalendarCheck,
  Check,
  Compass,
  Eye,
  FileSearch,
  Mail,
  MapPin,
  Send,
  Target,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';
import {
  computeHeroScrollChoreography,
  computeWordTypingTimeline,
} from '../lib/pressbook';

const EASE_EDITORIAL: [number, number, number, number] = [0.22, 1, 0.36, 1];

const HEADLINE_WORDS = [
  { text: 'Know', accent: false },
  { text: 'The', accent: false },
  { text: 'Press.', accent: false },
  { text: 'Own', accent: true },
  { text: 'Your', accent: true },
  { text: 'Connection.', accent: true },
] as const;

const SUBHEADLINE_WORDS =
  'Discover credible journalists. Build meaningful media relationships. Make your story matter.'.split(
    ' ',
  );

interface HeroSequenceSectionProps {
  reducedMotion: boolean;
  scrollProgress?: MotionValue<number>;
  onExploreJournalist: () => void;
  onForAgencies: () => void;
}

export function HeroSequenceSection({
  reducedMotion,
  scrollProgress,
  onExploreJournalist,
  onForAgencies,
}: HeroSequenceSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const fallbackScroll = useMotionValue(0);
  const activeProgress = scrollProgress ?? fallbackScroll;

  // Trigger kinetic word-by-word typing on initial open AND whenever user returns to the tab at top of page
  const [playNonce, setPlayNonce] = useState(0);
  const [typedWordCount, setTypedWordCount] = useState(
    reducedMotion ? HEADLINE_WORDS.length : 0,
  );
  const [typingDone, setTypingDone] = useState(reducedMotion);
  const [heroInteractive, setHeroInteractive] = useState(true);

  const timeline = useMemo(
    () =>
      computeWordTypingTimeline(
        HEADLINE_WORDS.map((w) => w.text),
        260,
        235,
        320,
      ),
    [],
  );

  // Replay headline typing cleanly when browser tab becomes visible again near top of page
  useEffect(() => {
    if (reducedMotion) return;
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && window.scrollY < 160) {
        setPlayNonce((n) => n + 1);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [reducedMotion]);

  // Execute deterministic word-by-word typing timeline
  useEffect(() => {
    if (reducedMotion) {
      setTypedWordCount(HEADLINE_WORDS.length);
      setTypingDone(true);
      return;
    }

    setTypedWordCount(0);
    setTypingDone(false);

    const timers: number[] = [];
    timeline.wordDelaysMs.forEach((delay, index) => {
      const id = window.setTimeout(() => {
        setTypedWordCount(index + 1);
      }, delay);
      timers.push(id);
    });

    const finishId = window.setTimeout(() => {
      setTypingDone(true);
    }, timeline.totalDurationMs + 90);
    timers.push(finishId);

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [reducedMotion, playNonce, timeline]);

  // Toggle pointer-events cleanly so faded hero never blocks clicks on the rising 3D book
  useEffect(() => {
    if (reducedMotion) {
      setHeroInteractive(true);
      return;
    }
    const unsubscribe = activeProgress.on('change', (p) => {
      const { heroOpacity } = computeHeroScrollChoreography(p, false);
      setHeroInteractive(heroOpacity > 0.25);
    });
    return () => unsubscribe();
  }, [activeProgress, reducedMotion]);

  const blobY = useTransform(activeProgress, (p) => (reducedMotion ? 0 : p * 92));
  const heroOpacity = useTransform(
    activeProgress,
    (p) => computeHeroScrollChoreography(p, reducedMotion).heroOpacity,
  );
  const heroY = useTransform(
    activeProgress,
    (p) => computeHeroScrollChoreography(p, reducedMotion).heroY,
  );
  const heroScale = useTransform(
    activeProgress,
    (p) => computeHeroScrollChoreography(p, reducedMotion).heroScale,
  );
  const heroFilter = useTransform(activeProgress, (p) => {
    const blur = computeHeroScrollChoreography(p, reducedMotion).heroBlur;
    return blur > 0.05 ? `blur(${blur}px)` : 'none';
  });
  const scrollCueOpacity = useTransform(activeProgress, (p) =>
    reducedMotion ? 1 : Math.max(0, Math.min(1, 1 - p * 14)),
  );

  return (
    <section
      ref={sectionRef}
      id="hero"
      aria-labelledby="hero-heading"
      data-testid="hero-section"
      className="relative z-10 h-[148svh]"
    >
      <div className="sticky top-0 h-[100svh] pt-12 sm:pt-14 flex items-center justify-center px-4 sm:px-8 lg:px-12 overflow-hidden">
        {/* Subtle Ambient Parallax Blobs — Camel Coat, Rubine & Boho */}
        <motion.div
          style={{ y: blobY }}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="absolute top-[12%] left-[16%] w-[460px] h-[460px] rounded-full bg-[#C6B39A]/[0.11] blur-[135px]" />
          <div className="absolute bottom-[8%] right-[14%] w-[460px] h-[460px] rounded-full bg-[#8D3A3C]/[0.2] blur-[145px]" />
          <div className="absolute top-[36%] left-1/2 -translate-x-1/2 w-[580px] h-[320px] rounded-full bg-[#7B694E]/[0.14] blur-[125px]" />
        </motion.div>

        <motion.div
          data-testid="hero-fade-layer"
          style={{
            opacity: heroOpacity,
            y: heroY,
            scale: heroScale,
            filter: heroFilter,
          }}
          className={`relative z-10 mx-auto max-w-5xl w-full text-center flex flex-col items-center will-change-transform ${
            heroInteractive ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          {/* Beat 1: Word-by-word Typewriter Headline + Persistent Blinking Caret | */}
          <h1
            id="hero-heading"
            data-testid="hero-headline"
            data-typed-words={typedWordCount}
            data-typing-done={typingDone ? 'true' : 'false'}
            className="relative font-modern font-bold text-4xl sm:text-6xl lg:text-[66px] leading-[1.08] tracking-[-0.03em] text-[#F5EFE6] [text-wrap:balance]"
          >
            <span className="sr-only">
              Know The Press. Own Your Connection.
            </span>

            {/* Invisible ghost layer locks exact height to prevent layout shift during typing */}
            <span
              aria-hidden="true"
              className="invisible select-none pointer-events-none block"
            >
              Know The Press. Own Your Connection.
              <span className="inline-block w-[0.16em]" />
            </span>

            {/* Live typed word-by-word layer + continuous blinking vertical caret | */}
            <span
              aria-hidden="true"
              className="absolute inset-0 block text-center"
            >
              {HEADLINE_WORDS.slice(0, typedWordCount).map((word, idx) => (
                <span key={`${playNonce}-${word.text}-${idx}`}>
                  <span
                    className={`hero-word-stamp ${
                      word.accent
                        ? 'bg-gradient-to-r from-[#F0E4D2] via-[#C6B39A] to-[#B0997C] bg-clip-text text-transparent'
                        : 'text-[#F5EFE6]'
                    }`}
                  >
                    {word.text}
                  </span>
                  {idx < typedWordCount - 1 ? ' ' : ''}
                </span>
              ))}
              <span
                data-testid="hero-typing-caret"
                className="hero-typing-caret"
              />
            </span>
          </h1>

          {/* Beat 2: Sub-headline ascends word-by-word from bottom to top right after typing completes */}
          <p
            data-testid="hero-subheadline"
            data-subheadline-state={typingDone ? 'revealed' : 'waiting'}
            className="mt-6 max-w-2xl text-base sm:text-lg lg:text-[20px] leading-relaxed text-[#D4C6B5] font-normal [text-wrap:balance]"
          >
            {SUBHEADLINE_WORDS.map((word, idx) => (
              <span
                key={`${playNonce}-sub-${idx}`}
                className="inline-block overflow-hidden align-bottom py-[0.06em] mr-[0.27em] last:mr-0"
              >
                <motion.span
                  className="inline-block will-change-transform"
                  initial={
                    reducedMotion
                      ? { y: '0%', opacity: 1 }
                      : { y: '118%', opacity: 0 }
                  }
                  animate={
                    typingDone || reducedMotion
                      ? { y: '0%', opacity: 1 }
                      : { y: '118%', opacity: 0 }
                  }
                  transition={
                    reducedMotion
                      ? { duration: 0 }
                      : {
                          duration: 0.56,
                          delay: typingDone ? idx * 0.048 : 0,
                          ease: EASE_EDITORIAL,
                        }
                  }
                >
                  {word}
                </motion.span>
              </span>
            ))}
          </p>

          {/* Beat 3: Dual rounded Camel Coat & Tamarind Glass CTA buttons */}
          <motion.div
            data-testid="hero-ctas"
            initial={reducedMotion ? false : { opacity: 0, y: 18 }}
            animate={
              typingDone || reducedMotion
                ? { opacity: 1, y: 0 }
                : { opacity: 0, y: 18 }
            }
            transition={
              reducedMotion
                ? { duration: 0 }
                : {
                    duration: 0.62,
                    delay: typingDone ? 0.44 : 0,
                    ease: EASE_EDITORIAL,
                  }
            }
            className="mt-9 flex flex-wrap items-center justify-center gap-4"
          >
            <button
              type="button"
              onClick={onExploreJournalist}
              className="pb-btn-primary inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full font-modern font-semibold text-sm tracking-tight hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
            >
              <span>Explore Katalog Media</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onForAgencies}
              className="pb-btn-secondary inline-flex items-center gap-2 px-7 py-3.5 rounded-full font-modern font-medium text-sm tracking-tight hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
            >
              <span>Untuk Agensi PR</span>
            </button>
          </motion.div>
        </motion.div>

        {/* Quiet Editorial Scroll Cue at Bottom of Sticky Hero */}
        {heroInteractive && (
          <motion.div
            aria-hidden="true"
            style={{ opacity: scrollCueOpacity }}
            className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2"
          >
            <motion.div
              initial={reducedMotion ? false : { opacity: 0 }}
              animate={
                typingDone || reducedMotion ? { opacity: 1 } : { opacity: 0 }
              }
              transition={{ duration: 0.6, delay: typingDone ? 0.65 : 0 }}
              className="flex flex-col items-center gap-2.5"
            >
              <span className="font-mono-ui text-[10px] uppercase tracking-[0.24em] text-[#B6A48E]">
                Scroll to Explore
              </span>
              <div className="relative w-px h-8 bg-[#C6B39A]/22 overflow-hidden">
                <span className="hero-scroll-sheen absolute inset-x-0 top-0 h-4 bg-gradient-to-b from-transparent via-[#C6B39A] to-transparent" />
              </div>
            </motion.div>
          </motion.div>
        )}
      </div>
    </section>
  );
}

interface AudiencePathsSectionProps {
  reducedMotion: boolean;
  onStartExploring: () => void;
  onRequestAgencyAccess: () => void;
}

const INDEPENDENT_BENEFITS = [
  'Akses 16 Katalog Media & 80 profil jurnalis terverifikasi',
  'Smart Matching otomatis sesuai desk & topik brief Anda',
  'Pengajuan koneksi & kerja sama resmi via PressConnect',
  'Simpan jurnalis prioritas ke daftar Favorit pribadi',
];

const AGENCY_BENEFITS = [
  'Katalog interaktif 16 media dalam tampilan Rak & 3D Geser',
  'Kalender & penjadwalan PressCon lengkap dengan status agenda',
  'Pantau histori kolaborasi & ekspor laporan Riwayat (CSV)',
  'Koordinasi satu pintu bersama Meja Agensi Temu Media Corp.',
];

export function AudiencePathsSection({
  reducedMotion,
  onStartExploring,
  onRequestAgencyAccess,
}: AudiencePathsSectionProps) {
  return (
    <section
      id="for-agencies"
      aria-labelledby="audience-heading"
      className="scroll-mt-24 relative bg-gradient-to-b from-[#1B070A] via-[#250A0E] to-[#21080C] py-20 lg:py-28 overflow-hidden"
    >
      {/* Ambient soft background blobs — Boho & Rubine */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -top-20 left-[12%] w-[440px] h-[440px] rounded-full bg-[#7B694E]/[0.14] blur-[135px]" />
        <div className="absolute -bottom-24 right-[10%] w-[480px] h-[480px] rounded-full bg-[#8D3A3C]/[0.2] blur-[145px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1160px] px-4 sm:px-8 lg:px-12">
        <h2 id="audience-heading" className="sr-only">
          Solusi untuk Pengguna Independen dan Agensi PR
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
          {/* Card 1: For Independent Users */}
          <motion.article
            initial={reducedMotion ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { duration: 0.6, ease: EASE_EDITORIAL }
            }
            className="ios-glass-card rounded-[28px] p-8 sm:p-10 flex flex-col justify-between hover:-translate-y-1"
          >
            <div>
              <p className="font-mono-ui text-[11px] uppercase tracking-[0.18em] text-[#C6B39A]">
                FOR INDEPENDENT USERS
              </p>
              <h3 className="font-modern font-bold text-3xl sm:text-[34px] leading-tight tracking-[-0.02em] text-[#F5EFE6] mt-3">
                Make Your Story Heard.
              </h3>
              <p className="text-[15px] leading-relaxed text-[#D0C1B0] mt-3">
                Temukan jurnalis paling relevan untuk cerita Anda dengan katalog
                media terkurasi dan fitur Smart Matching.
              </p>

              <ul className="mt-7 pt-7 border-t border-[#C6B39A]/16 space-y-3.5 text-sm text-[#EAE0D2]">
                {INDEPENDENT_BENEFITS.map((item) => (
                  <li key={item} className="flex items-center gap-3">
                    <span className="ios-glass-icon w-6 h-6 rounded-full inline-flex items-center justify-center shrink-0">
                      <Check
                        className="w-3.5 h-3.5 text-[#E4D4BE]"
                        aria-hidden="true"
                      />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={onStartExploring}
              className="pb-btn-secondary mt-9 w-full py-3.5 px-6 rounded-full font-modern font-semibold text-sm cursor-pointer"
            >
              Jelajahi Katalog Media
            </button>
          </motion.article>

          {/* Card 2: For PR Agencies & Brands */}
          <motion.article
            initial={reducedMotion ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { duration: 0.6, delay: 0.1, ease: EASE_EDITORIAL }
            }
            className="ios-glass-card-featured rounded-[28px] p-8 sm:p-10 flex flex-col justify-between hover:-translate-y-1"
          >
            <div>
              <p className="font-mono-ui text-[11px] uppercase tracking-[0.18em] text-[#E4D4BE]">
                FOR PR AGENCIES &amp; BRANDS
              </p>
              <h3 className="font-modern font-bold text-3xl sm:text-[34px] leading-tight tracking-[-0.02em] text-[#F5EFE6] mt-3">
                Your Media Relations, Elevated.
              </h3>
              <p className="text-[15px] leading-relaxed text-[#DCCEBD] mt-3">
                Kelola jaringan media, agenda konferensi pers, dan pelaporan
                kolaborasi klien dalam satu platform terpadu.
              </p>

              <ul className="mt-7 pt-7 border-t border-[#C6B39A]/22 space-y-3.5 text-sm text-[#F3EAE0]">
                {AGENCY_BENEFITS.map((item) => (
                  <li key={item} className="flex items-center gap-3">
                    <span className="ios-glass-icon w-6 h-6 rounded-full inline-flex items-center justify-center shrink-0">
                      <Check
                        className="w-3.5 h-3.5 text-[#E4D4BE]"
                        aria-hidden="true"
                      />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={onRequestAgencyAccess}
              className="pb-btn-primary mt-9 w-full py-3.5 px-6 rounded-full font-modern font-semibold text-sm cursor-pointer"
            >
              Akses Layanan Agensi
            </button>
          </motion.article>
        </div>
      </div>
    </section>
  );
}

interface WorkflowPhase {
  step: string;
  phaseLabel: string;
  title: string;
  description: string;
  outcome: string;
  icon: LucideIcon;
  spanClass: string;
}

const PR_WORKFLOW_PHASES: WorkflowPhase[] = [
  {
    step: '01',
    phaseLabel: 'PHASE 01',
    title: 'Katalog Media & Profil Jurnalis',
    description:
      'Jelajahi 16 katalog media nasional berisi 80 profil jurnalis terverifikasi lengkap dengan desk, spesialisasi, preferensi liputan (POV), dan riwayat liputan.',
    outcome: '16 Media · 80 Profil Terkurasi',
    icon: Compass,
    spanClass: 'md:col-span-2',
  },
  {
    step: '02',
    phaseLabel: 'PHASE 02',
    title: 'Smart Journalist Matching',
    description:
      'Temukan rekomendasi jurnalis paling relevan secara instan cukup dengan memasukkan brief cerita, kata kunci isu, atau bidang liputan yang dituju.',
    outcome: 'Pencocokan Jurnalis Berbasis Brief',
    icon: FileSearch,
    spanClass: 'md:col-span-2',
  },
  {
    step: '03',
    phaseLabel: 'PHASE 03',
    title: 'PressConnect & Meja Agensi (TMC)',
    description:
      'Ajukan permintaan wawancara, pengiriman rilis pers, dan kolaborasi liputan melalui satu pintu meja agensi Temu Media Corp. (TMC) yang profesional.',
    outcome: 'Pengajuan Koneksi Terstruktur',
    icon: Send,
    spanClass: 'md:col-span-2',
  },
  {
    step: '04',
    phaseLabel: 'PHASE 04',
    title: 'Jadwal & Kalender PressCon',
    description:
      'Rencanakan undangan konferensi pers, media briefing, hingga wawancara eksklusif dalam kalender interaktif lengkap dengan pemantauan status konfirmasi.',
    outcome: 'Kalender Agenda Pers Terpusat',
    icon: CalendarCheck,
    spanClass: 'md:col-span-3',
  },
  {
    step: '05',
    phaseLabel: 'PHASE 05',
    title: 'Favorit, Riwayat & Ekspor Laporan',
    description:
      'Simpan jurnalis kunci di daftar Favorit, dokumentasikan setiap kolaborasi di halaman Riwayat, dan unduh laporan aktivitas dalam format CSV kapan saja.',
    outcome: 'Dokumentasi & Laporan Siap Unduh',
    icon: TrendingUp,
    spanClass: 'md:col-span-3',
  },
];

interface FeaturesWorkflowSectionProps {
  reducedMotion: boolean;
  onTryPlatform?: () => void;
}

export function FeaturesWorkflowSection({
  reducedMotion,
  onTryPlatform,
}: FeaturesWorkflowSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const warmBlobY = useTransform(
    scrollYProgress,
    [0, 1],
    reducedMotion ? [0, 0] : [-48, 56],
  );
  const coolBlobY = useTransform(
    scrollYProgress,
    [0, 1],
    reducedMotion ? [0, 0] : [52, -48],
  );

  return (
    <section
      ref={sectionRef}
      id="features"
      aria-labelledby="features-heading"
      data-testid="features-workflow-section"
      className="scroll-mt-24 relative bg-gradient-to-b from-[#21080C] via-[#280B0F] to-[#1D070B] py-24 lg:py-32 overflow-hidden"
    >
      {/* Subtle Parallax Blurred Ambient Blobs — Camel Coat, Rubine & Boho */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <motion.div
          style={{ y: warmBlobY }}
          className="absolute top-[8%] -left-24 w-[520px] h-[520px] rounded-full bg-gradient-to-br from-[#C6B39A]/[0.16] via-[#7B694E]/[0.12] to-transparent blur-[135px]"
        />
        <motion.div
          style={{ y: coolBlobY }}
          className="absolute bottom-[4%] -right-24 w-[540px] h-[540px] rounded-full bg-gradient-to-tl from-[#8D3A3C]/[0.24] via-[#3B1319]/[0.18] to-transparent blur-[140px]"
        />
        <motion.div
          style={{ y: warmBlobY }}
          className="absolute top-[42%] left-1/2 -translate-x-1/2 w-[480px] h-[340px] rounded-full bg-[#C6B39A]/[0.08] blur-[120px]"
        />
      </div>

      <div className="relative z-10 mx-auto max-w-[1180px] px-4 sm:px-8 lg:px-12">
        {/* Big, Bold, Clean Sans-Serif Header */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={
            reducedMotion
              ? { duration: 0 }
              : { duration: 0.65, ease: EASE_EDITORIAL }
          }
          className="text-center max-w-3xl mx-auto"
        >
          <p className="font-mono-ui text-xs uppercase tracking-[0.22em] text-[#C6B39A]">
            5-Phase PR Workflow
          </p>
          <h2
            id="features-heading"
            className="font-modern font-bold text-4xl sm:text-5xl lg:text-[56px] leading-[1.08] tracking-[-0.03em] text-[#F5EFE6] mt-3 [text-wrap:balance]"
          >
            Features Built for{' '}
            <span className="bg-gradient-to-r from-[#F0E4D2] via-[#C6B39A] to-[#AA9377] bg-clip-text text-transparent">
              Every Stage of PR.
            </span>
          </h2>
          <p className="mt-4 text-base sm:text-lg leading-relaxed text-[#CFC0AE] max-w-2xl mx-auto">
            Lima fitur terpadu yang dirancang untuk setiap tahap media relations
            — mulai dari riset katalog media hingga rekap laporan kolaborasi.
          </p>
        </motion.div>

        {/* Symmetric 3-over-2 Frosted Glass Workflow Bento Grid */}
        <div className="mt-14 lg:mt-16 grid grid-cols-1 md:grid-cols-6 gap-5 lg:gap-6">
          {PR_WORKFLOW_PHASES.map((phase, idx) => {
            const Icon = phase.icon;
            return (
              <motion.article
                key={phase.step}
                data-testid={`workflow-phase-${phase.step}`}
                initial={reducedMotion ? false : { opacity: 0, y: 26 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={
                  reducedMotion
                    ? { duration: 0 }
                    : {
                        duration: 0.58,
                        delay: idx * 0.08,
                        ease: EASE_EDITORIAL,
                      }
                }
                className={`group ios-glass-card rounded-[28px] p-7 sm:p-8 flex flex-col justify-between hover:-translate-y-1.5 ${phase.spanClass}`}
              >
                <div>
                  {/* Top Row: Frosted Glass Icon Tile + Clean Phase Label */}
                  <div className="flex items-center justify-between gap-4">
                    <div className="ios-glass-icon w-13 h-13 rounded-2xl inline-flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
                      <Icon
                        className="w-6 h-6 text-[#E4D4BE]"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </div>
                    <span className="font-mono-ui text-xs uppercase tracking-[0.18em] text-[#C6B39A]/90">
                      {phase.phaseLabel}
                    </span>
                  </div>

                  {/* Bold Clean Modern Sans-Serif Title & Description */}
                  <h3 className="font-modern font-bold text-xl sm:text-[22px] leading-snug tracking-[-0.02em] text-[#F5EFE6] mt-6 group-hover:text-[#FBF4E9] transition-colors">
                    {phase.title}
                  </h3>
                  <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-[#D0C1B0]">
                    {phase.description}
                  </p>
                </div>

                {/* Subtle Specular Footer Line */}
                <div className="mt-7 pt-4 border-t border-[#C6B39A]/16 flex items-center justify-between gap-3">
                  <span className="font-mono-ui text-[11px] tracking-wide text-[#C6B39A]">
                    {phase.outcome}
                  </span>
                  <span
                    className="font-mono-ui text-xs text-[#C6B39A]/65 group-hover:text-[#E4D4BE] transition-colors"
                    aria-hidden="true"
                  >
                    {phase.step}
                  </span>
                </div>
              </motion.article>
            );
          })}
        </div>

        {/* Promotional CTA leading into the live platform */}
        {onTryPlatform && (
          <div className="mt-10 text-center">
            <button
              type="button"
              data-testid="features-try-platform-btn"
              onClick={onTryPlatform}
              className="pb-btn-primary inline-flex items-center gap-2 px-6 py-3 rounded-full font-modern text-sm font-semibold cursor-pointer"
            >
              <span>Mulai Gunakan PressBook</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

const TEAM_MEMBERS = [
  { num: '01', name: 'Abdurrahman Farisy' },
  { num: '02', name: 'Rahmadiyanti Ananda Putri' },
  { num: '03', name: 'Annika Arvanabila Isradj' },
  { num: '04', name: 'Hafuza Sakinah Mecca' },
  { num: '05', name: 'Putri Arzeti Salsabila' },
  { num: '06', name: 'Yizreel Ruhama Sinaga' },
];

interface AboutNarrativeSectionProps {
  reducedMotion: boolean;
}

export function AboutNarrativeSection({
  reducedMotion,
}: AboutNarrativeSectionProps) {
  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="scroll-mt-24 relative bg-gradient-to-b from-[#1D070B] via-[#250A0E] to-[#1A0609] py-20 lg:py-28 space-y-24 lg:space-y-28 overflow-hidden"
    >
      {/* Subtle Ambient Background Blobs — Boho & Rubine */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute top-[18%] right-[8%] w-[460px] h-[460px] rounded-full bg-[#7B694E]/[0.13] blur-[140px]" />
        <div className="absolute bottom-[12%] left-[10%] w-[480px] h-[480px] rounded-full bg-[#8D3A3C]/[0.18] blur-[145px]" />
      </div>

      {/* 1. Editorial Narrative */}
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: 22 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={
          reducedMotion
            ? { duration: 0 }
            : { duration: 0.6, ease: EASE_EDITORIAL }
        }
        className="relative z-10 mx-auto max-w-[920px] px-4 sm:px-8 lg:px-12"
      >
        <div className="ios-glass-card rounded-[32px] p-8 sm:p-12">
          <p className="font-mono-ui text-[11px] uppercase tracking-[0.2em] text-[#C6B39A]">
            About PressBook
          </p>

          <h2
            id="about-heading"
            className="font-modern font-bold text-3xl sm:text-5xl leading-[1.1] tracking-[-0.03em] text-[#F5EFE6] mt-4"
          >
            Bridging Stories.
            <span className="block bg-gradient-to-r from-[#F0E4D2] via-[#C6B39A] to-[#AA9377] bg-clip-text text-transparent mt-1">
              Connecting the Press.
            </span>
          </h2>

          <div className="mt-8 pt-8 border-t border-[#C6B39A]/16 space-y-5 text-[15px] sm:text-base leading-[1.8] text-[#DDD0C0]">
            <p>
              PressBook merupakan platform media relations yang hadir untuk
              menjembatani kebutuhan individu, organisasi, dan perusahaan dengan
              jaringan jurnalis yang kredibel, profesional, dan relevan.
            </p>
            <p>
              Kami percaya bahwa setiap cerita yang bermakna membutuhkan koneksi
              yang tepat. Melalui katalog jurnalis interaktif, pencarian
              berdasarkan bidang liputan, serta layanan penghubung melalui agensi,
              PressBook menghadirkan pengalaman membangun hubungan media yang
              lebih mudah, terarah, dan terpercaya.
            </p>
            <p>
              Lebih dari sekadar direktori, PressBook merupakan langkah awal untuk
              membangun hubungan profesional antara masyarakat dan dunia
              jurnalistik.
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-[#C6B39A]/16">
            <p className="font-modern font-semibold text-lg sm:text-xl text-[#E4D4BE]">
              Know the Press. Own Your Connection.
            </p>
          </div>
        </div>
      </motion.div>

      {/* 2. Vision & Mission Split */}
      <div className="relative z-10 mx-auto max-w-[1160px] px-4 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
          <motion.article
            initial={reducedMotion ? false : { opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { duration: 0.6, ease: EASE_EDITORIAL }
            }
            className="ios-glass-card rounded-[28px] p-8 sm:p-10 hover:-translate-y-1"
          >
            <div className="ios-glass-icon w-12 h-12 rounded-2xl inline-flex items-center justify-center">
              <Eye className="w-5 h-5 text-[#E4D4BE]" aria-hidden="true" />
            </div>
            <p className="font-mono-ui text-[11px] uppercase tracking-[0.2em] text-[#C6B39A] mt-6">
              OUR VISION
            </p>
            <h3 className="font-modern font-bold text-2xl sm:text-3xl tracking-[-0.02em] text-[#F5EFE6] mt-2">
              Connecting Beyond Boundaries.
            </h3>
            <p className="text-sm sm:text-[15px] leading-relaxed text-[#D4C6B5] mt-4">
              Menjadi platform penghubung media relations yang terpercaya,
              inklusif, dan inovatif dalam membangun hubungan profesional antara
              pengguna dan dunia jurnalistik.
            </p>
          </motion.article>

          <motion.article
            initial={reducedMotion ? false : { opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { duration: 0.6, delay: 0.1, ease: EASE_EDITORIAL }
            }
            className="ios-glass-card rounded-[28px] p-8 sm:p-10 hover:-translate-y-1"
          >
            <div className="ios-glass-icon w-12 h-12 rounded-2xl inline-flex items-center justify-center">
              <Target className="w-5 h-5 text-[#E4D4BE]" aria-hidden="true" />
            </div>
            <p className="font-mono-ui text-[11px] uppercase tracking-[0.2em] text-[#C6B39A] mt-6">
              OUR MISSION
            </p>
            <h3 className="font-modern font-bold text-2xl sm:text-3xl tracking-[-0.02em] text-[#F5EFE6] mt-2">
              Making Connections Meaningful.
            </h3>
            <p className="text-sm sm:text-[15px] leading-relaxed text-[#D4C6B5] mt-4">
              Mempermudah akses terhadap informasi jurnalis, meningkatkan
              transparansi profil profesional, serta memfasilitasi hubungan
              media yang relevan, efektif, dan beretika.
            </p>
          </motion.article>
        </div>
      </div>

      {/* 3. Meet Our Team */}
      <motion.div
        id="team"
        initial={reducedMotion ? false : { opacity: 0, y: 22 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={
          reducedMotion
            ? { duration: 0 }
            : { duration: 0.6, ease: EASE_EDITORIAL }
        }
        className="relative z-10 mx-auto max-w-[860px] px-4 sm:px-8 lg:px-12 pb-6 scroll-mt-24"
      >
        <div className="text-center">
          <p className="font-mono-ui text-[11px] uppercase tracking-[0.22em] text-[#C6B39A]">
            THE PEOPLE BEHIND PRESSBOOK
          </p>
          <h3 className="font-modern font-bold text-3xl sm:text-5xl tracking-[-0.03em] text-[#F5EFE6] mt-3">
            Meet Our{' '}
            <span className="bg-gradient-to-r from-[#F0E4D2] via-[#C6B39A] to-[#AA9377] bg-clip-text text-transparent">
              Team.
            </span>
          </h3>
          <p className="text-sm sm:text-[15px] text-[#C7B6A2] mt-3">
            Behind every connection, there&apos;s a team making it possible.
          </p>
        </div>

        <ol className="ios-glass-card rounded-[28px] mt-10 px-5 sm:px-8 py-2 divide-y divide-[#C6B39A]/14">
          {TEAM_MEMBERS.map((member) => (
            <li
              key={member.num}
              className="group flex items-center justify-between py-5 px-2 transition-all hover:translate-x-1"
            >
              <div className="flex items-baseline gap-6">
                <span className="font-mono-ui text-xs text-[#C6B39A]">
                  {member.num}
                </span>
                <span className="font-modern font-semibold text-lg sm:text-xl text-[#F5EFE6] group-hover:text-[#E4D4BE] transition-colors">
                  {member.name}
                </span>
              </div>
              <ArrowUpRight
                className="w-4 h-4 text-[#B09D87] group-hover:text-[#E4D4BE] transition-colors shrink-0"
                aria-hidden="true"
              />
            </li>
          ))}
        </ol>
      </motion.div>
    </section>
  );
}

interface LandingFooterProps {
  reducedMotion: boolean;
  onNavigateSection: (sectionId: 'explore' | 'features' | 'about' | 'team') => void;
  onEnterWorkspace: (
    tab?: 'home' | 'catalog' | 'matching' | 'schedule' | 'connect' | 'agency',
  ) => void;
  onOpenAgency: () => void;
}

export function LandingFooter({
  reducedMotion,
  onNavigateSection,
  onEnterWorkspace,
  onOpenAgency,
}: LandingFooterProps) {
  const handleScrollTop = () => {
    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <footer
      data-testid="landing-footer"
      className="relative overflow-hidden bg-gradient-to-b from-[#1B070A] via-[#150508] to-[#100305] pt-10 pb-12 sm:pt-14 sm:pb-16"
    >
      {/* Subtle atmospheric glow blending smoothly from Meet Our Team */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/2 -translate-x-1/2 w-[560px] h-[280px] rounded-full bg-[#8D3A3C]/14 blur-[120px]"
      />

      <div className="relative z-10 mx-auto max-w-[1220px] px-4 sm:px-8 lg:px-12">
        <div className="ios-glass-card rounded-[32px] p-7 sm:p-10 lg:p-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-9 lg:gap-8">
            {/* Brand & Identity */}
            <div className="sm:col-span-2 lg:col-span-6 space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#240A0E] border border-[#C6B39A]/35 flex items-center justify-center font-display italic text-base text-[#E4D4BE] shadow-[inset_0_1px_0_rgba(245,239,230,0.16)]">
                  PB
                </div>
                <div>
                  <p className="font-modern font-bold text-lg tracking-[-0.02em] text-[#F5EFE6] leading-none">
                    PressBook
                  </p>
                  <p className="font-mono-ui text-[9px] uppercase tracking-[0.22em] text-[#C6B39A] mt-1">
                    Know The Press. Own Your Connection.
                  </p>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-[#CFC0AE] max-w-md">
                Platform katalog media interaktif dan manajemen media relations
                terkurasi yang menjembatani individu, organisasi, dan agensi PR
                dengan jaringan jurnalis kredibel di Indonesia.
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  data-testid="footer-enter-workspace"
                  onClick={() => onEnterWorkspace('home')}
                  className="pb-btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full font-modern text-xs font-semibold cursor-pointer"
                >
                  <span>Get Access</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  data-testid="footer-explore-catalog"
                  onClick={() => onEnterWorkspace('catalog')}
                  className="pb-btn-secondary inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full font-modern text-xs font-medium cursor-pointer"
                >
                  <span>Explore Katalog Media</span>
                </button>
              </div>
            </div>

            {/* Navigasi */}
            <div className="lg:col-span-3 space-y-3.5">
              <p className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-[#C6B39A]">
                Navigasi
              </p>
              <ul className="space-y-2.5 text-sm text-[#D4C6B5]">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateSection('explore')}
                    className="hover:text-[#F5EFE6] transition-colors cursor-pointer"
                  >
                    Explore Katalog Media
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateSection('features')}
                    className="hover:text-[#F5EFE6] transition-colors cursor-pointer"
                  >
                    Fitur Utama
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateSection('about')}
                    className="hover:text-[#F5EFE6] transition-colors cursor-pointer"
                  >
                    About PressBook
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateSection('team')}
                    className="hover:text-[#F5EFE6] transition-colors cursor-pointer"
                  >
                    Meet Our Team
                  </button>
                </li>
              </ul>
            </div>

            {/* Meja Agensi (TMC) */}
            <div className="lg:col-span-3 space-y-3.5">
              <p className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-[#C6B39A]">
                Meja Agensi
              </p>
              <div className="space-y-2.5 text-sm text-[#D4C6B5]">
                <p className="font-medium text-[#F5EFE6] whitespace-nowrap">
                  Temu Media Corp. (TMC)
                </p>
                <p className="flex items-start gap-2 text-xs text-[#C7B6A2] leading-relaxed">
                  <MapPin
                    className="w-3.5 h-3.5 text-[#C6B39A] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>Jakarta Pusat, Indonesia</span>
                </p>
                <a
                  href="mailto:desk@temumedia.co.id"
                  className="flex items-center gap-2 text-xs text-[#C7B6A2] hover:text-[#F5EFE6] transition-colors whitespace-nowrap"
                >
                  <Mail
                    className="w-3.5 h-3.5 text-[#C6B39A] shrink-0"
                    aria-hidden="true"
                  />
                  <span>desk@temumedia.co.id</span>
                </a>
                <button
                  type="button"
                  onClick={onOpenAgency}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#E4D4BE] hover:text-[#F5EFE6] pt-1 cursor-pointer transition-colors"
                >
                  <span>Kontak Meja Agensi</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Bottom Colophon Bar */}
          <div className="mt-10 pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#B09D87]">
            <p>
              &copy; {new Date().getFullYear()} PressBook &middot; Temu Media
              Corp. (TMC). All rights reserved.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <span className="font-mono-ui text-[10px] uppercase tracking-[0.16em] text-[#C6B39A]/85">
                16 Media Nasional &middot; 80 Jurnalis Terkurasi
              </span>
              <button
                type="button"
                data-testid="footer-scroll-top"
                onClick={handleScrollTop}
                aria-label="Kembali ke atas halaman"
                className="pb-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 rounded-full font-modern text-[11px] font-medium text-[#E4D4BE] cursor-pointer"
              >
                <span>Ke Atas</span>
                <ArrowUp className="w-3 h-3" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
