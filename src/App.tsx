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
          errorTitle: '無法載入學校資料',
          retry: '重新載入',
          about: '關於',
          aboutTitle: '關於香港學校地圖',
          aboutOrigin: '資料來源：香港教育局（EDB）及 Data.gov.hk 公開數據集。',
          aboutHowTo: '使用方式：輸入學校名稱搜尋，點擊快速級別膠囊切換幼稚園/小學/中學，或展開篩選器按地區與資助類別縮小範圍。',
          aboutMap: '地圖操作：點擊學校標記檢視詳細資訊與港鐵步程；點擊校網多邊形即可篩選該校網學校。',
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
          errorTitle: 'Unable to load school data',
          retry: 'Reload',
          about: 'About',
          aboutTitle: 'About HK School Finder',
          aboutOrigin: 'Data sourced from the Hong Kong Education Bureau (EDB) and Data.gov.hk open datasets.',
          aboutHowTo: 'Search by school name, toggle level pills for one-tap filtering, or open Filters for district, financing, gender, and religion.',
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
    const timer = setTimeout(() => setDeferMap(true), 200);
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

  const isMapView = activeView === 'map';

  return (
    <div className="h-dvh w-full relative overflow-hidden bg-surface font-sans">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[90] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-primary focus:text-on-primary focus:font-semibold focus:text-sm"
      >
        {t.skipToContent}
      </a>

      <Loading visible={loading} />

      {/* Compact Floating Navigation Pill (leaves map center open on desktop) */}
      <header
        className={cn(
          'fixed top-2.5 sm:top-3 z-50 pointer-events-none flex items-center',
          isMapView
            ? 'left-2.5 right-2.5 md:left-auto md:right-3 justify-between md:justify-end'
            : 'left-2.5 sm:left-3 right-2.5 sm:right-3 justify-between'
        )}
      >
        {/* Brand badge: always shown on mobile or on non-map views; on desktop map view brand is inside SearchBar */}
        <button
          type="button"
          onClick={() => setActiveView('map')}
          className={cn(
            'glass-panel pointer-events-auto h-11 sm:h-12 px-2.5 sm:px-3 rounded-2xl flex items-center gap-2 hover:bg-surface-container-high/90 transition-colors cursor-pointer min-w-0',
            isMapView && 'md:hidden'
          )}
        >
          <img src={logo} alt="" className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg flex-shrink-0" />
          <span className="text-xs sm:text-sm font-semibold text-on-surface tracking-tight truncate hidden xs:inline sm:inline">
            {t.appName}
          </span>
        </button>

        {/* Floating Nav & Utility Dock */}
        <nav
          aria-label="Primary navigation"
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
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer active:scale-[0.98]',
                    active
                      ? 'bg-primary text-on-primary font-semibold'
                      : 'text-on-surface-variant hover:text-on-surface hover:bg-white/5'
                  )}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{tab.label}</span>
                  {tab.id === 'favorites' && favorites.length > 0 && (
                    <span
                      className={cn(
                        'tabular-nums text-[10px] font-semibold px-1.5 rounded-full leading-4',
                        active ? 'bg-on-primary/15 text-on-primary' : 'bg-primary/20 text-primary'
                      )}
                    >
                      {favorites.length}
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
            aria-label={language === 'zh' ? '列表模式' : 'Toggle list view'}
            className={cn(
              'h-8 px-2.5 rounded-xl text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer active:scale-[0.98] border',
              isMapView && listPanelOpen
                ? 'bg-primary text-on-primary border-primary font-semibold'
                : 'bg-surface-container-low/80 border-white/5 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
            )}
          >
            <List className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">{t.listView}</span>
          </button>

          {/* Compact Language Toggle (single button flip saves space) */}
          <button
            type="button"
            onClick={() => setLanguage(language === 'en' ? 'zh' : 'en')}
            aria-label={language === 'en' ? 'Switch to Traditional Chinese' : '切換至英文'}
            className="h-8 px-2.5 rounded-xl bg-surface-container-low/80 border border-white/5 text-[11px] font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-all cursor-pointer active:scale-[0.98]"
          >
            {language === 'en' ? '繁中' : 'EN'}
          </button>

          {/* About Button */}
          <button
            type="button"
            onClick={() => setIsAboutOpen(true)}
            aria-label={t.about}
            className="h-8 w-8 rounded-xl bg-surface-container-low/80 border border-white/5 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-all flex items-center justify-center cursor-pointer active:scale-[0.98]"
          >
            <Info className="w-3.5 h-3.5" />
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
                <div className="absolute top-[148px] md:top-[104px] left-2.5 md:left-3 right-2.5 md:right-auto z-30 md:w-[372px] pointer-events-none">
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
                  {filteredSchools.length.toLocaleString()}
                  <span className="text-on-surface-variant font-normal">
                    / {schools.length.toLocaleString()} {t.schoolsIndexed}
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
