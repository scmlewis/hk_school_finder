import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useDragControls } from 'motion/react';
import { useShallow } from 'zustand/react/shallow';
import { X, Globe, Phone, MapPin, Train, Navigation, Share2, Star, Check, Copy, Home } from 'lucide-react';
import { useStore } from '../store';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { MTR_STATIONS, getDistance } from '../services';
import { extractSchoolNetId } from './filterOptions';
import {
  cn,
  getSchoolAddressByLanguage,
  getSchoolNameByLanguage,
  getSchoolSecondaryNameByLanguage,
  getLevelBadgeColor,
  getLocalizedFinancingLabel,
  getLocalizedGenderLabel,
  getLocalizedReligionLabel,
  getLocalizedLevelLabel,
  getLocalizedDistrictLabel,
  getSchoolLevelByLanguage,
  getSchoolSessionByLanguage,
  getLocalizedSessionLabel,
  safeHref,
} from '../utils';

const MAX_MTR_DISTANCE_KM = 1.5;

const BottomSheet: React.FC = () => {
  const {
    selectedSchool,
    setSelectedSchool,
    setActiveSchoolNet,
    language,
    favorites,
    toggleFavorite,
    homeAddress,
  } = useStore(
    useShallow((s) => ({
      selectedSchool: s.selectedSchool,
      setSelectedSchool: s.setSelectedSchool,
      setActiveSchoolNet: s.setActiveSchoolNet,
      language: s.language,
      favorites: s.favorites,
      toggleFavorite: s.toggleFavorite,
      homeAddress: s.homeAddress,
    }))
  );

  const [activeTab, setActiveTab] = useState<'overview' | 'commute'>('overview');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const dragControls = useDragControls();

  useFocusTrap(dialogRef, Boolean(selectedSchool));

  useEffect(() => {
    setCopiedLink(false);
    setCopiedAddress(false);
    setActiveTab('overview');
  }, [selectedSchool]);

  useEffect(() => {
    if (!selectedSchool) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedSchool(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedSchool, setSelectedSchool]);

  const t = language === 'zh'
    ? {
        tabOverview: '基本資料',
        tabCommute: '交通與港鐵',
        type: '資助種類',
        gender: '學生性別',
        level: '學校級別',
        district: '分區',
        schoolNet: '小一校網',
        netPrefix: '校網',
        filterByNet: '按此校網篩選',
        religion: '宗教',
        session: '授課時間',
        noReligion: '未提供',
        noSession: '未提供',
        website: '網站',
        call: '致電',
        directions: '導航',
        share: '分享',
        copied: '已複製',
        copyAddress: '複製地址',
        save: '收藏學校',
        unsave: '取消收藏',
        noMtr: '1.5 公里範圍內沒有港鐵站',
        fromHome: '距離住家位置',
        walk: '步行',
        km: '公里',
        m: '米',
        minutes: '分鐘',
        close: '關閉',
        tabsLabel: '學校詳情分頁',
      }
    : {
        tabOverview: 'Overview',
        tabCommute: 'Commute & MTR',
        type: 'Financing',
        gender: 'Gender',
        level: 'Level',
        district: 'District',
        schoolNet: 'POA School Net',
        netPrefix: 'Net',
        filterByNet: 'Filter by this school net',
        religion: 'Religion',
        session: 'Session',
        noReligion: 'Not specified',
        noSession: 'Not specified',
        website: 'Website',
        call: 'Call',
        directions: 'Directions',
        share: 'Share',
        copied: 'Copied',
        copyAddress: 'Copy address',
        save: 'Save school',
        unsave: 'Remove from saved',
        noMtr: 'No MTR stations within 1.5 km',
        fromHome: 'Distance from home',
        walk: 'walk',
        km: 'km',
        m: 'm',
        minutes: 'min',
        close: 'Close',
        tabsLabel: 'School details tabs',
      };

  const nearbyStations = useMemo(() => {
    if (!selectedSchool) return [];
    const lat = parseFloat(selectedSchool.Latitude || (selectedSchool as any).latitude || '');
    const lng = parseFloat(selectedSchool.Longitude || (selectedSchool as any).longitude || '');
    if (isNaN(lat) || isNaN(lng)) return [];

    return MTR_STATIONS
      .map((station) => ({
        ...station,
        distance: getDistance(lat, lng, station.lat, station.lng),
      }))
      .filter((s) => s.distance <= MAX_MTR_DISTANCE_KM)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 3);
  }, [selectedSchool]);

  const homeDistanceKm = useMemo(() => {
    if (!selectedSchool || !homeAddress) return null;
    const lat = parseFloat(selectedSchool.Latitude || (selectedSchool as any).latitude || '');
    const lng = parseFloat(selectedSchool.Longitude || (selectedSchool as any).longitude || '');
    if (isNaN(lat) || isNaN(lng)) return null;
    return getDistance(homeAddress.lat, homeAddress.lng, lat, lng);
  }, [selectedSchool, homeAddress]);

  const schoolNetId = selectedSchool ? extractSchoolNetId(selectedSchool) : '';
  const isFavorited = selectedSchool ? favorites.includes(selectedSchool['School No.'] || '') : false;

  const handleShare = async () => {
    if (!selectedSchool) return;
    const schoolId = selectedSchool['School No.'] || '';
    const url = `${window.location.origin}?school=${encodeURIComponent(schoolId)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: getSchoolNameByLanguage(selectedSchool, language), url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
      }
    } catch {
      // User cancelled share or clipboard blocked
    }
  };

  const handleCopyAddress = async () => {
    if (!selectedSchool) return;
    const address = getSchoolAddressByLanguage(selectedSchool, language);
    if (!address) return;
    try {
      await navigator.clipboard.writeText(address);
      setCopiedAddress(true);
      setTimeout(() => setCopiedAddress(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      setActiveTab((prev) => (prev === 'overview' ? 'commute' : 'overview'));
    }
  };

  return (
    <AnimatePresence>
      {selectedSchool && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setSelectedSchool(null)}
            className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px]"
          />

          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={getSchoolNameByLanguage(selectedSchool, language)}
            tabIndex={-1}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 320 }}
            drag="y"
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={0.18}
            onDragEnd={(_, info) => {
              if (info.offset.y > 90 || info.velocity.y > 500) {
                setSelectedSchool(null);
              }
            }}
            className="fixed bottom-0 left-0 right-0 z-50 mx-auto max-w-lg max-h-[82dvh] w-full flex flex-col"
          >
            {/* Polite status for copy actions */}
            <div className="sr-only" aria-live="polite" aria-atomic="true">
              {copiedLink ? t.copied : copiedAddress ? t.copied : ''}
            </div>

            <div className="glass-panel rounded-t-2xl sm:rounded-t-3xl border-b-0 overflow-y-auto panel-scroll px-4 sm:px-6 pt-3 pb-7">
              {/* Drag Handle (scoped drag listener + touch-none so inner scroll never conflicts) */}
              <div
                onPointerDown={(e) => dragControls.start(e)}
                className="w-full flex justify-center pb-3 cursor-grab active:cursor-grabbing touch-none"
              >
                <button
                  type="button"
                  onClick={() => setSelectedSchool(null)}
                  className="py-1 px-6 cursor-pointer group"
                  aria-label={t.close}
                >
                  <div className="w-10 h-1 bg-white/25 group-hover:bg-white/40 transition-colors rounded-full" />
                </button>
              </div>

              {/* Compact Hero Header */}
              <div className="flex justify-between items-start gap-3 mb-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    {(() => {
                      const levelForBadge = getSchoolLevelByLanguage(selectedSchool, 'en') || getSchoolLevelByLanguage(selectedSchool, language);
                      const levelBadge = getLevelBadgeColor(levelForBadge);
                      return (
                        <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${levelBadge.bg} ${levelBadge.text} flex-shrink-0`}>
                          {levelBadge.label}
                        </span>
                      );
                    })()}
                    {schoolNetId && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveSchoolNet(schoolNetId);
                          setSelectedSchool(null);
                        }}
                        title={t.filterByNet}
                        className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-primary/15 text-primary ring-1 ring-inset ring-primary/30 hover:bg-primary/25 transition-colors cursor-pointer"
                      >
                        {t.netPrefix} {schoolNetId}
                      </button>
                    )}
                    <span className="text-xs text-on-surface-variant truncate">
                      {getLocalizedDistrictLabel(selectedSchool, language) || '—'} · {getLocalizedFinancingLabel(selectedSchool, language)}
                    </span>
                  </div>
                  <h2 className="text-base sm:text-lg font-semibold text-on-surface tracking-tight leading-snug">
                    {getSchoolNameByLanguage(selectedSchool, language)}
                  </h2>
                  <p className="text-xs text-on-surface-variant truncate mt-0.5">
                    {getSchoolSecondaryNameByLanguage(selectedSchool, language)}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleFavorite(selectedSchool['School No.'])}
                    aria-pressed={isFavorited}
                    aria-label={isFavorited ? t.unsave : t.save}
                    title={isFavorited ? t.unsave : t.save}
                    className={cn(
                      'w-9 h-9 rounded-xl flex items-center justify-center transition-all cursor-pointer active:scale-[0.95] border',
                      isFavorited
                        ? 'bg-primary/15 border-primary/40 text-primary'
                        : 'bg-surface-container-high border-white/5 text-on-surface-variant hover:text-on-surface'
                    )}
                  >
                    <Star className={cn('w-4 h-4', isFavorited && 'fill-current')} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedSchool(null)}
                    aria-label={t.close}
                    className="w-9 h-9 bg-surface-container-high hover:bg-surface-container-highest border border-white/5 rounded-xl text-on-surface-variant hover:text-on-surface transition-colors flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Responsive Action Bar (wraps cleanly at 375px / high text zoom) */}
              <div className="flex flex-wrap items-center gap-2 mb-4">
                {selectedSchool.Longitude && selectedSchool.Latitude && (
                  <a
                    href={homeAddress
                      ? `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(`${homeAddress.lat},${homeAddress.lng}`)}&destination=${encodeURIComponent(`${selectedSchool.Latitude},${selectedSchool.Longitude}`)}`
                      : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${selectedSchool.Latitude},${selectedSchool.Longitude}`)}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-w-[100px] min-h-9 flex items-center justify-center gap-1.5 bg-primary text-on-primary py-2 px-3 rounded-xl font-semibold text-xs transition-all hover:brightness-110 active:scale-[0.98]"
                  >
                    <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.directions}</span>
                  </a>
                )}
                {selectedSchool.Website && safeHref(selectedSchool.Website) && (
                  <a
                    href={safeHref(selectedSchool.Website)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-w-[84px] min-h-9 flex items-center justify-center gap-1.5 bg-surface-container-high hover:bg-surface-container-highest border border-white/5 text-on-surface py-2 px-3 rounded-xl font-medium text-xs transition-all active:scale-[0.98]"
                  >
                    <Globe className="w-3.5 h-3.5 text-on-surface-variant" aria-hidden="true" />
                    <span>{t.website}</span>
                  </a>
                )}
                {selectedSchool.Telephone && (
                  <a
                    href={`tel:${selectedSchool.Telephone.replace(/[^+\d]/g, '')}`}
                    className="flex-1 min-w-[76px] min-h-9 flex items-center justify-center gap-1.5 bg-surface-container-high hover:bg-surface-container-highest border border-white/5 text-on-surface py-2 px-3 rounded-xl font-medium text-xs transition-all active:scale-[0.98]"
                  >
                    <Phone className="w-3.5 h-3.5 text-on-surface-variant" aria-hidden="true" />
                    <span>{t.call}</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={handleShare}
                  aria-label={t.share}
                  className="min-h-9 px-3 py-2 rounded-xl bg-surface-container-high hover:bg-surface-container-highest border border-white/5 text-on-surface-variant hover:text-on-surface text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-[0.98]"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5 text-primary" aria-hidden="true" /> : <Share2 className="w-3.5 h-3.5" aria-hidden="true" />}
                  <span className={cn(copiedLink && 'text-primary')}>
                    {copiedLink ? t.copied : t.share}
                  </span>
                </button>
              </div>

              {/* WAI-ARIA Interactive Segmented Tabs */}
              <div
                role="tablist"
                aria-label={t.tabsLabel}
                onKeyDown={handleTabKeyDown}
                className="grid grid-cols-2 bg-surface-container-low/90 border border-white/5 rounded-xl p-1 mb-4"
              >
                <button
                  id="sheet-tab-overview"
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'overview'}
                  aria-controls="sheet-panel-overview"
                  tabIndex={activeTab === 'overview' ? 0 : -1}
                  onClick={() => setActiveTab('overview')}
                  className={cn(
                    'min-h-8 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer',
                    activeTab === 'overview'
                      ? 'bg-surface-container-highest text-on-surface font-semibold'
                      : 'text-on-surface-variant hover:text-on-surface'
                  )}
                >
                  {t.tabOverview}
                </button>
                <button
                  id="sheet-tab-commute"
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'commute'}
                  aria-controls="sheet-panel-commute"
                  tabIndex={activeTab === 'commute' ? 0 : -1}
                  onClick={() => setActiveTab('commute')}
                  className={cn(
                    'min-h-8 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-1.5 cursor-pointer',
                    activeTab === 'commute'
                      ? 'bg-surface-container-highest text-on-surface font-semibold'
                      : 'text-on-surface-variant hover:text-on-surface'
                  )}
                >
                  <Train className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.tabCommute}</span>
                  {nearbyStations.length > 0 && (
                    <span className="tabular-nums text-[10px] px-1.5 rounded-full bg-primary/20 text-primary font-semibold">
                      {nearbyStations.length}
                    </span>
                  )}
                </button>
              </div>

              {/* Tab Panels */}
              <AnimatePresence mode="wait">
                {activeTab === 'overview' ? (
                  <motion.div
                    key="overview"
                    id="sheet-panel-overview"
                    role="tabpanel"
                    aria-labelledby="sheet-tab-overview"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.14 }}
                    className="space-y-3"
                  >
                    <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 px-1">
                      {[
                        { label: t.level, value: getLocalizedLevelLabel(selectedSchool, language) },
                        { label: t.gender, value: getLocalizedGenderLabel(selectedSchool, language) },
                        { label: t.religion, value: getLocalizedReligionLabel(selectedSchool, language) || t.noReligion },
                        { label: t.session, value: getLocalizedSessionLabel(getSchoolSessionByLanguage(selectedSchool, 'en'), language) || t.noSession },
                        ...(schoolNetId ? [{ label: t.schoolNet, value: `${t.netPrefix} ${schoolNetId}` }] : []),
                      ].map((row) => (
                        <div key={row.label} className="pb-2 border-b border-white/6">
                          <dt className="text-[11px] text-outline font-medium">{row.label}</dt>
                          <dd className="text-xs sm:text-sm font-medium text-on-surface mt-0.5 leading-snug">
                            {row.value}
                          </dd>
                        </div>
                      ))}
                    </dl>

                    {/* Address with 1-Click Copy */}
                    <div className="flex items-start justify-between gap-2.5 bg-surface-container-low/70 border border-white/6 rounded-xl p-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <MapPin className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" aria-hidden="true" />
                        <p className="text-xs sm:text-sm text-on-surface leading-relaxed">
                          {getSchoolAddressByLanguage(selectedSchool, language)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyAddress}
                        aria-label={t.copyAddress}
                        title={copiedAddress ? t.copied : t.copyAddress}
                        className="w-8 h-8 rounded-lg hover:bg-white/10 text-on-surface-variant hover:text-on-surface transition-colors flex items-center justify-center flex-shrink-0 cursor-pointer"
                      >
                        {copiedAddress ? (
                          <Check className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="commute"
                    id="sheet-panel-commute"
                    role="tabpanel"
                    aria-labelledby="sheet-tab-commute"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.14 }}
                    className="space-y-2.5"
                  >
                    {homeDistanceKm !== null && (
                      <div className="flex items-center justify-between bg-primary/10 border border-primary/25 rounded-xl px-3.5 py-2.5">
                        <div className="flex items-center gap-2">
                          <Home className="w-4 h-4 text-primary" aria-hidden="true" />
                          <span className="text-xs font-medium text-on-surface">{t.fromHome}</span>
                        </div>
                        <span className="text-xs font-mono font-semibold text-primary tabular-nums">
                          {homeDistanceKm < 1
                            ? `${Math.round(homeDistanceKm * 1000)} ${t.m}`
                            : `${homeDistanceKm.toFixed(1)} ${t.km}`}
                        </span>
                      </div>
                    )}

                    {nearbyStations.length > 0 ? (
                      <div className="space-y-2">
                        {nearbyStations.map((station) => {
                          const walkMin = Math.max(1, Math.round(station.distance / 0.075));
                          const barPct = Math.min(100, Math.max(12, Math.round((walkMin / 20) * 100)));
                          return (
                            <div
                              key={station.nameEn}
                              className="bg-surface-container-low/80 border border-white/6 rounded-xl px-3.5 py-2.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="w-7 h-7 rounded-lg bg-surface-container-high flex items-center justify-center flex-shrink-0">
                                    <Train className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-xs sm:text-sm font-medium text-on-surface truncate">
                                      {language === 'zh' ? station.name : station.nameEn}
                                    </p>
                                    <p className="text-[11px] text-on-surface-variant truncate">
                                      {language === 'zh' ? station.nameEn : station.name}
                                    </p>
                                  </div>
                                </div>
                                <div className="text-right tabular-nums flex-shrink-0">
                                  <p className="text-xs font-semibold text-on-surface">
                                    ~{walkMin} {t.minutes}
                                  </p>
                                  <p className="text-[11px] text-outline">
                                    {station.distance.toFixed(1)} {t.km} {t.walk}
                                  </p>
                                </div>
                              </div>
                              <div className="mt-2 h-1 w-full rounded-full bg-white/8 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-primary/75"
                                  style={{ width: `${barPct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="py-6 text-center text-xs text-on-surface-variant">
                        {t.noMtr}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default BottomSheet;
