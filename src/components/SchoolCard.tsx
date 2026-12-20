import React from 'react';
import { Star } from 'lucide-react';
import { useStore } from '../store';
import { School } from '../types';
import { getDistance } from '../services';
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
  const { language, favorites, toggleFavorite, homeAddress, setHoveredSchoolId } = useStore();

  const schoolId = school['School No.'] || '';
  const isFavorited = favorites.includes(schoolId);

  const levelForBadge = getSchoolLevelByLanguage(school, 'en') || getSchoolLevelByLanguage(school, language);
  const levelBadge = getLevelBadgeColor(levelForBadge);
  const districtLabel = getLocalizedDistrictLabel(school, language);

  const lat = parseFloat(school.Latitude || (school as any).latitude || '');
  const lng = parseFloat(school.Longitude || (school as any).longitude || '');

  let distanceText: string | null = null;
  if (homeAddress && !isNaN(lat) && !isNaN(lng)) {
    const dist = getDistance(homeAddress.lat, homeAddress.lng, lat, lng);
    distanceText = dist < 1 ? `${Math.round(dist * 1000)}m` : `${dist.toFixed(1)}km`;
  }

  return (
    <div
      style={style}
      onClick={onClick}
      onMouseEnter={() => schoolId && setHoveredSchoolId(schoolId)}
      onMouseLeave={() => setHoveredSchoolId(null)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      className={`p-3 rounded-xl border cursor-pointer transition-all active:scale-[0.99] ${
        isSelected
          ? 'border-primary/60 bg-primary/10'
          : 'border-white/6 bg-surface-container-low/80 hover:bg-surface-container-high hover:border-white/12'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-on-surface truncate leading-snug">
            {getSchoolNameByLanguage(school, language)}
          </p>
          <p className="text-xs text-on-surface-variant truncate mt-0.5">
            {getSchoolSecondaryNameByLanguage(school, language)}
          </p>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(schoolId);
          }}
          className="p-1.5 rounded-lg hover:bg-white/10 transition-colors flex-shrink-0 cursor-pointer"
          aria-label={isFavorited ? 'Remove from saved' : 'Save school'}
        >
          <Star className={`w-4 h-4 ${isFavorited ? 'text-primary fill-primary' : 'text-on-surface-variant'}`} />
        </button>
      </div>
      <div className="flex items-center gap-2 mt-2">
        <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${levelBadge.bg} ${levelBadge.text}`}>
          {levelBadge.label}
        </span>
        {districtLabel && (
          <span className="text-[11px] text-outline truncate">
            {districtLabel}
          </span>
        )}
        {distanceText && (
          <span className="text-[11px] text-primary font-mono tabular-nums ml-auto">
            {distanceText}
          </span>
        )}
      </div>
    </div>
  );
}
