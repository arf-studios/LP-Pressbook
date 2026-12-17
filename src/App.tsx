import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LayoutGroup, motion, useScroll, useTransform } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import {
  AGENCY_CONTACT,
  INITIAL_LOGBOOK_ENTRIES,
  type LightPreset,
  type StageViewMode,
} from './data/dossiers';
import { MEDIA_LOG_BOOKS, type MediaBookId } from './data/mediaLogBooks';
import {
  computeHeroScrollChoreography,
  resolveActiveNavSection,
  type NavSectionId,
} from './lib/pressbook';
import { BookStage3D } from './components/BookStage3D';
import {
  AboutNarrativeSection,
  AudiencePathsSection,
  FeaturesWorkflowSection,
  HeroSequenceSection,
  LandingFooter,
} from './components/LandingSections';
import { InfoModal, type ModalState } from './components/InfoModal';
import { WorkspaceApp } from './components/WorkspaceApp';
import type { WorkspaceTabId } from './lib/workspace';

const STORAGE_LIGHT = 'pressbook_light_v4';

const NAV_ITEMS: readonly { id: NavSectionId; label: string }[] = [
  { id: 'explore', label: 'Explore' },
  { id: 'features', label: 'Feature' },
  { id: 'about', label: 'About' },
];

const LIGHT_LABELS: Record<LightPreset, string> = {
  daylight: 'Siang',
  warm: 'Hangat',
  dusk: 'Senja',
};

function loadSavedLight(): LightPreset {
  try {
    const raw = localStorage.getItem(STORAGE_LIGHT);
    if (raw === 'daylight' || raw === 'warm' || raw === 'dusk') return raw;
  } catch {
    // ignore storage errors
  }
  return 'warm';
}

interface LandingExperienceProps {
  lightPreset: LightPreset;
  reducedMotion: boolean;
  onEnterWorkspace: (tab?: WorkspaceTabId) => void;
  onNotify: (message: string) => void;
}

const LANDING_SHOWCASE_IDS: readonly MediaBookId[] = [
  'kompas-tv',
  'narasi',
  'cnn-indonesia',
  'tempo',
  'katadata',
];

