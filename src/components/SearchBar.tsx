import React, { useState, useMemo } from 'react';
import { Search, X, SlidersHorizontal, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useShallow } from 'zustand/react/shallow';
import { useStore } from '../store';
import logo from '../assets/logo.svg';
import {
  cn,
  getLevelBadgeColor,
  getSchoolDistrictByLanguage,
  getSchoolFinancingByLanguage,
  getSchoolNameByLanguage,
  getSchoolSecondaryNameByLanguage,
  getSchoolLevelByLanguage,
  localizeDistrictValue,
  localizeFinancingValue,
} from '../utils';

const QUICK_LEVELS = [
  { key: 'KINDERGARTEN', en: 'Kindergarten', zh: '幼稚園', dot: '#f48fb1' },
  { key: 'PRIMARY', en: 'Primary', zh: '小學', dot: '#7dd3fc' },
  { key: 'SECONDARY', en: 'Secondary', zh: '中學', dot: '#4fd1c5' },
] as const;

const SearchBar: React.FC = () => {
  const {
    schools,
    searchQuery,
    setSearchQuery,
    setSelectedSchool,
    selectedSchoolId,
    language,
    filterBarOpen,
    setFilterBarOpen,
    levelFilter,
    setLevelFilter,
    genderFilter,
    financingTypeFilter,
    religionFilter,
    districtFilter,
    distanceFilter,
    activeSchoolNet,
  } = useStore(
    useShallow((s) => ({
      schools: s.schools,
      searchQuery: s.searchQuery,
      setSearchQuery: s.setSearchQuery,
      setSelectedSchool: s.setSelectedSchool,
      selectedSchoolId: s.selectedSchool?.['School No.'] ?? null,
      language: s.language,
      filterBarOpen: s.filterBarOpen,
      setFilterBarOpen: s.setFilterBarOpen,
      levelFilter: s.levelFilter,
      setLevelFilter: s.setLevelFilter,
      genderFilter: s.genderFilter,
      financingTypeFilter: s.financingTypeFilter,
      religionFilter: s.religionFilter,
      districtFilter: s.districtFilter,
      distanceFilter: s.distanceFilter,
      activeSchoolNet: s.activeSchoolNet,
    }))
  );

  const [localQuery, setLocalQuery] = useState(searchQuery);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (genderFilter.length > 0) count += genderFilter.length;
    if (financingTypeFilter.length > 0) count += financingTypeFilter.length;
    if (religionFilter.length > 0) count += religionFilter.length;
    if (districtFilter) count += 1;
    if (distanceFilter) count += 1;
    if (activeSchoolNet) count += 1;
    return count;
  }, [genderFilter, financingTypeFilter, religionFilter, districtFilter, distanceFilter, activeSchoolNet]);

  const toggleQuickLevel = (key: string) => {
    const isAllSelected = levelFilter.length === 3;
    if (isAllSelected) {
      setLevelFilter([key]);
      return;
    }
    if (levelFilter.includes(key)) {
      const next = levelFilter.filter((l) => l !== key);
      setLevelFilter(next.length > 0 ? next : ['KINDERGARTEN', 'PRIMARY', 'SECONDARY']);
    } else {
      setLevelFilter([...levelFilter, key]);
    }
  };

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(localQuery);
      setShowDropdown(localQuery.trim().length > 0);
    }, 160);
    return () => clearTimeout(timer);
  }, [localQuery, setSearchQuery]);

  const matchingSchools = useMemo(() => {
    if (!localQuery.trim()) return [];

    const query = localQuery.toLowerCase();
    const scored = schools
      .map((school) => {
        const name = `${school['School Name'] || ''} ${school['中文名稱'] || ''}`.toLowerCase();
        const englishName = `${school['English Name'] || ''} ${school['ENGLISH NAME'] || ''}`.toLowerCase();
        const score = scoreMatch(query, name, englishName);
        return { school, score };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score);

    return scored.slice(0, 8).map((item) => item.school);
  }, [localQuery, schools]);

  function scoreMatch(query: string, name: string, englishName: string): number {
    if (!query) return 0;
    if (name === query || englishName === query) return 100;
    if (name.startsWith(query) || englishName.startsWith(query)) return 80;
    if (name.includes(query) || englishName.includes(query)) return 50;
    return 0;
  }

  const handleSelectSchool = (school: (typeof schools)[0]) => {
    setSelectedSchool(school);
    setLocalQuery('');
    setShowDropdown(false);
    setSelectedIndex(-1);
  };

  const handleClearSearch = () => {
    setLocalQuery('');
    setShowDropdown(false);
    setSelectedIndex(-1);
    inputRef.current?.focus();
  };

  React.useEffect(() => {
    if (!showDropdown) {
      setSelectedIndex(-1);
    }
  }, [showDropdown]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showDropdown || matchingSchools.length === 0) {
      if (e.key === 'Escape') {
        setShowDropdown(false);
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % matchingSchools.length);
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + matchingSchools.length) % matchingSchools.length);
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && matchingSchools[selectedIndex]) {
          handleSelectSchool(matchingSchools[selectedIndex]);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setShowDropdown(false);
        setSelectedIndex(-1);
        break;
      default:
        break;
    }
  };

  const isAllLevels = levelFilter.length === 3;

  return (
    <div className="absolute top-[58px] md:top-3 left-2.5 md:left-3 right-2.5 md:right-auto md:w-[372px] z-40 flex flex-col gap-2">
      {/* Main Search + Filter Pill */}
      <div className="glass-panel rounded-2xl h-11 sm:h-12 flex items-center px-2.5 sm:px-3 transition-colors focus-within:border-primary/45">
        <img
          src={logo}
          alt={language === 'zh' ? '香港學校地圖' : 'HK School Finder'}
          className="hidden md:block w-7 h-7 rounded-lg mr-2.5 flex-shrink-0"
        />
        <Search className="text-on-surface-variant w-4 h-4 mr-2 flex-shrink-0" aria-hidden="true" />
        <input
          ref={inputRef}
          type="text"
          placeholder={language === 'zh' ? '搜尋香港學校...' : 'Search HK schools...'}
          className="bg-transparent border-none outline-none focus-visible:outline-none flex-1 text-on-surface placeholder:text-outline font-medium py-1 text-sm min-w-0"
          value={localQuery}
          onChange={(e) => setLocalQuery(e.target.value)}
          onFocus={() => localQuery.trim().length > 0 && setShowDropdown(true)}
          onKeyDown={handleKeyDown}
          role="combobox"
          aria-label={language === 'zh' ? '學校搜尋' : 'School search'}
          aria-autocomplete="list"
          aria-expanded={showDropdown}
          aria-controls={showDropdown ? 'school-listbox' : undefined}
          aria-activedescendant={selectedIndex >= 0 ? `school-option-${selectedIndex}` : undefined}
        />
        {localQuery && (
          <button
            type="button"
            onClick={handleClearSearch}
            className="min-h-8 min-w-8 flex items-center justify-center hover:bg-white/10 rounded-lg transition-colors text-on-surface-variant hover:text-on-surface flex-shrink-0 cursor-pointer"
            title={language === 'zh' ? '清除' : 'Clear'}
            aria-label={language === 'zh' ? '清除搜尋' : 'Clear search'}
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
        <div className="w-px h-5 bg-white/10 mx-1.5 flex-shrink-0" />
        <button
          type="button"
          onClick={() => {
            setShowDropdown(false);
            setFilterBarOpen(!filterBarOpen);
          }}
          className={cn(
            'relative min-h-8 px-2 py-1.5 rounded-xl transition-all flex items-center gap-1.5 flex-shrink-0 cursor-pointer active:scale-[0.97]',
            filterBarOpen
              ? 'bg-primary text-on-primary font-semibold'
              : 'hover:bg-white/10 text-on-surface-variant hover:text-on-surface'
          )}
          title={language === 'zh' ? '進階篩選' : 'Filters'}
          aria-label={language === 'zh' ? '篩選學校' : 'Filter schools'}
          aria-expanded={filterBarOpen}
        >
          <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
          {activeFilterCount > 0 && (
            <span
              className={cn(
                'tabular-nums text-[10px] font-semibold px-1.5 rounded-full leading-4',
                filterBarOpen
                  ? 'bg-on-primary/15 text-on-primary'
                  : 'bg-primary text-on-primary'
              )}
            >
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      {/* One-Tap Interactive Level Pills (doubles as live map marker legend) */}
      {!showDropdown && (
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          {QUICK_LEVELS.map((item) => {
            const isSelected = !isAllLevels && levelFilter.includes(item.key);
            const isMuted = !isAllLevels && !levelFilter.includes(item.key);
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => toggleQuickLevel(item.key)}
                aria-pressed={isSelected}
                className={cn(
                  'h-9 sm:h-8 px-3 sm:px-2.5 rounded-full text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer active:scale-[0.97] whitespace-nowrap flex-shrink-0 backdrop-blur-md border',
                  isSelected
                    ? 'bg-surface-container/95 border-primary/65 text-on-surface'
                    : isMuted
                    ? 'bg-surface-container/70 border-white/8 text-outline hover:text-on-surface-variant hover:bg-surface-container/90'
                    : 'bg-surface-container/88 border-white/12 text-on-surface-variant hover:text-on-surface hover:border-white/25'
                )}
              >
                <span
                  className={cn('w-2 h-2 rounded-full transition-opacity', isMuted && 'opacity-35')}
                  style={{ backgroundColor: item.dot }}
                  aria-hidden="true"
                />
                <span>{language === 'zh' ? item.zh : item.en}</span>
              </button>
            );
          })}
          {!isAllLevels && (
            <button
              type="button"
              onClick={() => setLevelFilter(['KINDERGARTEN', 'PRIMARY', 'SECONDARY'])}
              className="h-9 sm:h-8 px-2.5 rounded-full text-xs font-medium text-on-surface-variant hover:text-on-surface bg-surface-container/80 border border-white/10 backdrop-blur-md transition-colors cursor-pointer whitespace-nowrap flex-shrink-0"
            >
              {language === 'zh' ? '全部' : 'All'}
            </button>
          )}
        </div>
      )}

      {/* Autocomplete Dropdown */}
      <AnimatePresence>
        {showDropdown && !filterBarOpen && (
          <motion.div
            ref={dropdownRef}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15, ease: [0.2, 0.8, 0.2, 1] }}
            className="glass-panel rounded-2xl overflow-hidden max-h-64 sm:max-h-80 overflow-y-auto panel-scroll"
            id="school-listbox"
            role="listbox"
            aria-label={language === 'zh' ? '學校列表' : 'Schools list'}
          >
            {matchingSchools.length === 0 ? (
              <div className="px-4 py-5 text-center text-xs text-on-surface-variant">
                {language === 'zh'
                  ? `找不到與「${localQuery.trim()}」相符的學校`
                  : `No schools matching "${localQuery.trim()}"`}
              </div>
            ) : (
              <>
                {matchingSchools.map((school, index) => {
                  const levelForBadge = getSchoolLevelByLanguage(school, 'en') || getSchoolLevelByLanguage(school, language);
                  const levelBadge = getLevelBadgeColor(levelForBadge);
                  const isSelected = selectedSchoolId === school['School No.'];
                  const isHighlighted = index === selectedIndex;

                  return (
                    <button
                      type="button"
                      key={school['School No.'] || index}
                      id={`school-option-${index}`}
                      role="option"
                      aria-selected={isHighlighted || isSelected}
                      onClick={() => handleSelectSchool(school)}
                      onMouseEnter={() => setSelectedIndex(index)}
                      className={cn(
                        'w-full px-3.5 py-2.5 border-b border-white/5 last:border-b-0 text-left transition-colors flex items-start gap-3 cursor-pointer group',
                        isHighlighted && 'bg-white/6',
                        isSelected && 'bg-primary/10'
                      )}
                    >
                      <div
                        className={cn(
                          'w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 font-semibold text-xs mt-0.5',
                          levelBadge.bg,
                          levelBadge.text
                        )}
                      >
                        {levelBadge.label}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-on-surface text-sm line-clamp-2 leading-snug group-hover:text-primary transition-colors">
                          {getSchoolNameByLanguage(school, language)}
                        </p>
                        <p className="text-xs text-on-surface-variant truncate mt-0.5">
                          {getSchoolSecondaryNameByLanguage(school, language)}
                        </p>
                        <p className="text-[11px] text-outline mt-1">
                          {localizeDistrictValue(getSchoolDistrictByLanguage(school, 'en'), language)} ·{' '}
                          {localizeFinancingValue(getSchoolFinancingByLanguage(school, 'en'), language)}
                        </p>
                      </div>

                      {isSelected && (
                        <Check className="w-4 h-4 text-primary flex-shrink-0 mt-1" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}

                <div className="px-3.5 py-2 bg-surface-container-low/90 text-[11px] text-on-surface-variant text-center border-t border-white/5 tabular-nums">
                  {language === 'zh'
                    ? `顯示 ${matchingSchools.length} 個最相關結果`
                    : `Showing top ${matchingSchools.length} match${matchingSchools.length !== 1 ? 'es' : ''}`}
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default SearchBar;
