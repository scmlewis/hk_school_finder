import React, { useEffect, useMemo, useRef, useState, Suspense } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import { useShallow } from 'zustand/react/shallow';
import { AlertCircle, Info, X, Github, List, Map as MapIcon, BarChart3, Star } from 'lucide-react';
import SearchBar from './components/SearchBar';
import FilterBar from './components/FilterBar';
import ActiveFilters from './components/ActiveFilters';
import ListPanel from './components/ListPanel';
import BottomSheet from './components/BottomSheet';
import Loading from './components/Loading';
import { SkeletonStats } from './components/Skeleton';
import { useFocusTrap } from './hooks/useFocusTrap';
import logo from './assets/logo.svg';
import { fetchSchools } from './services';
import { useStore } from './store';
import { cn } from './utils';

const Map = React.lazy(() => import('./components/Map'));
const StatsTab = React.lazy(() => import('./components/StatsTab'));
const FavoritesView = React.lazy(() => import('./components/FavoritesView'));

export default function App() {
  const {
    setSchools,
    setLoading,
    setError,
    setSelectedSchool,
    selectedSchool,
    loading,
    error,
    schoolsCount,
    filteredCount,
    language,
    setLanguage,
    favoritesCount,
    listPanelOpen,
    setListPanelOpen,
    filterBarOpen,
  } = useStore(
    useShallow((s) => ({
      setSchools: s.setSchools,
      setLoading: s.setLoading,
      setError: s.setError,
      setSelectedSchool: s.setSelectedSchool,
      selectedSchool: s.selectedSchool,
      loading: s.loading,
      error: s.error,
      schoolsCount: s.schools.length,
      filteredCount: s.filteredSchools.length,
      language: s.language,
      setLanguage: s.setLanguage,
      favoritesCount: s.favorites.length,
      listPanelOpen: s.listPanelOpen,
      setListPanelOpen: s.setListPanelOpen,
      filterBarOpen: s.filterBarOpen,
    }))
  );

  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [activeView, setActiveView] = useState<'map' | 'stats' | 'favorites'>('map');
  const [deferMap, setDeferMap] = useState(false);
  const [deepLinkNotice, setDeepLinkNotice] = useState<string | null>(null);
  const aboutDialogRef = useRef<HTMLDivElement>(null);

  useFocusTrap(aboutDialogRef, isAboutOpen);

  const t = useMemo(() => (
    language === 'zh'
      ? {
          appName: '香港學校地圖',
          navLabel: '主要導覽',
          skipToContent: '跳至主要內容',
          errorTitle: '無法載入學校資料',
          errorNetwork: '連線失敗，無法取得學校資料，請檢查網絡後重試。',
          retry: '重新載入',
          about: '關於',
          aboutTitle: '關於香港學校地圖',
          aboutOrigin: '資料來源：香港教育局（EDB）及 Data.gov.hk 公開數據集。',
          aboutHowTo: '使用方式：輸入學校名稱搜尋，點擊快速級別膠囊切換幼稚園／小學／中學，或展開篩選器按校網、地區與資助類別縮小範圍。',
          aboutMap: '地圖操作：點擊學校標記檢視詳細資訊與港鐵步程；點擊校網邊界即可篩選該校網學校。',
          close: '關閉',
          data: 'EDB · Data.gov.hk',
          map: '地圖',
          stats: '統計',
          favorites: '收藏',
          listView: '列表',
          authorBy: '開發者',
          githubProfile: 'GitHub 個人頁面',
          githubRepo: '專案倉庫',
          schoolsIndexed: '所學校',
          schoolNotFound: '找不到分享連結指定的學校',
        }
      : {
          appName: 'HK School Finder',
          navLabel: 'Primary navigation',
          skipToContent: 'Skip to main content',
          errorTitle: 'Unable to load school data',
          errorNetwork: 'Connection failed while fetching school records. Please try again.',
          retry: 'Reload',
          about: 'About',
          aboutTitle: 'About HK School Finder',
          aboutOrigin: 'Data sourced from the Hong Kong Education Bureau (EDB) and Data.gov.hk open datasets.',
          aboutHowTo: 'Search by school name, toggle level pills for one-tap filtering, or open Filters for school net, district, financing, gender, and religion.',
          aboutMap: 'Select any marker for school details and nearby MTR walking times. Click a school net polygon to filter within that boundary.',
          close: 'Close',
          data: 'EDB · Data.gov.hk',
          map: 'Map',
          stats: 'Stats',
          favorites: 'Saved',
          listView: 'List',
          authorBy: 'Built by',
          githubProfile: 'GitHub Profile',
          githubRepo: 'Source Repo',
          schoolsIndexed: 'schools',
          schoolNotFound: 'The shared school could not be found.',
        }
  ), [language]);

  // Sync <html lang> with active language (WCAG 3.1.1)
  useEffect(() => {
    document.documentElement.lang = language === 'zh' ? 'zh-Hant-HK' : 'en';
  }, [language]);

  // Fetch school records and hydrate ?school=<id> deep-link if present
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const data = await fetchSchools();
        if (!data || !Array.isArray(data)) {
          throw new Error('Received invalid data format from server');
        }
        setSchools(data);
        setLoading(false);

        const params = new URLSearchParams(window.location.search);
        const sharedId = params.get('school')?.trim();
        if (sharedId) {
          const match = data.find(
            (s) => String(s['School No.'] || s['SCHOOL NO.'] || '').trim() === sharedId
          );
          if (match) {
            setSelectedSchool(match);
          } else {
            setDeepLinkNotice(
              useStore.getState().language === 'zh'
                ? '找不到分享連結指定的學校'
                : 'The shared school could not be found.'
            );
          }
        }
      } catch (err) {
        console.error('Error loading data:', err);
        setError(
          useStore.getState().language === 'zh'
            ? '連線失敗，無法取得學校資料，請檢查網絡後重試。'
            : 'Connection failed while fetching school records. Please try again.'
        );
        setLoading(false);
      }
    };

    loadData();
    const timer = setTimeout(() => setDeferMap(true), 200);
    return () => clearTimeout(timer);
  }, [setSchools, setLoading, setError, setSelectedSchool]);

  // Auto-dismiss deep-link notice
  useEffect(() => {
    if (!deepLinkNotice) return;
    const timer = setTimeout(() => setDeepLinkNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [deepLinkNotice]);

  // Sync selected school into URL query parameter without polluting history stack
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    const schoolId = selectedSchool?.['School No.'] || selectedSchool?.['SCHOOL NO.'];
    if (schoolId) {
      url.searchParams.set('school', String(schoolId));
    } else {
      url.searchParams.delete('school');
    }
    window.history.replaceState({}, '', url.toString());
  }, [selectedSchool]);

  useEffect(() => {
    if (!isAboutOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsAboutOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAboutOpen]);

  if (error) {
    return (
      <MotionConfig reducedMotion="user">
        <main className="h-dvh w-full flex flex-col items-center justify-center bg-surface p-6 text-center">
          <div className="glass-panel rounded-2xl p-8 max-w-sm w-full flex flex-col items-center">
            <div className="w-12 h-12 bg-error-container rounded-xl flex items-center justify-center mb-4">
              <AlertCircle className="w-6 h-6 text-error" />
            </div>
            <h1 className="text-lg font-semibold text-on-surface tracking-tight mb-2">{t.errorTitle}</h1>
            <p className="text-sm text-on-surface-variant leading-relaxed mb-6">{error}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm bg-primary text-on-primary rounded-xl font-semibold transition-all hover:brightness-110 active:scale-[0.98] cursor-pointer"
            >
              {t.retry}
            </button>
          </div>
        </main>
      </MotionConfig>
    );
  }

  const isMapView = activeView === 'map';

  return (
    <MotionConfig reducedMotion="user">
      <div className="h-dvh w-full relative overflow-hidden bg-surface font-sans">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[90] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-primary focus:text-on-primary focus:font-semibold focus:text-sm"
        >
          {t.skipToContent}
        </a>

        {/* Polite screen-reader live region for filter counts */}
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {!loading && schoolsCount > 0
            ? `${filteredCount.toLocaleString()} / ${schoolsCount.toLocaleString()} ${t.schoolsIndexed}`
            : ''}
        </div>

        <Loading visible={loading} />

        {/* Deep-link notice toast */}
        <AnimatePresence>
          {deepLinkNotice && (
            <motion.div
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="fixed top-16 left-1/2 -translate-x-1/2 z-[70] glass-panel rounded-xl px-4 py-2.5 text-xs font-medium text-error flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{deepLinkNotice}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Compact Floating Navigation Pill (leaves map center open on desktop) */}
        <header
          className={cn(
            'fixed top-2.5 sm:top-3 z-50 pointer-events-none flex items-center',
            isMapView
              ? 'left-2.5 right-2.5 md:left-auto md:right-3 justify-between md:justify-end'
              : 'left-2.5 sm:left-3 right-2.5 sm:right-3 justify-between'
          )}
        >
          {/* Brand badge: shown on mobile or non-map views; on desktop map view brand is inside SearchBar */}
          <button
            type="button"
            onClick={() => setActiveView('map')}
            aria-label={t.appName}
            className={cn(
              'glass-panel pointer-events-auto h-11 sm:h-12 px-2.5 sm:px-3 rounded-2xl flex items-center gap-2 hover:bg-surface-container-high/90 transition-colors cursor-pointer min-w-0',
              isMapView && 'md:hidden'
            )}
          >
            <img src={logo} alt="" className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg flex-shrink-0" />
            <span className="text-xs sm:text-sm font-semibold text-on-surface tracking-tight truncate hidden sm:inline">
              {t.appName}
            </span>
          </button>

          {/* Floating Nav & Utility Dock */}
          <nav
            aria-label={t.navLabel}
            className="glass-panel pointer-events-auto h-11 sm:h-12 px-1.5 sm:px-2 rounded-2xl flex items-center gap-1 sm:gap-1.5 flex-shrink-0"
          >
            {/* View Switcher */}
            <div className="flex items-center bg-surface-container-low/80 border border-white/5 rounded-xl p-0.5 gap-0.5">
              {([
                { id: 'map', label: t.map, icon: MapIcon },
                { id: 'stats', label: t.stats, icon: BarChart3 },
                { id: 'favorites', label: t.favorites, icon: Star },
              ] as const).map((tab) => {
                const Icon = tab.icon;
                const active = activeView === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveView(tab.id)}
                    aria-label={tab.label}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'relative min-h-9 sm:min-h-8 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer active:scale-[0.98]',
                      active
                        ? 'bg-primary text-on-primary font-semibold'
                        : 'text-on-surface-variant hover:text-on-surface hover:bg-white/5'
                    )}
                  >
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">{tab.label}</span>
                    {tab.id === 'favorites' && favoritesCount > 0 && (
                      <span
                        className={cn(
                          'tabular-nums text-[10px] font-semibold px-1.5 rounded-full leading-4',
                          active ? 'bg-on-primary/15 text-on-primary' : 'bg-primary/20 text-primary'
                        )}
                      >
                        {favoritesCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="hidden sm:block w-px h-4 bg-white/10" />

            {/* List Toggle */}
            <button
              type="button"
              onClick={() => {
                if (!isMapView) {
                  setActiveView('map');
                  setListPanelOpen(true);
                } else {
                  setListPanelOpen(!listPanelOpen);
                }
              }}
              aria-pressed={isMapView && listPanelOpen}
              aria-label={language === 'zh' ? '切換列表模式' : 'Toggle list view'}
              className={cn(
                'min-h-9 sm:min-h-8 px-2.5 rounded-xl text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer active:scale-[0.98] border',
                isMapView && listPanelOpen
                  ? 'bg-primary text-on-primary border-primary font-semibold'
                  : 'bg-surface-container-low/80 border-white/5 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
              )}
            >
              <List className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden lg:inline">{t.listView}</span>
            </button>

            {/* Compact Language Toggle */}
            <button
              type="button"
              onClick={() => setLanguage(language === 'en' ? 'zh' : 'en')}
              aria-label={language === 'en' ? 'Switch to Traditional Chinese' : '切換至英文'}
              className="min-h-9 sm:min-h-8 px-2.5 rounded-xl bg-surface-container-low/80 border border-white/5 text-[11px] font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-all cursor-pointer active:scale-[0.98]"
            >
              {language === 'en' ? '繁中' : 'EN'}
            </button>

            {/* About Button */}
            <button
              type="button"
              onClick={() => setIsAboutOpen(true)}
              aria-label={t.about}
              className="min-h-9 min-w-9 sm:min-h-8 sm:min-w-8 rounded-xl bg-surface-container-low/80 border border-white/5 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-all flex items-center justify-center cursor-pointer active:scale-[0.98]"
            >
              <Info className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </nav>
        </header>

        {/* Main Content */}
        <main id="main-content" className="w-full h-full relative">
          {isMapView ? (
            <>
              <div className="w-full h-full relative">
                <SearchBar />
                <FilterBar />
                {!filterBarOpen && (
                  <div className="absolute top-[154px] md:top-[108px] left-2.5 md:left-3 right-2.5 md:right-auto z-30 md:w-[372px] pointer-events-none">
                    <div className="pointer-events-auto">
                      <ActiveFilters />
                    </div>
                  </div>
                )}
                {deferMap ? (
                  <Suspense
                    fallback={
                      <div className="w-full h-full flex items-center justify-center text-sm text-on-surface-variant">
                        {language === 'zh' ? '載入地圖...' : 'Loading map...'}
                      </div>
                    }
                  >
                    <Map />
                  </Suspense>
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-sm text-on-surface-variant">
                    {language === 'zh' ? '準備地圖中...' : 'Preparing map...'}
                  </div>
                )}
              </div>
              {listPanelOpen && <ListPanel />}
              <BottomSheet />

              {/* Minimal Bottom-Left Telemetry Pill */}
              <div className="fixed bottom-3 left-3 z-10 pointer-events-none hidden sm:block">
                <div className="glass-panel rounded-xl px-2.5 py-1.5 flex items-center gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1.5 text-on-surface font-medium tabular-nums">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                    {filteredCount.toLocaleString()}
                    <span className="text-on-surface-variant font-normal">
                      / {schoolsCount.toLocaleString()} {t.schoolsIndexed}
                    </span>
                  </span>
                  <span className="w-px h-3 bg-white/10" />
                  <span className="text-[10px] text-outline font-mono">{t.data}</span>
                </div>
              </div>
            </>
          ) : activeView === 'favorites' ? (
            <Suspense
              fallback={
                <div className="h-full pt-24 px-6 max-w-5xl mx-auto">
                  <SkeletonStats />
                </div>
              }
            >
              <FavoritesView onBack={() => setActiveView('map')} />
            </Suspense>
          ) : (
            <Suspense
              fallback={
                <div className="h-full pt-24 px-6 max-w-6xl mx-auto">
                  <SkeletonStats />
                </div>
              }
            >
              <StatsTab />
            </Suspense>
          )}
        </main>

        {/* About Dialog */}
        <AnimatePresence>
          {isAboutOpen && (
            <>
              <motion.button
                type="button"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                aria-label={t.close}
                className="fixed inset-0 z-[60] bg-black/65 backdrop-blur-xs"
                onClick={() => setIsAboutOpen(false)}
              />
              <motion.div
                ref={aboutDialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="about-dialog-title"
                tabIndex={-1}
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.98 }}
                transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
                className="fixed inset-x-0 top-20 z-[61] mx-auto w-[calc(100%-1.5rem)] max-w-lg glass-panel rounded-2xl p-6"
              >
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="flex items-center gap-3">
                    <img src={logo} alt="" className="w-9 h-9 rounded-xl" />
                    <h2 id="about-dialog-title" className="text-lg font-semibold text-on-surface tracking-tight">
                      {t.aboutTitle}
                    </h2>
                  </div>
                  <button
                    type="button"
                    aria-label={t.close}
                    onClick={() => setIsAboutOpen(false)}
                    className="w-9 h-9 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-on-surface-variant hover:text-on-surface transition-colors flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-3 text-sm text-on-surface-variant leading-relaxed">
                  <p>{t.aboutOrigin}</p>
                  <p>{t.aboutHowTo}</p>
                  <p>{t.aboutMap}</p>
                  <div className="border-t border-white/10 pt-4 mt-4 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-outline">{t.authorBy} scmlewis</p>
                    <div className="flex items-center gap-4">
                      <a
                        href="https://github.com/scmlewis"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
                      >
                        <Github className="w-3.5 h-3.5" />
                        {t.githubProfile}
                      </a>
                      <a
                        href="https://github.com/scmlewis/hk_school_finder"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
                      >
                        <Github className="w-3.5 h-3.5" />
                        {t.githubRepo}
                      </a>
                    </div>
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