function LandingExperience({
  lightPreset,
  reducedMotion,
  onEnterWorkspace,
  onNotify,
}: LandingExperienceProps) {
  const mediaBooks = useMemo(
    () =>
      LANDING_SHOWCASE_IDS.map((id) =>
        MEDIA_LOG_BOOKS.find((book) => book.id === id),
      ).filter((book): book is (typeof MEDIA_LOG_BOOKS)[number] =>
        Boolean(book),
      ),
    [],
  );
  const remainingMediaBooks = useMemo(
    () =>
      MEDIA_LOG_BOOKS.filter(
        (book) => !LANDING_SHOWCASE_IDS.includes(book.id),
      ),
    [],
  );
  const logbookEntries = INITIAL_LOGBOOK_ENTRIES;
  const [selectedBookId, setSelectedBookId] = useState<MediaBookId>(
    LANDING_SHOWCASE_IDS[0],
  );
  // Start Explore in horizontal Cover-Flow 3D carousel across the 5 curated showcase Media Log Books
  const [viewMode, setViewMode] = useState<StageViewMode>('featured');
  const [pageIndex, setPageIndex] = useState<number>(0);
  const [pageTurnNonce, setPageTurnNonce] = useState<number>(0);

  // Interactive adaptive capsule navigation state
  const [activeNavTab, setActiveNavTab] = useState<NavSectionId>('explore');
  const [hoveredNavTab, setHoveredNavTab] = useState<NavSectionId | null>(null);
  const navClickLockUntilRef = useRef<number>(0);

  const [modal, setModal] = useState<ModalState>({ type: 'closed' });
  const [announcement, setAnnouncement] = useState('');
  const heroRunwayRef = useRef<HTMLDivElement | null>(null);
  const exploreSectionRef = useRef<HTMLElement | null>(null);

  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroRunwayRef,
    offset: ['start start', 'end start'],
  });

  const exploreBookScale = useTransform(
    heroScrollProgress,
    (p) => computeHeroScrollChoreography(p, reducedMotion).bookScale,
  );
  const exploreBookOpacity = useTransform(
    heroScrollProgress,
    (p) => computeHeroScrollChoreography(p, reducedMotion).bookOpacity,
  );

  // Reflect scroll reveal progress on DOM attribute without React re-renders
  useEffect(() => {
    const syncAttr = (p: number) => {
      if (!exploreSectionRef.current) return;
      const state = computeHeroScrollChoreography(p, reducedMotion);
      exploreSectionRef.current.setAttribute(
        'data-scroll-reveal',
        state.book3dLift.toFixed(2),
      );
    };
    syncAttr(heroScrollProgress.get());
    return heroScrollProgress.on('change', syncAttr);
  }, [heroScrollProgress, reducedMotion]);

  // Synchronize active navigation capsule smoothly with page scroll position
  useEffect(() => {
    const syncActiveNav = () => {
      if (Date.now() < navClickLockUntilRef.current) return;
      const offsets = NAV_ITEMS.map(({ id }) => {
        const el = document.getElementById(id);
        return {
          id,
          top: el ? el.getBoundingClientRect().top + window.scrollY : 0,
        };
      });
      const resolved = resolveActiveNavSection(window.scrollY, offsets, 240);
      setActiveNavTab((prev) => (prev === resolved ? prev : resolved));
    };

    syncActiveNav();
    window.addEventListener('scroll', syncActiveNav, { passive: true });
    window.addEventListener('resize', syncActiveNav, { passive: true });
    return () => {
      window.removeEventListener('scroll', syncActiveNav);
      window.removeEventListener('resize', syncActiveNav);
    };
  }, []);

  const filteredIds = useMemo(() => mediaBooks.map((b) => b.id), [mediaBooks]);

  const selectedBook = useMemo(
    () => mediaBooks.find((b) => b.id === selectedBookId) || mediaBooks[0],
    [mediaBooks, selectedBookId],
  );

  const selectedBookIndex = Math.max(
    0,
    mediaBooks.findIndex((b) => b.id === selectedBook.id),
  );

  const safePageIndex = Math.max(
    0,
    Math.min(selectedBook.journalists.length - 1, pageIndex),
  );

  const activeJournalist =
    selectedBook.journalists[safePageIndex] || selectedBook.journalists[0];

  const scrollToSection = useCallback(
    (id: string) => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
      }
    },
    [reducedMotion],
  );

  const handleSelectNavTab = useCallback(
    (id: NavSectionId) => {
      setActiveNavTab(id);
      navClickLockUntilRef.current = Date.now() + 750;
      scrollToSection(id);
    },
    [scrollToSection],
  );

  const handleSelectBook = useCallback(
    (id: string, promoteFromShelf = false) => {
      const found = mediaBooks.find((b) => b.id === id);
      if (!found) return;
      setSelectedBookId(found.id);
      setPageIndex(0);
      if (promoteFromShelf) {
        setViewMode((prev) => (prev === 'shelf' ? 'featured' : prev));
      }
      setAnnouncement(
        `Log Book Media aktif: ${found.name} (${found.journalists.length} jurnalis).`,
      );
    },
    [mediaBooks],
  );

  const handleStepSelection = useCallback(
    (delta: number) => {
      const idx = mediaBooks.findIndex((b) => b.id === selectedBookId);
      const nextIdx =
        (idx + delta + mediaBooks.length) % mediaBooks.length;
      const nextBook = mediaBooks[nextIdx];
      if (nextBook) handleSelectBook(nextBook.id, false);
    },
    [mediaBooks, selectedBookId, handleSelectBook],
  );

  const handleOpenReader = useCallback(() => {
    setPageIndex(0);
    setViewMode('reader');
    setAnnouncement(
      `Membuka Log Book Media ${selectedBook.name} (${selectedBook.journalists.length} jurnalis).`,
    );
  }, [selectedBook.name, selectedBook.journalists.length]);

  const handleCloseReader = useCallback(() => {
    setViewMode('featured');
    setAnnouncement('Menutup Log Book Media ke tampilan sampul utama.');
  }, []);

  const handleTurnPage = useCallback(
    (delta: number) => {
      const maxIndex = Math.max(0, selectedBook.journalists.length - 1);
      setPageIndex((prev) => {
        const next = prev + delta;
        if (next < 0 || next > maxIndex) return prev;
        setPageTurnNonce((n) => n + 1);
        return next;
      });
    },
    [selectedBook.journalists.length],
  );

  const handleJumpToJournalist = useCallback(
    (targetIdx: number) => {
      if (targetIdx === pageIndex) return;
      setPageIndex(targetIdx);
      setPageTurnNonce((n) => n + 1);
    },
    [pageIndex],
  );

  // Keyboard shortcuts when inline book is open
  useEffect(() => {
    if (viewMode !== 'reader' || modal.type !== 'closed') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape') {
        e.preventDefault();
        handleCloseReader();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleTurnPage(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleTurnPage(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewMode, modal.type, handleCloseReader, handleTurnPage]);

  const handleToggleShelf = useCallback(() => {
    setViewMode((prev) => (prev === 'shelf' ? 'featured' : 'shelf'));
  }, []);

  const handleSelectFromShelf = useCallback(
    (id: string) => {
      handleSelectBook(id);
      setViewMode('featured');
    },
    [handleSelectBook],
  );

  const handleCopyAgency = useCallback(() => {
    const text = `PressBook Agency | PIC: ${AGENCY_CONTACT.pic} | WA: ${AGENCY_CONTACT.whatsapp} | Email: ${AGENCY_CONTACT.email}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    onNotify('Kontak agensi berhasil disalin.');
  }, [onNotify]);

  const handleOpenAgency = useCallback(() => {
    setModal({ type: 'agency', dossier: activeJournalist });
  }, [activeJournalist]);

  const isReader = viewMode === 'reader';
  const isShelf = viewMode === 'shelf';

  const navCapsuleSpring = reducedMotion
    ? { duration: 0.06 }
    : { type: 'spring' as const, stiffness: 470, damping: 34, mass: 0.68 };

  return (
    <>
      <a
        href="#explore"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-50 focus:bg-[#C6B39A] focus:text-[#23090C] focus:px-4 focus:py-2 rounded-full font-mono-ui text-xs uppercase"
      >
        Lewati navigasi ke Explore Media
      </a>

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {/* =====================================================================
          FLOATING TAMARIND FROSTED GLASS NAVIGATION BAR WITH ADAPTIVE CAPSULES
          ===================================================================== */}
      <header className="fixed top-0 inset-x-0 z-30 pt-4 pb-2 px-4 sm:px-6 pointer-events-none">
        <div className="ios-glass-nav pointer-events-auto mx-auto max-w-[1040px] h-14 px-4 sm:px-6 rounded-full flex items-center justify-between gap-4 sm:gap-6">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#hero"
            onClick={(e) => {
              e.preventDefault();
              setActiveNavTab('explore');
              navClickLockUntilRef.current = Date.now() + 650;
              window.scrollTo({
                top: 0,
                behavior: reducedMotion ? 'auto' : 'smooth',
              });
            }}
            className="font-modern font-bold text-xl sm:text-2xl tracking-[-0.03em] text-[#F5EFE6] hover:text-[#E4D4BE] transition-colors whitespace-nowrap shrink-0 pl-1"
          >
            PressBook
          </a>

          {/* Zone 2: Adaptive Interactive Capsule Tabs (Explore · Feature · About) */}
          <LayoutGroup id="desktop-nav">
            <nav
              aria-label="Navigasi utama"
              onMouseLeave={() => setHoveredNavTab(null)}
              className="hidden md:flex items-center pb-nav-track p-1 rounded-full gap-1"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = activeNavTab === item.id;
                const isHovered = hoveredNavTab === item.id;

                return (
                  <motion.a
                    key={item.id}
                    href={`#${item.id}`}
                    data-testid={`nav-capsule-${item.id}`}
                    data-active={isActive ? 'true' : 'false'}
                    data-hovered={isHovered ? 'true' : 'false'}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      handleSelectNavTab(item.id);
                    }}
                    onMouseEnter={() => setHoveredNavTab(item.id)}
                    onFocus={() => setHoveredNavTab(item.id)}
                    onBlur={() =>
                      setHoveredNavTab((prev) =>
                        prev === item.id ? null : prev,
                      )
                    }
                    whileHover={reducedMotion ? undefined : { y: -0.5 }}
                    whileTap={reducedMotion ? undefined : { scale: 0.94 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                    className={`relative inline-flex items-center justify-center px-4 py-1.5 rounded-full text-xs font-modern font-semibold tracking-wide whitespace-nowrap shrink-0 select-none transition-colors duration-200 cursor-pointer ${
                      isActive
                        ? 'text-[#F5EFE6]'
                        : isHovered
                          ? 'text-[#E4D4BE]'
                          : 'text-[#C6B39A]/80 hover:text-[#F5EFE6]'
                    }`}
                  >
                    {isHovered && !isActive && (
                      <motion.span
                        layoutId="nav-hover-capsule"
                        data-testid="nav-hover-capsule"
                        transition={navCapsuleSpring}
                        className="pb-nav-capsule-hover absolute inset-0 rounded-full pointer-events-none"
                        aria-hidden="true"
                      />
                    )}

                    {isActive && (
                      <motion.span
                        layoutId="nav-active-capsule"
                        data-testid="nav-active-capsule"
                        transition={navCapsuleSpring}
                        className="pb-nav-capsule-active absolute inset-0 rounded-full pointer-events-none"
                        aria-hidden="true"
                      />
                    )}

                    <span className="relative z-10">{item.label}</span>
                  </motion.a>
                );
              })}
            </nav>
          </LayoutGroup>

          {/* Zone 3: 1 Primary Camel Coat Action -> Direct into Main Workspace */}
          <div className="shrink-0">
            <motion.button
              type="button"
              data-testid="landing-get-access-btn"
              onClick={() => onEnterWorkspace('home')}
              whileTap={reducedMotion ? undefined : { scale: 0.96 }}
              className="pb-btn-primary px-5 py-2 rounded-full font-modern font-semibold text-xs cursor-pointer whitespace-nowrap shrink-0"
            >
              Get Access
            </motion.button>
          </div>
        </div>
      </header>

      <main>
        {/* ===================================================================
            SEAMLESS HERO <-> EXPLORE SCROLL CHOREOGRAPHY CORRIDOR
            =================================================================== */}
        <div className="relative bg-obsidian-dots">
          {/* Compact Non-Sticky Mobile Adaptive Capsule Switcher (< md) */}
          <div className="md:hidden pt-[84px] pb-1 px-4 flex justify-center relative z-20">
            <LayoutGroup id="mobile-nav">
              <nav
                aria-label="Navigasi seluler"
                className="inline-flex items-center pb-nav-track p-1 rounded-full gap-1"
              >
                {NAV_ITEMS.map((item) => {
                  const isActive = activeNavTab === item.id;
                  return (
                    <motion.a
                      key={item.id}
                      href={`#${item.id}`}
                      data-testid={`mobile-nav-capsule-${item.id}`}
                      data-active={isActive ? 'true' : 'false'}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={(e) => {
                        e.preventDefault();
                        handleSelectNavTab(item.id);
                      }}
                      whileTap={reducedMotion ? undefined : { scale: 0.94 }}
                      className={`relative inline-flex items-center justify-center px-3.5 py-1.5 rounded-full text-xs font-modern font-semibold tracking-wide whitespace-nowrap shrink-0 transition-colors duration-200 ${
                        isActive ? 'text-[#F5EFE6]' : 'text-[#C6B39A]/85'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="mobile-nav-active-capsule"
                          transition={navCapsuleSpring}
                          className="pb-nav-capsule-active absolute inset-0 rounded-full pointer-events-none"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10">{item.label}</span>
                    </motion.a>
                  );
                })}
              </nav>
            </LayoutGroup>
          </div>

          <div ref={heroRunwayRef} className="relative z-10">
            <HeroSequenceSection
              reducedMotion={reducedMotion}
              scrollProgress={heroScrollProgress}
              onExploreJournalist={() => handleSelectNavTab('explore')}
              onForAgencies={() => scrollToSection('for-agencies')}
            />
          </div>

          <section
            ref={exploreSectionRef}
            id="explore"
            aria-labelledby="explore-heading"
            data-scroll-reveal="0.00"
            className="scroll-mt-24 relative z-20 -mt-[48svh] pt-14 sm:pt-16 pb-16 lg:pb-20 overflow-x-clip"
          >
            <motion.div
              data-testid="explore-rise-stage"
              style={{
                scale: exploreBookScale,
                opacity: exploreBookOpacity,
              }}
              className="mx-auto max-w-[1340px] px-4 sm:px-8 lg:px-12 will-change-transform"
            >
              {/* Section Title Header */}
              <div className="text-center max-w-2xl mx-auto">
                <p className="font-mono-ui text-[11px] uppercase tracking-[0.22em] text-[#C6B39A]">
                  {isReader
                    ? `Katalog Media · ${selectedBook.name}`
                    : 'Media Pilihan'}
                </p>
                <h2
                  id="explore-heading"
                  className="font-modern font-bold text-3xl sm:text-5xl tracking-[-0.03em] text-[#F5EFE6] mt-2"
                >
                  Explore{' '}
                  <span className="bg-gradient-to-r from-[#F0E4D2] via-[#C6B39A] to-[#AA9377] bg-clip-text text-transparent">
                    Katalog Media
                  </span>
                </h2>
              </div>

              {/* Interactive Horizontal 3D Exhibition Stage — 16 Media Log Books */}
              <div
                id="panggung"
                className="mt-6 lg:mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center"
              >
                {/* LEFT 4 COLS (ONLY WHEN OPENED INLINE) */}
                {isReader && activeJournalist && (
                  <aside
                    key="reader-info-panel"
                    data-testid="inline-reader-panel"
                    aria-label={`Log Book Media ${selectedBook.name}`}
                    className="lg:col-span-4 order-2 lg:order-1 flex flex-col justify-between gap-4 py-2"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-[#C6B39A]">
                          KATALOG: {selectedBook.name}
                        </p>
                        <span className="font-mono-ui text-[11px] uppercase tracking-widest text-[#B09D87]">
                          {activeJournalist.code} · {activeJournalist.experience}
                        </span>
                      </div>
                      <h3
                        className="font-display italic text-4xl sm:text-[42px] leading-[1.06] text-[#F5EFE6] mt-1.5"
                        data-testid="reader-dossier-name"
                      >
                        {activeJournalist.name}
                      </h3>
                      <p className="text-sm text-[#D4C6B5] mt-1">
                        {activeJournalist.role} · {activeJournalist.desk} ·{' '}
                        {activeJournalist.city}
                      </p>
                    </div>

                    {/* Tagar */}
                    <div
                      className="flex flex-wrap gap-x-3.5 gap-y-1 font-mono-ui text-xs text-[#C6B39A]"
                      data-testid="reader-dossier-tags"
                    >
                      {activeJournalist.tags.map((tag) => (
                        <span key={tag} className="whitespace-nowrap">
                          {tag}
                        </span>
                      ))}
                    </div>

                    {/* POV & Summary */}
                    <div className="rounded-2xl border border-[#C6B39A]/18 bg-[#240A0E]/65 p-4 space-y-2">
                      <p className="font-mono-ui text-[10px] uppercase tracking-[0.18em] text-[#C6B39A]">
                        PREFERENSI LIPUTAN (POV)
                      </p>
                      <p className="text-xs sm:text-sm leading-relaxed text-[#E7DDD0]">
                        {activeJournalist.pov}
                      </p>
                    </div>

                    {/* Daftar 10 Jurnalis di dalam Log Book Media ini */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="font-mono-ui text-[10px] uppercase tracking-[0.18em] text-[#C6B39A]">
                          Daftar Jurnalis ({selectedBook.journalists.length})
                        </p>
                        <span
                          className="font-mono-ui text-[11px] text-[#E4D4BE]"
                          data-testid="reader-page-indicator"
                        >
                          Jurnalis {String(safePageIndex + 1).padStart(2, '0')} /{' '}
                          {String(selectedBook.journalists.length).padStart(2, '0')}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 max-h-[156px] overflow-y-auto pr-1">
                        {selectedBook.journalists.map((j, idx) => {
                          const isCurrent = idx === safePageIndex;
                          return (
                            <button
                              key={j.id}
                              type="button"
                              onClick={() => handleJumpToJournalist(idx)}
                              className={`text-left px-3 py-1.5 rounded-xl text-xs transition-all cursor-pointer truncate ${
                                isCurrent
                                  ? 'bg-[#8D3A3C]/55 border border-[#C6B39A]/55 text-[#F5EFE6] font-semibold'
                                  : 'bg-[#240A0E]/55 border border-[#C6B39A]/14 text-[#C9BAA7] hover:border-[#C6B39A]/40 hover:text-[#F5EFE6]'
                              }`}
                            >
                              <span className="font-mono-ui text-[10px] text-[#C6B39A] mr-1.5">
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              {j.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* ACTIONS */}
                    <div className="space-y-3 pt-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={handleCloseReader}
                          className="pb-btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full font-modern text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Tutup Buku</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleOpenAgency}
                          className="pb-btn-secondary inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full font-modern text-xs font-medium cursor-pointer whitespace-nowrap"
                        >
                          <Building2
                            className="w-3.5 h-3.5 text-[#C6B39A]"
                            aria-hidden="true"
                          />
                          <span>Kontak Agensi</span>
                        </button>
                      </div>
                    </div>
                  </aside>
                )}

                {/* 3D BOOK VIEWPORT */}
                <div
                  key="stage-canvas-col"
                  className={
                    isReader
                      ? 'lg:col-span-8 order-1 lg:order-2 w-full'
                      : 'lg:col-span-12 w-full'
                  }
                >
                  <div
                    className={`relative mx-auto w-full ${
                      isReader
                        ? 'h-[310px] sm:h-[520px] lg:h-[630px]'
                        : 'max-w-[1040px] h-[440px] sm:h-[500px] lg:h-[540px]'
                    }`}
                  >
                    <div
                      className="absolute inset-0 stage-warm-glow pointer-events-none"
                      aria-hidden="true"
                    />

                    <BookStage3D
                      mediaBooks={mediaBooks}
                      filteredIds={filteredIds}
                      selectedId={selectedBook.id}
                      viewMode={viewMode}
                      pageIndex={safePageIndex}
                      lightPreset={lightPreset}
                      reducedMotion={reducedMotion}
                      pageTurnNonce={pageTurnNonce}
                      logbookEntries={logbookEntries}
                      onSelectFromShelf={handleSelectFromShelf}
                      onOpenSelected={handleOpenReader}
                      onTurnPage={handleTurnPage}
                      onStepSelection={handleStepSelection}
                    />
                  </div>

                  {isReader && activeJournalist && (
                    <div className="mt-3.5 flex items-center justify-center gap-2 sm:gap-5 flex-nowrap">
                      <button
                        type="button"
                        onClick={() => handleTurnPage(-1)}
                        disabled={safePageIndex === 0}
                        className="pb-btn-secondary inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full font-modern text-[11px] sm:text-xs font-medium disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <ChevronLeft
                          className="w-3.5 h-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>Sebelumnya</span>
                      </button>

                      <span className="font-mono-ui text-[11px] sm:text-xs text-[#E4D4BE] whitespace-nowrap shrink-0 tabular-nums px-0.5 sm:px-1">
                        Jurnalis {String(safePageIndex + 1).padStart(2, '0')} /{' '}
                        {String(selectedBook.journalists.length).padStart(2, '0')}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleTurnPage(1)}
                        disabled={
                          safePageIndex >= selectedBook.journalists.length - 1
                        }
                        className="pb-btn-secondary inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full font-modern text-[11px] sm:text-xs font-medium disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <span>Selanjutnya</span>
                        <ChevronRight
                          className="w-3.5 h-3.5 shrink-0"
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* ULTRA-CLEAN CENTERED MEDIA SELECTOR (ONLY LEFT ARROW · MEDIA NAME · RIGHT ARROW) */}
              {!isReader && (
                <div className="mt-5 lg:mt-6 flex items-center justify-center gap-4 sm:gap-5">
                  <motion.button
                    type="button"
                    onClick={() => handleStepSelection(-1)}
                    whileTap={reducedMotion ? undefined : { scale: 0.92 }}
                    aria-label="Media sebelumnya"
                    data-testid="stage-prev-btn"
                    className="pb-btn-secondary inline-flex items-center justify-center w-10 h-10 rounded-full text-[#E4D4BE] cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  </motion.button>

                  <span
                    className="font-modern font-semibold text-base sm:text-lg tracking-[-0.01em] text-[#F5EFE6] min-w-[140px] text-center"
                    data-testid="stage-active-name"
                  >
                    {selectedBook.name}
                  </span>

                  <motion.button
                    type="button"
                    onClick={() => handleStepSelection(1)}
                    whileTap={reducedMotion ? undefined : { scale: 0.92 }}
                    aria-label="Media berikutnya"
                    data-testid="stage-next-btn"
                    className="pb-btn-secondary inline-flex items-center justify-center w-10 h-10 rounded-full text-[#E4D4BE] cursor-pointer shrink-0"
                  >
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </motion.button>
                </div>
              )}

              {/* Promotional Explore More Teaser Strip for the Remaining 11 Media Books */}
              <div
                data-testid="landing-explore-more-strip"
                className="mt-7 max-w-[1040px] mx-auto ios-glass-card rounded-[24px] p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  {/* Miniature book-cover stack preview of the remaining media houses */}
                  <div
                    className="hidden sm:flex items-center -space-x-2 shrink-0"
                    aria-hidden="true"
                  >
                    {remainingMediaBooks.slice(0, 5).map((book) => (
                      <span
                        key={book.id}
                        style={{
                          backgroundColor: book.theme.coverBg,
                          borderColor: book.theme.foil,
                        }}
                        className="w-7 h-9 rounded-[5px] border shadow-[0_6px_14px_rgba(0,0,0,0.45)] flex items-center justify-center font-mono-ui text-[8px] font-semibold text-[#F5EFE6]/90"
                        title={book.name}
                      >
                        {book.name.slice(0, 2).toUpperCase()}
                      </span>
                    ))}
                    <span className="w-7 h-9 rounded-[5px] border border-[#C6B39A]/45 bg-[#280B0F] shadow-[0_6px_14px_rgba(0,0,0,0.45)] flex items-center justify-center font-mono-ui text-[9px] font-semibold text-[#E4D4BE]">
                      +{remainingMediaBooks.length - 5}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <p className="font-mono-ui text-[10px] uppercase tracking-[0.18em] text-[#C6B39A]">
                      MASIH ADA {remainingMediaBooks.length} MEDIA NASIONAL
                      LAINNYA
                    </p>
                    <p className="font-modern font-semibold text-sm sm:text-[15px] text-[#F5EFE6] mt-0.5">
                      Buka 16 Katalog Media, 80 profil jurnalis, Smart Matching
                      &amp; jadwal PressCon di aplikasi utama.
                    </p>
                  </div>
                </div>

                <motion.button
                  type="button"
                  data-testid="landing-explore-more-btn"
                  whileTap={reducedMotion ? undefined : { scale: 0.96 }}
                  onClick={() => onEnterWorkspace('catalog')}
                  className="pb-btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-modern text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Explore More</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </motion.button>
              </div>
            </motion.div>
          </section>

          {/* Soft bottom dissolve so dotted canvas flows invisibly into the next section */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-b from-transparent to-[#1B070A] z-10"
          />
        </div>

        {/* ===================================================================
            SECTION 3: DUAL AUDIENCE PATHS (PROMOTIONAL CTA)
            =================================================================== */}
        <AudiencePathsSection
          reducedMotion={reducedMotion}
          onStartExploring={() => onEnterWorkspace('catalog')}
          onRequestAgencyAccess={() => onEnterWorkspace('agency')}
        />

        {/* ===================================================================
            SECTION 4: 5-PHASE PR WORKFLOW FEATURES (ALIGNED WITH WORKSPACE)
            =================================================================== */}
        <FeaturesWorkflowSection
          reducedMotion={reducedMotion}
          onTryPlatform={() => onEnterWorkspace('home')}
        />

        {/* ===================================================================
            SECTION 5: ABOUT, VISION & MISSION, AND MEET OUR TEAM
            =================================================================== */}
        <AboutNarrativeSection reducedMotion={reducedMotion} />
      </main>

      {/* =====================================================================
          SECTION 6: PROFESSIONAL EDITORIAL LANDING FOOTER
          ===================================================================== */}
      <LandingFooter
        reducedMotion={reducedMotion}
        onNavigateSection={(sectionId) => {
          if (sectionId === 'team') {
            document
              .getElementById('team')
              ?.scrollIntoView({
                behavior: reducedMotion ? 'auto' : 'smooth',
                block: 'start',
              });
            return;
          }
          handleSelectNavTab(sectionId);
        }}
        onEnterWorkspace={onEnterWorkspace}
        onOpenAgency={handleOpenAgency}
      />

      {/* Agency Contact Modal */}
      <InfoModal
        modal={modal}
        onClose={() => setModal({ type: 'closed' })}
        onCopyAgency={handleCopyAgency}
        onGoToLogbook={() => {
          setModal({ type: 'closed' });
          onEnterWorkspace('schedule');
        }}
      />
    </>
  );
}

export default function App() {
  const [screen, setScreen] = useState<'landing' | 'workspace'>('landing');
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTabId>('home');
  const [lightPreset, setLightPreset] = useState<LightPreset>(loadSavedLight);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LIGHT, lightPreset);
    } catch {
      // ignore storage quota errors
    }
  }, [lightPreset]);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2800);
  }, []);

  const handleCycleLight = useCallback(() => {
    const order: LightPreset[] = ['daylight', 'warm', 'dusk'];
    setLightPreset((prev) => {
      const next = order[(order.indexOf(prev) + 1) % order.length];
      notify(`Pencahayaan panggung: ${LIGHT_LABELS[next]}`);
      return next;
    });
  }, [notify]);

  const handleEnterWorkspace = useCallback((tab: WorkspaceTabId = 'home') => {
    setWorkspaceTab(tab);
    setScreen('workspace');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleBackToLanding = useCallback(() => {
    setScreen('landing');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  return (
    <div
      className={`min-h-screen bg-[#280B0F] text-[#F5EFE6] ${reducedMotion ? 'reduced-motion' : ''}`}
    >
      {screen === 'workspace' ? (
        <WorkspaceApp
          initialTab={workspaceTab}
          lightPreset={lightPreset}
          reducedMotion={reducedMotion}
          onCycleLight={handleCycleLight}
          onBackToLanding={handleBackToLanding}
          onNotify={notify}
        />
      ) : (
        <LandingExperience
          lightPreset={lightPreset}
          reducedMotion={reducedMotion}
          onEnterWorkspace={handleEnterWorkspace}
          onNotify={notify}
        />
      )}

      {/* Clean Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-2xl border border-[#C6B39A]/35 bg-[#3B1319]/95 backdrop-blur-xl px-4 py-3 font-mono-ui text-xs text-[#F5EFE6] shadow-[0_18px_40px_-14px_rgba(12,2,4,0.85)] flex items-center gap-2"
        >
          <Check
            className="w-3.5 h-3.5 text-[#C6B39A]"
            aria-hidden="true"
          />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
