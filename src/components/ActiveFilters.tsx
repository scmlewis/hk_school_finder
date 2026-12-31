import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useShallow } from 'zustand/react/shallow';
import { X } from 'lucide-react';
import { useStore } from '../store';
import { localizeDistrictValue } from '../utils';

interface FilterChip {
  id: string;
  label: string;
  removeLabel: string;
  onRemove: () => void;
}

export default function ActiveFilters() {
  const {
    language,
    genderFilter,
    financingTypeFilter,
    religionFilter,
    districtFilter,
    distanceFilter,
    activeSchoolNet,
    searchQuery,
    clearFilters,
    setGenderFilter,
    setFinancingTypeFilter,
    setReligionFilter,
    setDistrictFilter,
    setDistanceFilter,
    setActiveSchoolNet,
    setSearchQuery,
  } = useStore(
    useShallow((s) => ({
      language: s.language,
      genderFilter: s.genderFilter,
      financingTypeFilter: s.financingTypeFilter,
      religionFilter: s.religionFilter,
      districtFilter: s.districtFilter,
      distanceFilter: s.distanceFilter,
      activeSchoolNet: s.activeSchoolNet,
      searchQuery: s.searchQuery,
      clearFilters: s.clearFilters,
      setGenderFilter: s.setGenderFilter,
      setFinancingTypeFilter: s.setFinancingTypeFilter,
      setReligionFilter: s.setReligionFilter,
      setDistrictFilter: s.setDistrictFilter,
      setDistanceFilter: s.setDistanceFilter,
      setActiveSchoolNet: s.setActiveSchoolNet,
      setSearchQuery: s.setSearchQuery,
    }))
  );

  const chips = useMemo<FilterChip[]>(() => {
    const result: FilterChip[] = [];
    const t = language === 'zh'
      ? {
          gender: '性別',
          financing: '資助',
          religion: '宗教',
          district: '地區',
          distance: '距離',
          net: '校網',
          search: '搜尋',
          remove: '移除篩選',
        }
      : {
          gender: 'Gender',
          financing: 'Financing',
          religion: 'Religion',
          district: 'District',
          distance: 'Distance',
          net: 'POA Net',
          search: 'Search',
          remove: 'Remove filter',
        };

    if (searchQuery) {
      result.push({
        id: 'search',
        label: `${t.search}: "${searchQuery}"`,
        removeLabel: `${t.remove}: ${t.search}`,
        onRemove: () => setSearchQuery(''),
      });
    }

    if (activeSchoolNet) {
      result.push({
        id: 'net',
        label: `${t.net} ${activeSchoolNet}`,
        removeLabel: `${t.remove}: ${t.net} ${activeSchoolNet}`,
        onRemove: () => setActiveSchoolNet(null),
      });
    }

    if (districtFilter) {
      const localized = localizeDistrictValue(districtFilter, language);
      result.push({
        id: 'district',
        label: `${t.district}: ${localized}`,
        removeLabel: `${t.remove}: ${localized}`,
        onRemove: () => setDistrictFilter(null),
      });
    }

    if (distanceFilter) {
      result.push({
        id: 'distance',
        label: `${t.distance}: ≤${distanceFilter}km`,
        removeLabel: `${t.remove}: ${t.distance}`,
        onRemove: () => setDistanceFilter(null),
      });
    }

    if (genderFilter.length > 0) {
      result.push({
        id: 'gender',
        label: `${t.gender} (${genderFilter.length})`,
        removeLabel: `${t.remove}: ${t.gender}`,
        onRemove: () => setGenderFilter([]),
      });
    }

    if (financingTypeFilter.length > 0) {
      result.push({
        id: 'financing',
        label: `${t.financing} (${financingTypeFilter.length})`,
        removeLabel: `${t.remove}: ${t.financing}`,
        onRemove: () => setFinancingTypeFilter([]),
      });
    }

    if (religionFilter.length > 0) {
      result.push({
        id: 'religion',
        label: `${t.religion} (${religionFilter.length})`,
        removeLabel: `${t.remove}: ${t.religion}`,
        onRemove: () => setReligionFilter([]),
      });
    }

    return result;
  }, [
    language,
    genderFilter,
    financingTypeFilter,
    religionFilter,
    districtFilter,
    distanceFilter,
    activeSchoolNet,
    searchQuery,
    setGenderFilter,
    setFinancingTypeFilter,
    setReligionFilter,
    setDistrictFilter,
    setDistanceFilter,
    setActiveSchoolNet,
    setSearchQuery,
  ]);

  if (chips.length === 0) return null;

  const clearAllLabel = language === 'zh' ? '全部清除' : 'Clear all';

  return (
    <div className="flex items-center gap-1.5 py-1 overflow-x-auto scrollbar-none">
      <AnimatePresence mode="popLayout">
        {chips.map((chip) => (
          <motion.button
            type="button"
            key={chip.id}
            layout
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ duration: 0.16 }}
            onClick={chip.onRemove}
            aria-label={chip.removeLabel}
            className="min-h-8 flex items-center gap-1.5 px-2.5 py-1 bg-surface-container/92 backdrop-blur-md border border-primary/40 text-primary text-xs font-medium rounded-full whitespace-nowrap flex-shrink-0 cursor-pointer hover:bg-primary/15 active:scale-[0.97] transition-all"
          >
            <span>{chip.label}</span>
            <X className="w-3 h-3 opacity-80" aria-hidden="true" />
          </motion.button>
        ))}
      </AnimatePresence>
      {chips.length > 1 && (
        <motion.button
          type="button"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          onClick={clearFilters}
          className="min-h-8 px-2.5 py-1 rounded-full bg-surface-container/90 backdrop-blur-md border border-white/10 text-xs text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors whitespace-nowrap flex-shrink-0 cursor-pointer"
        >
          {clearAllLabel}
        </motion.button>
      )}
    </div>
  );
}
