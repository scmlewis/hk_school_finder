import React, { useEffect, useMemo, useState, Suspense } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'motion/react';
import { AlertCircle, Info, X, Github, List, Map as MapIcon, BarChart3, Star } from 'lucide-react';
import SearchBar from './components/SearchBar';
import FilterBar from './components/FilterBar';
import ActiveFilters from './components/ActiveFilters';
import ListPanel from './components/ListPanel';
import BottomSheet from './components/BottomSheet';
import Loading from './components/Loading';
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
    loading,
    error,
    schools,
    filteredSchools,
    language,
    setLanguage,
    favorites,
    listPanelOpen,
    setListPanelOpen,
    filterBarOpen,
  } = useStore();
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [activeView, setActiveView] = useState<'map' | 'stats' | 'favorites'>('map');
  const [deferMap, setDeferMap] = useState(false);

  const t = useMemo(() => (
    language === 'zh'
      ? {
          appName: '香港學校地圖',
          skipToContent: '跳至主要內容',
          loading: '載入香港學校資料中...',
          errorTitle: '無法載入學校資料',
          retry: '重新載入',
          about: '關於',
          aboutTitle: '關於香港學校地圖',
          aboutOrigin: '資料來源：香港教育局（EDB）及 Data.gov.hk 公開數據集。',
          aboutHowTo: '使用方式：輸入學校名稱搜尋，或展開篩選面板按級別、地區、資助類別、性別及宗教縮小範圍。',
          aboutMap: '地圖操作：點擊地圖上的學校標記查看詳細資料、附近港鐵站步程及聯絡方式；點擊校網邊界可篩選該校網學校。',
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
        }
      : {
          appName: 'HK School Finder',
          skipToContent: 'Skip to main content',
          loading: 'Loading HK school data...',
          errorTitle: 'Unable to load school data',
          retry: 'Reload',
          about: 'About',
          aboutTitle: 'About HK School Finder',
          aboutOrigin: 'Data sourced from the Hong Kong Education Bureau (EDB) and Data.gov.hk open datasets.',
          aboutHowTo: 'Search by school name in English or Traditional Chinese, then refine by level, district, financing type, gender, or religion.',
          aboutMap: 'Select any map marker to inspect school details, nearby MTR walking times, and contact links. Click a school net polygon to filter within that boundary.',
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
        }
  ), [language]);

  useEffect(() => {
    const checkConnectivity = async () => {
      try {
        const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
        await axios.get(`${baseUrl}/api/test`, { timeout: 5000 });
      } catch (err: any) {
        console.error('Connectivity test failed:', err.message);
      }
    };
    checkConnectivity();

    const loadData = async () => {
      try {
        setLoading(true);
        const data = await fetchSchools();
        if (!data || !Array.isArray(data)) {
          throw new Error('Received invalid data format from server');
        }
        setSchools(data);
        setLoading(false);
      } catch (err) {
        console.error('Error loading data:', err);
        setError('Connection failed while fetching school records. Please try again.');
        setLoading(false);
      }
    };

    loadData();
    const timer = setTimeout(() => setDeferMap(true), 250);
    return () => clearTimeout(timer);
  }, [setSchools, setLoading, setError]);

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
    );
  }

  return (
    <div className="h-dvh w-full relative overflow-hidden bg-surface font-sans">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[90] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-primary focus:text-on-primary focus:font-semibold focus:text-sm"
      >
        {t.skipToContent}
      </a>

      <Loading visible={loading} />

      {/* Unified Floating Header Dock */}
      <header className="fixed top-2.5 sm:top-3 left-2.5 sm:left-3 right-2.5 sm:right-3 z-50 pointer-events-none">
        <div className="glass-panel pointer-events-auto h-12 sm:h-14 px-2 sm:px-3 rounded-2xl flex items-center justify-between gap-2">
          {/* Brand */}
          <button
            type="button"
            onClick={() => setActiveView('map')}
            className="flex items-center gap-2 sm:gap-2.5 pl-1 pr-2 py-1 rounded-xl hover:bg-white/5 transition-colors cursor-pointer min-w-0"
          >
            <img src={logo} alt="" className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex-shrink-0" />
            <span className="text-sm sm:text-base font-semibold text-on-surface tracking-tight truncate">
              {t.appName}
            </span>
          </button>

          {/* Primary Navigation & Utilities */}
          <nav aria-label="Primary navigation" className="flex items-center gap-1 sm:gap-1.5 flex-shrink-0">
            {/* View Switcher */}
            <div className="flex items-center bg-surface-container-low/90 border border-white/5 rounded-xl p-1 gap-0.5">
              <button
                type="button"
                onClick={() => setActiveView('map')}
                aria-current={activeView === 'map' ? 'page' : undefined}
                className={cn(
                  'px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer active:scale-[0.98]',
                  activeView === 'map'
                    ? 'bg-primary text-on-primary font-semibold shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface hover:bg-white/5'
                )}
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span className="hidden xs:inline sm:inline">{t.map}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveView('stats')}
                aria-current={activeView === 'stats' ? 'page' : undefined}
                className={cn(
                  'px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer active:scale-[0.98]',
                  activeView === 'stats'
                    ? 'bg-primary text-on-primary font-semibold shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface hover:bg-white/5'
                )}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.stats}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveView('favorites')}
                aria-current={activeView === 'favorites' ? 'page' : undefined}
                className={cn(
                  'px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer active:scale-[0.98] relative',
                  activeView === 'favorites'
                    ? 'bg-primary text-on-primary font-semibold shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface hover:bg-white/5'
                )}
              >
                <Star className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.favorites}</span>
                {favorites.length > 0 && (
                  <span
                    className={cn(
                      'tabular-nums text-[10px] font-semibold px-1.5 py-0.2 rounded-full leading-4',
                      activeView === 'favorites'
                        ? 'bg-on-primary/15 text-on-primary'
                        : 'bg-primary/20 text-primary'
                    )}
                  >
                    {favorites.length}
                  </span>
                )}
              </button>
            </div>

            <div className="hidden sm:block w-px h-5 bg-white/10 mx-0.5" />

            {/* List Drawer Toggle */}
            <button
              type="button"
              onClick={() => {
                if (activeView !== 'map') {
                  setActiveView('map');
                  setListPanelOpen(true);
                } else {
                  setListPanelOpen(!listPanelOpen);
                }
              }}
              aria-pressed={activeView === 'map' && listPanelOpen}
              aria-label={language === 'zh' ? '列表模式' : 'Toggle list view'}
              className={cn(
                'h-8 sm:h-9 px-2.5 sm:px-3 rounded-xl text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer active:scale-[0.98] border',
                activeView === 'map' && listPanelOpen
                  ? 'bg-primary text-on-primary border-primary font-semibold'
                  : 'bg-surface-container-low/90 border-white/5 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
              )}
            >
              <List className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden md:inline">{t.listView}</span>
            </button>

            {/* Language Toggle */}
            <div className="flex items-center bg-surface-container-low/90 border border-white/5 rounded-xl p-1 gap-0.5">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={cn(
                  'px-2 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer active:scale-[0.98]',
                  language === 'en'
                    ? 'bg-surface-container-highest text-on-surface'
                    : 'text-on-surface-variant hover:text-on-surface'
                )}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLanguage('zh')}
                className={cn(
                  'px-2 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer active:scale-[0.98]',
                  language === 'zh'
                    ? 'bg-surface-container-highest text-on-surface'
                    : 'text-on-surface-variant hover:text-on-surface'
                )}
              >
                繁中
              </button>
            </div>

            {/* About Button */}
            <button
              type="button"
              onClick={() => setIsAboutOpen(true)}
              aria-label={t.about}
              className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl bg-surface-container-low/90 border border-white/5 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-all flex items-center justify-center cursor-pointer active:scale-[0.98]"
            >
              <Info className="w-4 h-4" />
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main id="main-content" className="w-full h-full relative">
        {activeView === 'map' ? (
          <>
            <div className="w-full h-full relative">
              <SearchBar />
              <FilterBar />
              {!filterBarOpen && (
                <div className="absolute top-[118px] sm:top-[128px] left-2.5 sm:left-3 right-2.5 sm:right-auto z-30 sm:w-[360px] pointer-events-none">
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

            {/* Map-only Compact Telemetry Pill */}
            <div className="fixed bottom-3 left-3 z-10 pointer-events-none hidden sm:block">
              <div className="glass-panel rounded-xl px-3 py-1.5 flex items-center gap-2.5 text-xs">
                <span className="inline-flex items-center gap-1.5 text-on-surface font-medium tabular-nums">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                  {filteredSchools.length.toLocaleString()}
                  <span className="text-on-surface-variant font-normal">
                    / {schools.length.toLocaleString()} {t.schoolsIndexed}
                  </span>
                </span>
                <span className="w-px h-3 bg-white/10" />
                <span className="text-[11px] text-outline font-mono">{t.data}</span>
              </div>
            </div>
          </>
        ) : activeView === 'favorites' ? (
          <Suspense
            fallback={
              <div className="w-full h-full flex items-center justify-center text-sm text-on-surface-variant">
                {language === 'zh' ? '載入收藏...' : 'Loading saved schools...'}
              </div>
            }
          >
            <FavoritesView onBack={() => setActiveView('map')} />
          </Suspense>
        ) : (
          <Suspense
            fallback={
              <div className="w-full h-full flex items-center justify-center text-sm text-on-surface-variant">
                {language === 'zh' ? '載入統計資料...' : 'Loading statistics...'}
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
              transition={{ duration: 0.18 }}
              aria-label={t.close}
              className="fixed inset-0 z-[60] bg-black/65 backdrop-blur-xs"
              onClick={() => setIsAboutOpen(false)}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="about-dialog-title"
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
                  className="w-8 h-8 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-on-surface-variant hover:text-on-surface transition-colors flex items-center justify-center cursor-pointer"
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
  );
}
