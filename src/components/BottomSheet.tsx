import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Globe, Phone, MapPin, Train, Navigation, Share2, Star, Check } from 'lucide-react';
import { useStore } from '../store';
import { MTR_STATIONS, getDistance } from '../services';
import {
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
  const { selectedSchool, setSelectedSchool, language, favorites, toggleFavorite, homeAddress } = useStore();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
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
        type: '資助種類',
        gender: '學生性別',
        level: '學校級別',
        district: '地區',
        religion: '宗教',
        session: '授課時間',
        noReligion: '未提供',
        noSession: '未提供',
        website: '學校網站',
        call: '致電學校',
        directions: '導航',
        share: '分享學校連結',
        copied: '已複製連結',
        favorite: '收藏',
        saved: '已收藏',
        nearbyMtr: '附近港鐵站',
        noMtr: '1.5 公里內無港鐵站',
        walk: '步行',
        km: '公里',
        minutes: '分鐘',
        close: '關閉',
      }
    : {
        type: 'Financing',
        gender: 'Gender',
        level: 'Level',
        district: 'District',
        religion: 'Religion',
        session: 'Session',
        noReligion: 'Not specified',
        noSession: 'Not specified',
        website: 'Website',
        call: 'Call',
        directions: 'Directions',
        share: 'Share school link',
        copied: 'Link copied',
        favorite: 'Save',
        saved: 'Saved',
        nearbyMtr: 'Nearby MTR Stations',
        noMtr: 'No MTR stations within 1.5 km',
        walk: 'walk',
        km: 'km',
        minutes: 'min',
        close: 'Close',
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

  const isFavorited = selectedSchool ? favorites.includes(selectedSchool['School No.']) : false;

  const handleShare = async () => {
    if (!selectedSchool) return;
    const schoolId = selectedSchool['School No.'] || '';
    const url = `${window.location.origin}?school=${encodeURIComponent(schoolId)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: getSchoolNameByLanguage(selectedSchool, language), url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // User cancelled share or clipboard blocked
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
            transition={{ duration: 0.18 }}
            onClick={() => setSelectedSchool(null)}
            className="fixed inset-0 z-40 bg-black/55 backdrop-blur-xs"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={getSchoolNameByLanguage(selectedSchool, language)}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="fixed bottom-0 left-0 right-0 z-50 mx-auto max-w-lg max-h-[88dvh] w-full flex flex-col"
          >
            <div className="glass-panel rounded-t-2xl sm:rounded-t-3xl border-b-0 overflow-y-auto panel-scroll p-4 sm:p-6 pb-8">
              {/* Drag / Collapse Handle */}
              <button
                type="button"
                onClick={() => setSelectedSchool(null)}
                className="w-full flex justify-center pb-3 -mt-1 cursor-pointer group"
                aria-label={t.close}
              >
                <div className="w-10 h-1 bg-white/20 group-hover:bg-white/35 transition-colors rounded-full" />
              </button>

              {/* Header */}
              <div className="flex justify-between items-start gap-3 mb-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <h2 className="text-lg sm:text-xl font-semibold text-on-surface tracking-tight leading-snug">
                      {getSchoolNameByLanguage(selectedSchool, language)}
                    </h2>
                    {(() => {
                      const levelForBadge = getSchoolLevelByLanguage(selectedSchool, 'en') || getSchoolLevelByLanguage(selectedSchool, language);
                      const levelBadge = getLevelBadgeColor(levelForBadge);
                      return (
                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${levelBadge.bg} ${levelBadge.text} flex-shrink-0`}>
                          {levelBadge.label}
                        </span>
                      );
                    })()}
                  </div>
                  <p className="text-xs sm:text-sm text-on-surface-variant">
                    {getSchoolSecondaryNameByLanguage(selectedSchool, language)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSchool(null)}
                  aria-label={t.close}
                  className="p-2 bg-surface-container-high hover:bg-surface-container-highest rounded-xl text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer flex-shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Unified Metadata Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-4">
                {[
                  { label: t.type, value: getLocalizedFinancingLabel(selectedSchool, language) },
                  { label: t.gender, value: getLocalizedGenderLabel(selectedSchool, language) },
                  { label: t.level, value: getLocalizedLevelLabel(selectedSchool, language) },
                  { label: t.district, value: getLocalizedDistrictLabel(selectedSchool, language) || '—' },
                  { label: t.religion, value: getLocalizedReligionLabel(selectedSchool, language) || t.noReligion },
                  { label: t.session, value: getLocalizedSessionLabel(getSchoolSessionByLanguage(selectedSchool, 'en'), language) || t.noSession },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="bg-surface-container-low/80 border border-white/5 rounded-xl p-2.5 sm:p-3"
                  >
                    <p className="text-[10px] uppercase tracking-wider text-outline font-medium mb-1">
                      {item.label}
                    </p>
                    <p className="text-xs sm:text-sm font-medium text-on-surface break-words leading-snug">
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Address */}
              <div className="flex items-start gap-2.5 bg-surface-container-low/60 border border-white/5 rounded-xl p-3 mb-4">
                <MapPin className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                <p className="text-xs sm:text-sm text-on-surface leading-relaxed">
                  {getSchoolAddressByLanguage(selectedSchool, language)}
                </p>
              </div>

              {/* Primary Actions */}
              <div className="grid grid-cols-4 gap-2">
                {selectedSchool.Longitude && selectedSchool.Latitude && (
                  <a
                    href={homeAddress
                      ? `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(`${homeAddress.lat},${homeAddress.lng}`)}&destination=${encodeURIComponent(`${selectedSchool.Latitude},${selectedSchool.Longitude}`)}`
                      : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${selectedSchool.Latitude},${selectedSchool.Longitude}`)}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col items-center justify-center gap-1 bg-primary text-on-primary py-2.5 rounded-xl font-semibold text-xs transition-all hover:brightness-110 active:scale-[0.98]"
                  >
                    <Navigation className="w-4 h-4" />
                    <span>{t.directions}</span>
                  </a>
                )}
                {selectedSchool.Website && safeHref(selectedSchool.Website) && (
                  <a
                    href={safeHref(selectedSchool.Website)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col items-center justify-center gap-1 bg-surface-container-high hover:bg-surface-container-highest border border-white/5 text-on-surface py-2.5 rounded-xl font-medium text-xs transition-all active:scale-[0.98]"
                  >
                    <Globe className="w-4 h-4 text-on-surface-variant" />
                    <span>{t.website}</span>
                  </a>
                )}
                {selectedSchool.Telephone && (
                  <a
                    href={`tel:${selectedSchool.Telephone.replace(/[^+\d]/g, '')}`}
                    className="flex flex-col items-center justify-center gap-1 bg-surface-container-high hover:bg-surface-container-highest border border-white/5 text-on-surface py-2.5 rounded-xl font-medium text-xs transition-all active:scale-[0.98]"
                  >
                    <Phone className="w-4 h-4 text-on-surface-variant" />
                    <span>{t.call}</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => toggleFavorite(selectedSchool['School No.'])}
                  className={`flex flex-col items-center justify-center gap-1 py-2.5 rounded-xl font-medium text-xs transition-all cursor-pointer active:scale-[0.98] border ${
                    isFavorited
                      ? 'bg-primary/15 border-primary/40 text-primary font-semibold'
                      : 'bg-surface-container-high hover:bg-surface-container-highest border-white/5 text-on-surface'
                  }`}
                >
                  <Star className={`w-4 h-4 ${isFavorited ? 'fill-current' : 'text-on-surface-variant'}`} />
                  <span>{isFavorited ? t.saved : t.favorite}</span>
                </button>
              </div>

              {/* Share Button */}
              <button
                type="button"
                onClick={handleShare}
                className="w-full flex items-center justify-center gap-1.5 bg-surface-container-low/80 hover:bg-surface-container-high border border-white/5 text-on-surface-variant hover:text-on-surface py-2.5 rounded-xl font-medium text-xs mt-2 transition-all cursor-pointer active:scale-[0.99]"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-primary" /> : <Share2 className="w-3.5 h-3.5" />}
                <span className={copied ? 'text-primary' : ''}>{copied ? t.copied : t.share}</span>
              </button>

              {/* Nearby MTR */}
              <div className="mt-5 pt-4 border-t border-white/10">
                <div className="flex items-center gap-2 mb-2.5">
                  <Train className="w-4 h-4 text-primary" />
                  <h3 className="text-xs sm:text-sm font-semibold text-on-surface">{t.nearbyMtr}</h3>
                </div>
                {nearbyStations.length > 0 ? (
                  <div className="space-y-2">
                    {nearbyStations.map((station) => {
                      const walkMin = Math.max(1, Math.round(station.distance / 0.075));
                      return (
                        <div
                          key={station.nameEn}
                          className="flex items-center justify-between bg-surface-container-low/80 border border-white/5 rounded-xl px-3 py-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-7 h-7 rounded-lg bg-surface-container-high flex items-center justify-center flex-shrink-0">
                              <Train className="w-3.5 h-3.5 text-on-surface-variant" />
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
                          <div className="text-right tabular-nums flex-shrink-0 ml-2">
                            <p className="text-xs font-semibold text-on-surface">
                              {station.distance.toFixed(1)} {t.km}
                            </p>
                            <p className="text-[11px] text-on-surface-variant">
                              ~{walkMin} {t.minutes} {t.walk}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-on-surface-variant">{t.noMtr}</p>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default BottomSheet;
