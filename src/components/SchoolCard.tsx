import React from 'react';
import { Star } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { useStore } from '../store';
import { School } from '../types';
import { getDistance } from '../services';
import { extractSchoolNetId } from './filterOptions';
import {
  getSchoolNameByLanguage,
  getSchoolSecondaryNameByLanguage,
  getLevelBadgeColor,
  getSchoolLevelByLanguage,
  getLocalizedDistrictLabel,
} from '../utils';

interface SchoolCardProps {
  school: School;
  isSelected: boolean;
  onClick: () => void;
  style?: React.CSSProperties;
}

export default function SchoolCard({ school, isSelected, onClick, style }: SchoolCardProps) {
  const { language, favorites, toggleFavorite, homeAddress, setHoveredSchoolId } = useStore(
    useShallow((s) => ({
      language: s.language,
      favorites: s.favorites,
      toggleFavorite: s.toggleFavorite,
      homeAddress: s.homeAddress,
      setHoveredSchoolId: s.setHoveredSchoolId,
    }))
  );

  const schoolId = school['School No.'] || '';
  const isFavorited = favorites.includes(schoolId);

  const levelForBadge = getSchoolLevelByLanguage(school, 'en') || getSchoolLevelByLanguage(school, language);
  const levelBadge = getLevelBadgeColor(levelForBadge);
  const districtLabel = getLocalizedDistrictLabel(school, language);
  const netId = extractSchoolNetId(school);

  const lat = parseFloat(school.Latitude || (school as any).latitude || '');
  const lng = parseFloat(school.Longitude || (school as any).longitude || '');

  let distanceText: string | null = null;
  if (homeAddress && !isNaN(lat) && !isNaN(lng)) {
    const dist = getDistance(homeAddress.lat, homeAddress.lng, lat, lng);
    distanceText =
      dist < 1
        ? `${Math.round(dist * 1000)}${language === 'zh' ? '米' : 'm'}`
        : `${dist.toFixed(1)}${language === 'zh' ? '公里' : 'km'}`;
  }

  const favLabel = isFavorited
    ? language === 'zh'
      ? '取消收藏'
      : 'Remove from saved'
    : language === 'zh'
    ? '收藏學校'
    : 'Save school';

  return (
    <article
      style={style}
      onMouseEnter={() => schoolId && setHoveredSchoolId(schoolId)}
      onMouseLeave={() => setHoveredSchoolId(null)}
      className={`p-3 rounded-xl border transition-all ${
        isSelected
          ? 'border-primary/60 bg-primary/10'
          : 'border-white/8 bg-surface-container-low/80 hover:bg-surface-container-high hover:border-white/14'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={onClick}
          className="flex-1 min-w-0 text-left cursor-pointer group"
        >
          <p className="text-sm font-medium text-on-surface line-clamp-2 leading-snug group-hover:text-primary transition-colors">
            {getSchoolNameByLanguage(school, language)}
          </p>
          <p className="text-xs text-on-surface-variant truncate mt-0.5">
            {getSchoolSecondaryNameByLanguage(school, language)}
          </p>
        </button>
        <button
          type="button"
          onClick={() => toggleFavorite(schoolId)}
          aria-pressed={isFavorited}
          aria-label={favLabel}
          className="w-8 h-8 rounded-lg hover:bg-white/10 transition-colors flex items-center justify-center flex-shrink-0 cursor-pointer"
        >
          <Star
            className={`w-4 h-4 ${isFavorited ? 'text-primary fill-primary' : 'text-on-surface-variant'}`}
            aria-hidden="true"
          />
        </button>
      </div>
      <div className="flex items-center gap-1.5 mt-2">
        <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${levelBadge.bg} ${levelBadge.text}`}>
          {levelBadge.label}
        </span>
        {netId && (
          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-primary/12 text-primary">
            {language === 'zh' ? `校網 ${netId}` : `Net ${netId}`}
          </span>
        )}
        {districtLabel && (
          <span className="text-[11px] text-outline truncate">
            {districtLabel}
          </span>
        )}
        {distanceText && (
          <span className="text-[11px] text-primary font-mono tabular-nums ml-auto flex-shrink-0">
            {distanceText}
          </span>
        )}
      </div>
    </article>
  );
}
