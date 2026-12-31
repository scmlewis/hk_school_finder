import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  MapPin,
  Locate,
  X,
  BookmarkPlus,
  Check,
  Home,
  ChevronDown,
  Map as MapIcon,
  Users,
  Building2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useShallow } from 'zustand/react/shallow';
import { useStore } from '../store';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { cn } from '../utils';
import { extractFilterOptions, ZH_TO_EN_ADDRESS } from './filterOptions';

interface AccordionSectionProps {
  title: string;
  icon: React.ReactNode;
  isOpen: boolean;
  onToggle: () => void;
  count?: number;
  children: React.ReactNode;
}

function AccordionSection({ title, icon, isOpen, onToggle, count = 0, children }: AccordionSectionProps) {
  return (
    <div className="border-b border-white/8 last:border-b-0">
      <button
        type="button"
        onClick={onToggle}
        className="w-full px-1 py-2.5 flex items-center justify-between hover:bg-white/4 rounded-lg transition-colors cursor-pointer"
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-2">
          <span className="text-on-surface-variant" aria-hidden="true">{icon}</span>
          <span className="text-xs sm:text-sm font-medium text-on-surface">{title}</span>
          {count > 0 && (
            <span className="tabular-nums text-[10px] font-semibold bg-primary/20 text-primary rounded-full px-1.5 min-w-4 h-4 flex items-center justify-center">
              {count}
            </span>
          )}
        </div>
        <ChevronDown
          aria-hidden="true"
          className={`w-4 h-4 text-on-surface-variant transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="pt-1 pb-3.5 px-1">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const DISTANCE_OPTIONS = [
  { label: '1 km', value: 1 },
  { label: '3 km', value: 3 },
  { label: '5 km', value: 5 },
];

const FilterBar: React.FC = () => {
  const {
    schools,
    userLocation,
    setUserLocation,
    distanceFilter,
    setDistanceFilter,
    genderFilter,
    setGenderFilter,
    financingTypeFilter,
    setFinancingTypeFilter,
    religionFilter,
    setReligionFilter,
    districtFilter,
    setDistrictFilter,
    activeSchoolNet,
    setActiveSchoolNet,
    clearFilters,
    language,
    filterPresets,
    saveFilterPreset,
    loadFilterPreset,
    deleteFilterPreset,
    homeAddress,
    setHomeAddress,
    filterBarOpen,
    setFilterBarOpen,
  } = useStore(
    useShallow((s) => ({
      schools: s.schools,
      userLocation: s.userLocation,
      setUserLocation: s.setUserLocation,
      distanceFilter: s.distanceFilter,
      setDistanceFilter: s.setDistanceFilter,
      genderFilter: s.genderFilter,
      setGenderFilter: s.setGenderFilter,
      financingTypeFilter: s.financingTypeFilter,
      setFinancingTypeFilter: s.setFinancingTypeFilter,
      religionFilter: s.religionFilter,
      setReligionFilter: s.setReligionFilter,
      districtFilter: s.districtFilter,
      setDistrictFilter: s.setDistrictFilter,
      activeSchoolNet: s.activeSchoolNet,
      setActiveSchoolNet: s.setActiveSchoolNet,
      clearFilters: s.clearFilters,
      language: s.language,
      filterPresets: s.filterPresets,
      saveFilterPreset: s.saveFilterPreset,
      loadFilterPreset: s.loadFilterPreset,
      deleteFilterPreset: s.deleteFilterPreset,
      homeAddress: s.homeAddress,
      setHomeAddress: s.setHomeAddress,
      filterBarOpen: s.filterBarOpen,
      setFilterBarOpen: s.setFilterBarOpen,
    }))
  );

  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [isPresetInputOpen, setIsPresetInputOpen] = useState(false);
  const [presetName, setPresetName] = useState('');
  const [isHomeInputOpen, setIsHomeInputOpen] = useState(false);
  const [homeInput, setHomeInput] = useState('');
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [geocodingError, setGeocodingError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<Array<{ display_name: string; lat: string; lon: string }>>([]);
  const [openAccordions, setOpenAccordions] = useState<Record<string, boolean>>({
    location: true,
    type: false,
    student: false,
    home: false,
  });

  const mobileDialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(mobileDialogRef, filterBarOpen && typeof window !== 'undefined' && window.innerWidth < 768);

  const toggleAccordion = (key: string) => {
    setOpenAccordions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Debounced HK-scoped Nominatim autocomplete with AbortController + res.ok check
  useEffect(() => {
    const trimmed = homeInput.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setIsGeocoding(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsGeocoding(true);
      setGeocodingError(null);
      try {
        const enQuery = ZH_TO_EN_ADDRESS[trimmed] || trimmed;
        const query = encodeURIComponent(enQuery);
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${query}&countrycodes=hk&format=json&limit=5`,
          { signal: controller.signal }
        );
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const results = await res.json();
        setSuggestions(Array.isArray(results) ? results : []);
        if (Array.isArray(results) && results.length === 0) {
          setGeocodingError(language === 'zh' ? '找不到符合的香港地址' : 'No matching Hong Kong address found');
        }
      } catch (err: any) {
        if (err?.name !== 'AbortError') {
          setSuggestions([]);
          setGeocodingError(language === 'zh' ? '地址搜尋服務暫時無法連線' : 'Address lookup unavailable. Try again.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsGeocoding(false);
        }
      }
    }, 380);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [homeInput, language]);

  const { genders, financingTypes, religions, districtGroups, schoolNets } = useMemo(
    () => extractFilterOptions(schools, language),
    [schools, language]
  );

  const t = language === 'zh'
    ? {
        title: '進階篩選',
        locationSection: '地區、校網與距離',
        typeSection: '資助種類與宗教',
        genderSection: '學生性別',
        homeSection: '住家與定位',
        district: '分區',
        allDistricts: '全香港（所有地區）',
        schoolNet: '小一校網 (POA Net)',
        allNets: '所有校網',
        netPrefix: '校網',
        distance: '距離範圍',
        noLimit: '不限',
        financing: '資助種類',
        religion: '宗教',
        clearFilters: '重設篩選',
        savePreset: '儲存篩選',
        confirmSave: '儲存',
        cancel: '取消',
        deletePreset: '刪除預設',
        presetName: '輸入篩選組合名稱',
        locate: '使用目前位置',
        updateLocation: '更新目前位置',
        locating: '定位中...',
        locationDetected: '已偵測目前位置',
        geoUnsupported: '此瀏覽器不支援定位功能',
        geoFailed: '無法取得位置，請檢查瀏覽器權限',
        setHome: '設定住家地址',
        useCurrentLocation: '以目前位置作為住家',
        searchHome: '輸入香港地區或屋苑（如：九龍塘）',
        homeSet: '住家位置已設定',
        clearHome: '清除',
        searching: '搜尋中...',
        close: '關閉篩選',
      }
    : {
        title: 'Filters',
        locationSection: 'District, School Net & Distance',
        typeSection: 'Financing & Religion',
        genderSection: 'Student Gender',
        homeSection: 'Home & Location',
        district: 'District',
        allDistricts: 'All Hong Kong districts',
        schoolNet: 'Primary One School Net',
        allNets: 'All school nets',
        netPrefix: 'Net',
        distance: 'Distance Radius',
        noLimit: 'No limit',
        financing: 'Financing Type',
        religion: 'Religion',
        clearFilters: 'Reset filters',
        savePreset: 'Save preset',
        confirmSave: 'Save',
        cancel: 'Cancel',
        deletePreset: 'Delete preset',
        presetName: 'Preset name',
        locate: 'Use current location',
        updateLocation: 'Update current location',
        locating: 'Locating...',
        locationDetected: 'Current location active',
        geoUnsupported: 'Geolocation is not supported by this browser.',
        geoFailed: 'Unable to determine your location. Check browser permissions.',
        setHome: 'Set home address',
        useCurrentLocation: 'Use current location as home',
        searchHome: 'Search HK area or estate (e.g. Kowloon Tong)',
        homeSet: 'Home address set',
        clearHome: 'Clear',
        searching: 'Searching...',
        close: 'Close filters',
      };

  const toggleMultiFilter = (value: string, current: string[], setter: (values: string[]) => void) => {
    if (current.includes(value)) {
      setter(current.filter((v) => v !== value));
    } else {
      setter([...current, value]);
    }
  };

  const handleLocateMe = () => {
    setIsLocating(true);
    setLocationError(null);
    if (!navigator.geolocation) {
      setLocationError(t.geoUnsupported);
      setIsLocating(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({ lat: position.coords.latitude, lng: position.coords.longitude });
        setDistanceFilter(3);
        setIsLocating(false);
      },
      () => {
        setLocationError(t.geoFailed);
        setIsLocating(false);
      },
      { timeout: 10000, enableHighAccuracy: false }
    );
  };

  const handleSetHomeFromLocation = () => {
    if (!navigator.geolocation) {
      setGeocodingError(t.geoUnsupported);
      return;
    }
    setIsGeocoding(true);
    setGeocodingError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setHomeAddress({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          label: language === 'zh' ? '目前位置' : 'Current location',
        });
        setIsGeocoding(false);
        setIsHomeInputOpen(false);
      },
      () => {
        setGeocodingError(t.geoFailed);
        setIsGeocoding(false);
      },
      { timeout: 10000, enableHighAccuracy: false }
    );
  };

  const selectSuggestion = (s: { display_name: string; lat: string; lon: string }) => {
    const shortLabel = s.display_name.split(',').slice(0, 2).join(', ');
    setHomeAddress({ lat: parseFloat(s.lat), lng: parseFloat(s.lon), label: shortLabel });
    setIsHomeInputOpen(false);
    setHomeInput('');
    setSuggestions([]);
  };

  useEffect(() => {
    if (!filterBarOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFilterBarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [filterBarOpen, setFilterBarOpen]);

  const hasActiveFilters =
    Boolean(districtFilter) ||
    Boolean(activeSchoolNet) ||
    Boolean(distanceFilter) ||
    genderFilter.length > 0 ||
    financingTypeFilter.length > 0 ||
    religionFilter.length > 0;

  const locationCount = (districtFilter ? 1 : 0) + (activeSchoolNet ? 1 : 0) + (distanceFilter ? 1 : 0);
  const typeCount = financingTypeFilter.length + religionFilter.length;
  const homeCount = (userLocation ? 1 : 0) + (homeAddress ? 1 : 0);

  const pillClass = (active: boolean) =>
    cn(
      'min-h-8 px-2.5 py-1 rounded-xl text-xs font-medium border transition-all cursor-pointer active:scale-[0.97]',
      active
        ? 'bg-primary text-on-primary border-primary font-semibold'
        : 'bg-surface-container-low/80 border-white/8 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
    );

  const panelContent = (
    <div className="p-3.5 space-y-3">
      {/* Presets & Reset Bar */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setIsPresetInputOpen((v) => !v)}
          className="flex-1 min-h-9 px-3 rounded-xl bg-surface-container-low/80 hover:bg-surface-container-high border border-white/8 text-xs font-medium text-on-surface-variant hover:text-on-surface flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t.savePreset}</span>
        </button>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="min-h-9 px-3 rounded-xl bg-error-container/60 hover:bg-error-container border border-error/25 text-xs font-medium text-error transition-colors cursor-pointer"
          >
            {t.clearFilters}
          </button>
        )}
      </div>

      {isPresetInputOpen && (
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder={t.presetName}
            aria-label={t.presetName}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && presetName.trim()) {
                saveFilterPreset(presetName.trim());
                setPresetName('');
                setIsPresetInputOpen(false);
              }
            }}
            className="flex-1 min-h-9 bg-surface-container-low border border-white/12 rounded-xl px-3 text-xs text-on-surface placeholder:text-outline"
          />
          <button
            type="button"
            aria-label={t.confirmSave}
            onClick={() => {
              if (presetName.trim()) {
                saveFilterPreset(presetName.trim());
                setPresetName('');
                setIsPresetInputOpen(false);
              }
            }}
            className="min-h-9 min-w-9 rounded-xl bg-primary text-on-primary flex items-center justify-center cursor-pointer"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={t.cancel}
            onClick={() => {
              setIsPresetInputOpen(false);
              setPresetName('');
            }}
            className="min-h-9 min-w-9 rounded-xl bg-surface-container-high text-on-surface-variant hover:text-on-surface flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {filterPresets.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {filterPresets.map((preset) => (
            <div
              key={preset.id}
              className="inline-flex items-center rounded-xl bg-surface-container-low border border-white/8 overflow-hidden"
            >
              <button
                type="button"
                onClick={() => loadFilterPreset(preset.id)}
                className="min-h-8 pl-2.5 pr-1.5 text-xs font-medium text-on-surface hover:text-primary transition-colors cursor-pointer"
              >
                {preset.name}
              </button>
              <button
                type="button"
                onClick={() => deleteFilterPreset(preset.id)}
                aria-label={`${t.deletePreset}: ${preset.name}`}
                className="w-7 h-8 flex items-center justify-center text-on-surface-variant hover:text-error hover:bg-white/5 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Accordions */}
      <div>
        {/* District, School Net & Distance */}
        <AccordionSection
          title={t.locationSection}
          icon={<MapIcon className="w-4 h-4" />}
          isOpen={openAccordions.location}
          onToggle={() => toggleAccordion('location')}
          count={locationCount}
        >
          <div className="space-y-3">
            {/* POA School Net */}
            <div>
              <label htmlFor="filter-school-net" className="block text-[11px] font-medium text-on-surface-variant mb-1.5">
                {t.schoolNet}
              </label>
              <select
                id="filter-school-net"
                value={activeSchoolNet || ''}
                onChange={(e) => setActiveSchoolNet(e.target.value || null)}
                className="w-full min-h-9 bg-surface-container-low border border-white/12 rounded-xl px-3 text-xs text-on-surface cursor-pointer"
              >
                <option value="">{t.allNets}</option>
                {schoolNets.map((net) => (
                  <option key={net} value={net}>
                    {t.netPrefix} {net}
                  </option>
                ))}
              </select>
            </div>

            {/* District */}
            <div>
              <label htmlFor="filter-district" className="block text-[11px] font-medium text-on-surface-variant mb-1.5">
                {t.district}
              </label>
              <select
                id="filter-district"
                value={districtFilter || ''}
                onChange={(e) => setDistrictFilter(e.target.value || null)}
                className="w-full min-h-9 bg-surface-container-low border border-white/12 rounded-xl px-3 text-xs text-on-surface cursor-pointer"
              >
                <option value="">{t.allDistricts}</option>
                {districtGroups.map((group) => (
                  <optgroup key={group.label} label={group.label}>
                    {group.options.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            {/* Distance Radius (only active when userLocation is available) */}
            {userLocation && (
              <div>
                <p className="text-[11px] font-medium text-on-surface-variant mb-1.5">{t.distance}</p>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    aria-pressed={distanceFilter === null}
                    onClick={() => setDistanceFilter(null)}
                    className={pillClass(distanceFilter === null)}
                  >
                    {t.noLimit}
                  </button>
                  {DISTANCE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={distanceFilter === opt.value}
                      onClick={() => setDistanceFilter(opt.value)}
                      className={pillClass(distanceFilter === opt.value)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </AccordionSection>

        {/* Financing & Religion */}
        <AccordionSection
          title={t.typeSection}
          icon={<Building2 className="w-4 h-4" />}
          isOpen={openAccordions.type}
          onToggle={() => toggleAccordion('type')}
          count={typeCount}
        >
          <div className="space-y-3">
            <div>
              <p className="text-[11px] font-medium text-on-surface-variant mb-1.5">{t.financing}</p>
              <div className="flex flex-wrap gap-1.5">
                {financingTypes.map((item) => {
                  const active = financingTypeFilter.includes(item.value);
                  return (
                    <button
                      key={item.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleMultiFilter(item.value, financingTypeFilter, setFinancingTypeFilter)}
                      className={pillClass(active)}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <p className="text-[11px] font-medium text-on-surface-variant mb-1.5">{t.religion}</p>
              <div className="flex flex-wrap gap-1.5">
                {religions.map((item) => {
                  const active = religionFilter.includes(item.value);
                  return (
                    <button
                      key={item.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleMultiFilter(item.value, religionFilter, setReligionFilter)}
                      className={pillClass(active)}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </AccordionSection>

        {/* Student Gender */}
        <AccordionSection
          title={t.genderSection}
          icon={<Users className="w-4 h-4" />}
          isOpen={openAccordions.student}
          onToggle={() => toggleAccordion('student')}
          count={genderFilter.length}
        >
          <div className="flex flex-wrap gap-1.5">
            {genders.map((item) => {
              const active = genderFilter.includes(item.value);
              return (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleMultiFilter(item.value, genderFilter, setGenderFilter)}
                  className={pillClass(active)}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </AccordionSection>

        {/* Home & Location */}
        <AccordionSection
          title={t.homeSection}
          icon={<Home className="w-4 h-4" />}
          isOpen={openAccordions.home}
          onToggle={() => toggleAccordion('home')}
          count={homeCount}
        >
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleLocateMe}
              disabled={isLocating}
              className={cn(
                'w-full min-h-9 px-3 rounded-xl font-semibold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98]',
                isLocating
                  ? 'bg-surface-container-high text-on-surface-variant cursor-not-allowed'
                  : userLocation
                  ? 'bg-secondary-container text-on-secondary-container border border-primary/25'
                  : 'bg-primary text-on-primary'
              )}
            >
              <Locate className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isLocating ? t.locating : userLocation ? t.updateLocation : t.locate}</span>
            </button>

            {userLocation && (
              <div className="bg-secondary-container/60 border border-primary/25 rounded-xl px-3 py-2 flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-on-secondary-container flex-shrink-0" aria-hidden="true" />
                <p className="text-xs text-on-secondary-container font-medium">{t.locationDetected}</p>
              </div>
            )}

            {locationError && (
              <div role="alert" className="bg-error-container/60 border border-error/30 rounded-xl px-3 py-2">
                <p className="text-xs text-error font-medium">{locationError}</p>
              </div>
            )}

            {!homeAddress ? (
              <>
                <button
                  type="button"
                  onClick={() => setIsHomeInputOpen((v) => !v)}
                  className="w-full min-h-9 px-3 rounded-xl font-medium text-xs bg-surface-container-low/80 hover:bg-surface-container-high border border-white/10 text-on-surface flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Home className="w-3.5 h-3.5 text-on-surface-variant" aria-hidden="true" />
                  <span>{t.setHome}</span>
                </button>

                {isHomeInputOpen && (
                  <div className="space-y-2 pt-1">
                    <button
                      type="button"
                      onClick={handleSetHomeFromLocation}
                      disabled={isGeocoding}
                      className="w-full min-h-9 rounded-xl font-semibold text-xs bg-primary text-on-primary cursor-pointer disabled:opacity-50"
                    >
                      {isGeocoding ? t.searching : t.useCurrentLocation}
                    </button>
                    <input
                      type="text"
                      value={homeInput}
                      onChange={(e) => {
                        setHomeInput(e.target.value);
                        setGeocodingError(null);
                      }}
                      placeholder={t.searchHome}
                      aria-label={t.searchHome}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && suggestions.length > 0) {
                          selectSuggestion(suggestions[0]);
                        }
                      }}
                      className="w-full min-h-9 bg-surface-container-low border border-white/12 rounded-xl px-3 text-xs text-on-surface placeholder:text-outline"
                    />
                    {suggestions.length > 0 && (
                      <div className="bg-surface-container-low border border-white/12 rounded-xl overflow-hidden max-h-44 overflow-y-auto panel-scroll divide-y divide-white/6">
                        {suggestions.map((s, i) => (
                          <button
                            key={`${s.lat}-${s.lon}-${i}`}
                            type="button"
                            onClick={() => selectSuggestion(s)}
                            className="w-full text-left px-3 py-2 text-xs text-on-surface hover:bg-white/6 transition-colors cursor-pointer"
                          >
                            {s.display_name}
                          </button>
                        ))}
                      </div>
                    )}
                    {geocodingError && (
                      <p role="alert" className="text-xs text-error">{geocodingError}</p>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="flex items-center justify-between gap-2 bg-secondary-container/60 border border-primary/25 rounded-xl px-3 py-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Home className="w-3.5 h-3.5 text-on-secondary-container flex-shrink-0" aria-hidden="true" />
                  <p className="text-xs text-on-secondary-container font-medium truncate">
                    {homeAddress.label || `${homeAddress.lat.toFixed(4)}, ${homeAddress.lng.toFixed(4)}`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setHomeAddress(null)}
                  className="text-xs font-medium text-error hover:underline cursor-pointer flex-shrink-0"
                >
                  {t.clearHome}
                </button>
              </div>
            )}
          </div>
        </AccordionSection>
      </div>
    </div>
  );

  return (
    <>
      {filterBarOpen && (
        <aside
          aria-label={t.title}
          className="hidden md:block absolute top-[108px] left-3 z-30 w-[372px]"
        >
          <div className="glass-panel rounded-2xl overflow-hidden max-h-[calc(100dvh-164px)] flex flex-col">
            <div className="px-4 py-3 border-b border-white/10 bg-surface-container-low/60 flex items-center justify-between flex-shrink-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">{t.title}</p>
              <button
                type="button"
                onClick={() => setFilterBarOpen(false)}
                className="w-8 h-8 rounded-xl hover:bg-white/10 text-on-surface-variant hover:text-on-surface transition-colors flex items-center justify-center cursor-pointer"
                aria-label={t.close}
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="overflow-y-auto flex-1 panel-scroll">{panelContent}</div>
          </div>
        </aside>
      )}

      {filterBarOpen && (
        <>
          <button
            type="button"
            aria-label={t.close}
            className="fixed inset-0 z-40 bg-black/55 backdrop-blur-xs md:hidden"
            onClick={() => setFilterBarOpen(false)}
          />
          <div
            ref={mobileDialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={t.title}
            tabIndex={-1}
            className="md:hidden fixed bottom-0 left-0 right-0 z-50 px-2.5 pb-2.5"
          >
            <div className="glass-panel rounded-2xl overflow-hidden max-h-[78dvh] flex flex-col">
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-surface-container-low/60 flex-shrink-0">
                <p className="text-xs font-semibold text-on-surface tracking-wider uppercase">{t.title}</p>
                <button
                  type="button"
                  onClick={() => setFilterBarOpen(false)}
                  aria-label={t.close}
                  className="w-9 h-9 rounded-xl bg-surface-container-high text-on-surface-variant hover:text-on-surface flex items-center justify-center cursor-pointer hover:bg-surface-container-highest transition-colors flex-shrink-0"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto panel-scroll">{panelContent}</div>
            </div>
          </div>
        </>
      )}
    </>
  );
};

export default FilterBar;
