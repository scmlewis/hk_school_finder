import React from 'react';
import { Star, MapPin, Globe, Phone, ArrowLeft, Navigation } from 'lucide-react';
import { useStore } from '../store';
import {
  getSchoolNameByLanguage,
  getSchoolSecondaryNameByLanguage,
  getSchoolAddressByLanguage,
  getLevelBadgeColor,
  getLocalizedFinancingLabel,
  getLocalizedDistrictLabel,
  getSchoolLevelByLanguage,
  safeHref,
} from '../utils';

interface FavoritesViewProps {
  onBack: () => void;
}

const FavoritesView: React.FC<FavoritesViewProps> = ({ onBack }) => {
  const { schools, favorites, toggleFavorite, setSelectedSchool, language, homeAddress } = useStore();

  const t = language === 'zh'
    ? {
        title: '已收藏學校',
        empty: '尚未收藏任何學校',
        hint: '在地圖上點擊學校並按下「收藏」，即可將心儀學校儲存在這裡方便比較。',
        backToMap: '返回地圖',
        remove: '移除收藏',
        viewOnMap: '在地圖查看',
        directions: '導航',
        website: '網站',
        call: '致電',
        schoolsUnit: '所學校',
      }
    : {
        title: 'Saved Schools',
        empty: 'No saved schools yet',
        hint: 'Select any school on the map and tap Save to build your shortlist here.',
        backToMap: 'Back to Map',
        remove: 'Remove from saved',
        viewOnMap: 'Show on Map',
        directions: 'Directions',
        website: 'Website',
        call: 'Call',
        schoolsUnit: 'schools',
      };

  const favoriteSchools = schools.filter((s) => favorites.includes(s['School No.']));

  if (favoriteSchools.length === 0) {
    return (
      <div className="h-full pt-20 sm:pt-24 px-3 sm:px-6 pb-8 overflow-y-auto panel-scroll">
        <div className="max-w-lg mx-auto mt-12">
          <div className="glass-panel rounded-2xl p-8 sm:p-10 text-center">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-4">
              <Star className="w-6 h-6 text-primary" />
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
              <ArrowLeft className="w-4 h-4" />
              {t.backToMap}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full pt-20 sm:pt-24 px-3 sm:px-6 pb-10 overflow-y-auto panel-scroll">
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="flex items-end justify-between gap-4 pb-2 border-b border-white/10">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-on-surface tracking-tight">{t.title}</h1>
            <p className="text-sm text-on-surface-variant mt-1 tabular-nums">
              {favoriteSchools.length} {t.schoolsUnit}
            </p>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="px-3.5 py-2 bg-surface-container hover:bg-surface-container-high border border-white/10 text-on-surface rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {t.backToMap}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {favoriteSchools.map((school) => {
            const levelForBadge = getSchoolLevelByLanguage(school, 'en') || getSchoolLevelByLanguage(school, language);
            const levelBadge = getLevelBadgeColor(levelForBadge);
            const websiteHref = safeHref(school.Website);

            return (
              <article
                key={school['School No.']}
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
                          {getSchoolNameByLanguage(school, language)}
                        </h2>
                        <p className="text-xs text-on-surface-variant truncate mt-0.5">
                          {getSchoolSecondaryNameByLanguage(school, language)}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleFavorite(school['School No.'])}
                      className="p-1.5 rounded-lg text-primary hover:bg-primary/10 transition-colors cursor-pointer flex-shrink-0"
                      title={t.remove}
                      aria-label={t.remove}
                    >
                      <Star className="w-5 h-5 fill-current" />
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5 mb-3">
                    <span className="text-xs px-2.5 py-0.5 rounded-lg bg-surface-container-low border border-white/5 text-on-surface-variant">
                      {getLocalizedDistrictLabel(school, language) || '—'}
                    </span>
                    <span className="text-xs px-2.5 py-0.5 rounded-lg bg-surface-container-low border border-white/5 text-on-surface-variant">
                      {getLocalizedFinancingLabel(school, language)}
                    </span>
                  </div>

                  <div className="flex items-start gap-2 text-xs text-on-surface-variant">
                    <MapPin className="w-3.5 h-3.5 flex-shrink-0 mt-0.5 text-outline" />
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
                      className="flex-1 flex items-center justify-center gap-1.5 bg-primary text-on-primary py-2 rounded-xl font-semibold text-xs transition-all hover:brightness-110 active:scale-[0.98]"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      {t.directions}
                    </a>
                  )}
                  {websiteHref && (
                    <a
                      href={websiteHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 flex items-center justify-center gap-1.5 bg-surface-container-high hover:bg-surface-container-highest border border-white/5 text-on-surface py-2 rounded-xl font-medium text-xs transition-all active:scale-[0.98]"
                    >
                      <Globe className="w-3.5 h-3.5 text-on-surface-variant" />
                      {t.website}
                    </a>
                  )}
                  {school.Telephone && (
                    <a
                      href={`tel:${school.Telephone.replace(/[^+\d]/g, '')}`}
                      className="flex-1 flex items-center justify-center gap-1.5 bg-surface-container-high hover:bg-surface-container-highest border border-white/5 text-on-surface py-2 rounded-xl font-medium text-xs transition-all active:scale-[0.98]"
                    >
                      <Phone className="w-3.5 h-3.5 text-on-surface-variant" />
                      {t.call}
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default FavoritesView;
