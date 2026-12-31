import React, { useMemo, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useShallow } from 'zustand/react/shallow';
import { Star, MapPin, Globe, Phone, ArrowLeft, Navigation, LayoutGrid, Table2, Undo2 } from 'lucide-react';
import { useStore } from '../store';
import { MTR_STATIONS, getDistance } from '../services';
import { extractSchoolNetId } from './filterOptions';
import {
  cn,
  getSchoolNameByLanguage,
  getSchoolSecondaryNameByLanguage,
  getSchoolAddressByLanguage,
  getLevelBadgeColor,
  getLocalizedFinancingLabel,
  getLocalizedDistrictLabel,
  getLocalizedGenderLabel,
  getLocalizedReligionLabel,
  getLocalizedSessionLabel,
  getSchoolSessionByLanguage,
  getSchoolLevelByLanguage,
  safeHref,
} from '../utils';

interface FavoritesViewProps {
  onBack: () => void;
}

const FavoritesView: React.FC<FavoritesViewProps> = ({ onBack }) => {
  const { schools, favorites, toggleFavorite, setSelectedSchool, language, homeAddress } = useStore(
    useShallow((s) => ({
      schools: s.schools,
      favorites: s.favorites,
      toggleFavorite: s.toggleFavorite,
      setSelectedSchool: s.setSelectedSchool,
      language: s.language,
      homeAddress: s.homeAddress,
    }))
  );

  const [viewMode, setViewMode] = useState<'cards' | 'compare'>('cards');
  const [undoItem, setUndoItem] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    if (!undoItem) return;
    const timer = setTimeout(() => setUndoItem(null), 5000);
    return () => clearTimeout(timer);
  }, [undoItem]);

  const t = language === 'zh'
    ? {
        title: '已收藏學校',
        empty: '尚未收藏任何學校',
        hint: '在地圖上點擊學校並按下「收藏」，即可將心儀學校儲存在這裡進行並排比較。',
        backToMap: '返回地圖',
        remove: '移除收藏',
        removed: '已移除收藏',
        undo: '復原',
        cardsView: '卡片',
        compareView: '並排比較',
        directions: '導航',
        website: '網站',
        call: '致電',
        schoolsUnit: '所學校',
        colSchool: '學校',
        colNet: '小一校網',
        colDistrict: '分區',
        colFinancing: '資助種類',
        colGender: '性別',
        colSession: '授課時間',
        colReligion: '宗教',
        colMtr: '最近港鐵站',
        colHome: '距住家',
        netPrefix: '校網',
        minWalk: '分鐘步行',
      }
    : {
        title: 'Saved Schools',
        empty: 'No saved schools yet',
        hint: 'Select any school on the map and tap Save to shortlist and compare schools side-by-side.',
        backToMap: 'Back to Map',
        remove: 'Remove from saved',
        removed: 'Removed from saved',
        undo: 'Undo',
        cardsView: 'Cards',
        compareView: 'Compare',
        directions: 'Directions',
        website: 'Website',
        call: 'Call',
        schoolsUnit: 'schools',
        colSchool: 'School',
        colNet: 'POA Net',
        colDistrict: 'District',
        colFinancing: 'Financing',
        colGender: 'Gender',
        colSession: 'Session',
        colReligion: 'Religion',
        colMtr: 'Nearest MTR',
        colHome: 'From Home',
        netPrefix: 'Net',
        minWalk: 'min walk',
      };

  const favoriteSchools = useMemo(
    () => schools.filter((s) => favorites.includes(s['School No.'] || '')),
    [schools, favorites]
  );

  const handleRemove = (id: string, name: string) => {
    toggleFavorite(id);
    setUndoItem({ id, name });
  };

  const handleUndo = () => {
    if (!undoItem) return;
    toggleFavorite(undoItem.id);
    setUndoItem(null);
  };

  const getNearestMtr = (latStr?: string, lngStr?: string) => {
    const lat = parseFloat(latStr || '');
    const lng = parseFloat(lngStr || '');
    if (isNaN(lat) || isNaN(lng)) return null;
    let best: { name: string; nameEn: string; dist: number } | null = null;
    for (const st of MTR_STATIONS) {
      const dist = getDistance(lat, lng, st.lat, st.lng);
      if (!best || dist < best.dist) {
        best = { name: st.name, nameEn: st.nameEn, dist };
      }
    }
    if (!best || best.dist > 2.5) return null;
    const walkMin = Math.max(1, Math.round(best.dist / 0.075));
    return `${language === 'zh' ? best.name : best.nameEn} (~${walkMin} ${t.minWalk})`;
  };

  return (
    <div className="h-full pt-20 sm:pt-24 px-3 sm:px-6 pb-10 overflow-y-auto panel-scroll">
      <div className="max-w-5xl mx-auto space-y-5">
        {favoriteSchools.length === 0 ? (
          <div className="max-w-lg mx-auto mt-12">
            <div className="glass-panel rounded-2xl p-8 sm:p-10 text-center">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-4">
                <Star className="w-6 h-6 text-primary" aria-hidden="true" />
              </div>
              <h1 className="text-lg font-semibold text-on-surface tracking-tight">{t.empty}</h1>
              <p className="text-sm text-on-surface-variant leading-relaxed mt-2 max-w-sm mx-auto">
                {t.hint}
              </p>
              <button
                type="button"
                onClick={onBack}
                className="mt-6 px-5 py-2.5 bg-primary text-on-primary rounded-xl font-semibold text-sm inline-flex items-center gap-2 transition-all hover:brightness-110 active:scale-[0.98] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                {t.backToMap}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-4 pb-3 border-b border-white/10">
              <div>
                <h1 className="text-2xl sm:text-3xl font-semibold text-on-surface tracking-tight">{t.title}</h1>
                <p className="text-sm text-on-surface-variant mt-1 tabular-nums">
                  {favoriteSchools.length} {t.schoolsUnit}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="inline-flex items-center bg-surface-container border border-white/8 rounded-xl p-1 gap-0.5">
                  <button
                    type="button"
                    aria-pressed={viewMode === 'cards'}
                    onClick={() => setViewMode('cards')}
                    className={cn(
                      'min-h-8 px-2.5 py-1 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-all cursor-pointer',
                      viewMode === 'cards'
                        ? 'bg-primary text-on-primary font-semibold'
                        : 'text-on-surface-variant hover:text-on-surface'
                    )}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.cardsView}</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={viewMode === 'compare'}
                    onClick={() => setViewMode('compare')}
                    className={cn(
                      'min-h-8 px-2.5 py-1 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-all cursor-pointer',
                      viewMode === 'compare'
                        ? 'bg-primary text-on-primary font-semibold'
                        : 'text-on-surface-variant hover:text-on-surface'
                    )}
                  >
                    <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.compareView}</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={onBack}
                  className="min-h-10 px-3.5 py-2 bg-surface-container hover:bg-surface-container-high border border-white/10 text-on-surface rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.backToMap}
                </button>
              </div>
            </div>

            {viewMode === 'compare' ? (
              <div className="rounded-2xl bg-surface-container border border-white/10 overflow-x-auto panel-scroll">
                <table className="w-full text-left border-collapse min-w-[760px]">
                  <thead>
                    <tr className="border-b border-white/10 bg-surface-container-low/70 text-[11px] uppercase tracking-wider text-outline">
                      <th className="py-3 px-4 font-semibold">{t.colSchool}</th>
                      <th className="py-3 px-3 font-semibold">{t.colNet}</th>
                      <th className="py-3 px-3 font-semibold">{t.colDistrict}</th>
                      <th className="py-3 px-3 font-semibold">{t.colFinancing}</th>
                      <th className="py-3 px-3 font-semibold">{t.colGender}</th>
                      <th className="py-3 px-3 font-semibold">{t.colSession}</th>
                      <th className="py-3 px-3 font-semibold">{t.colReligion}</th>
                      <th className="py-3 px-3 font-semibold">{t.colMtr}</th>
                      {homeAddress && <th className="py-3 px-3 font-semibold">{t.colHome}</th>}
                      <th className="py-3 px-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/6 text-xs">
                    {favoriteSchools.map((school) => {
                      const id = school['School No.'] || '';
                      const name = getSchoolNameByLanguage(school, language);
                      const netId = extractSchoolNetId(school);
                      const nearestMtr = getNearestMtr(school.Latitude, school.Longitude);
                      const lat = parseFloat(school.Latitude || '');
                      const lng = parseFloat(school.Longitude || '');
                      const homeDist =
                        homeAddress && !isNaN(lat) && !isNaN(lng)
                          ? getDistance(homeAddress.lat, homeAddress.lng, lat, lng)
                          : null;

                      return (
                        <tr key={id} className="hover:bg-white/4 transition-colors">
                          <td className="py-3 px-4 max-w-[240px]">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedSchool(school);
                                onBack();
                              }}
                              className="text-left font-semibold text-on-surface hover:text-primary transition-colors cursor-pointer line-clamp-2"
                            >
                              {name}
                            </button>
                          </td>
                          <td className="py-3 px-3 tabular-nums">
                            {netId ? (
                              <span className="px-1.5 py-0.5 rounded-md bg-primary/15 text-primary font-semibold">
                                {t.netPrefix} {netId}
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="py-3 px-3 text-on-surface-variant">{getLocalizedDistrictLabel(school, language) || '—'}</td>
                          <td className="py-3 px-3 text-on-surface">{getLocalizedFinancingLabel(school, language)}</td>
                          <td className="py-3 px-3 text-on-surface-variant">{getLocalizedGenderLabel(school, language)}</td>
                          <td className="py-3 px-3 text-on-surface-variant">
                            {getLocalizedSessionLabel(getSchoolSessionByLanguage(school, 'en'), language) || '—'}
                          </td>
                          <td className="py-3 px-3 text-on-surface-variant">{getLocalizedReligionLabel(school, language) || '—'}</td>
                          <td className="py-3 px-3 text-on-surface-variant tabular-nums">{nearestMtr || '—'}</td>
                          {homeAddress && (
                            <td className="py-3 px-3 font-mono text-primary tabular-nums">
                              {homeDist !== null
                                ? homeDist < 1
                                  ? `${Math.round(homeDist * 1000)}m`
                                  : `${homeDist.toFixed(1)}km`
                                : '—'}
                            </td>
                          )}
                          <td className="py-3 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleRemove(id, name)}
                              aria-label={`${t.remove}: ${name}`}
                              className="p-1.5 rounded-lg text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                            >
                              <Star className="w-4 h-4 fill-current" aria-hidden="true" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {favoriteSchools.map((school) => {
                  const id = school['School No.'] || '';
                  const name = getSchoolNameByLanguage(school, language);
                  const levelForBadge = getSchoolLevelByLanguage(school, 'en') || getSchoolLevelByLanguage(school, language);
                  const levelBadge = getLevelBadgeColor(levelForBadge);
                  const websiteHref = safeHref(school.Website);
                  const netId = extractSchoolNetId(school);

                  return (
                    <article
                      key={id}
                      className="rounded-2xl bg-surface-container border border-white/8 p-4 sm:p-5 flex flex-col justify-between gap-4 hover:border-white/15 transition-colors"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3 mb-3">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedSchool(school);
                              onBack();
                            }}
                            className="flex items-start gap-3 min-w-0 text-left group cursor-pointer"
                          >
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 font-semibold text-xs mt-0.5 ${levelBadge.bg} ${levelBadge.text}`}
                            >
                              {levelBadge.label}
                            </div>
                            <div className="min-w-0">
                              <h2 className="text-sm sm:text-base font-semibold text-on-surface group-hover:text-primary transition-colors line-clamp-2 leading-snug">
                                {name}
                              </h2>
                              <p className="text-xs text-on-surface-variant truncate mt-0.5">
                                {getSchoolSecondaryNameByLanguage(school, language)}
                              </p>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemove(id, name)}
                            className="w-9 h-9 rounded-xl text-primary hover:bg-primary/10 transition-colors flex items-center justify-center cursor-pointer flex-shrink-0"
                            title={t.remove}
                            aria-label={`${t.remove}: ${name}`}
                          >
                            <Star className="w-5 h-5 fill-current" aria-hidden="true" />
                          </button>
                        </div>

                        <div className="flex flex-wrap gap-1.5 mb-3">
                          {netId && (
                            <span className="text-xs px-2.5 py-0.5 rounded-lg bg-primary/15 text-primary font-medium">
                              {t.netPrefix} {netId}
                            </span>
                          )}
                          <span className="text-xs px-2.5 py-0.5 rounded-lg bg-surface-container-low border border-white/5 text-on-surface-variant">
                            {getLocalizedDistrictLabel(school, language) || '—'}
                          </span>
                          <span className="text-xs px-2.5 py-0.5 rounded-lg bg-surface-container-low border border-white/5 text-on-surface-variant">
                            {getLocalizedFinancingLabel(school, language)}
                          </span>
                        </div>

                        <div className="flex items-start gap-2 text-xs text-on-surface-variant">
                          <MapPin className="w-3.5 h-3.5 flex-shrink-0 mt-0.5 text-outline" aria-hidden="true" />
                          <span className="leading-relaxed">{getSchoolAddressByLanguage(school, language)}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-3 border-t border-white/5">
                        {school.Longitude && school.Latitude && (
                          <a
                            href={homeAddress
                              ? `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(`${homeAddress.lat},${homeAddress.lng}`)}&destination=${encodeURIComponent(`${school.Latitude},${school.Longitude}`)}`
                              : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${school.Latitude},${school.Longitude}`)}`
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 min-h-9 flex items-center justify-center gap-1.5 bg-primary text-on-primary py-2 rounded-xl font-semibold text-xs transition-all hover:brightness-110 active:scale-[0.98]"
                          >
                            <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                            {t.directions}
                          </a>
                        )}
                        {websiteHref && (
                          <a
                            href={websiteHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 min-h-9 flex items-center justify-center gap-1.5 bg-surface-container-high hover:bg-surface-container-highest border border-white/5 text-on-surface py-2 rounded-xl font-medium text-xs transition-all active:scale-[0.98]"
                          >
                            <Globe className="w-3.5 h-3.5 text-on-surface-variant" aria-hidden="true" />
                            {t.website}
                          </a>
                        )}
                        {school.Telephone && (
                          <a
                            href={`tel:${school.Telephone.replace(/[^+\d]/g, '')}`}
                            className="flex-1 min-h-9 flex items-center justify-center gap-1.5 bg-surface-container-high hover:bg-surface-container-highest border border-white/5 text-on-surface py-2 rounded-xl font-medium text-xs transition-all active:scale-[0.98]"
                          >
                            <Phone className="w-3.5 h-3.5 text-on-surface-variant" aria-hidden="true" />
                            {t.call}
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* Undo Toast on Removal */}
      <AnimatePresence>
        {undoItem && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 glass-panel rounded-xl px-4 py-2.5 flex items-center gap-3 text-xs"
          >
            <span className="text-on-surface truncate max-w-[200px]">
              {t.removed}: {undoItem.name}
            </span>
            <button
              type="button"
              onClick={handleUndo}
              className="inline-flex items-center gap-1 text-primary font-semibold hover:underline cursor-pointer flex-shrink-0"
            >
              <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
              {t.undo}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default FavoritesView;
