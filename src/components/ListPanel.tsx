import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { List } from 'react-window';
import { motion, useDragControls } from 'motion/react';
import { useShallow } from 'zustand/react/shallow';
import { X, School as SchoolIcon, MapPin, List as ListIcon } from 'lucide-react';
import { useStore } from '../store';
import { School } from '../types';
import SchoolCard from './SchoolCard';
import { cn } from '../utils';

const CARD_HEIGHT = 110;
const PANEL_WIDTH = 352;

interface SchoolRowProps {
  index: number;
  style: React.CSSProperties;
  schools: any[];
  selectedSchoolId: string | null;
  onSchoolClick: (school: any) => void;
}

function SchoolRow({ index, style, schools, selectedSchoolId, onSchoolClick }: SchoolRowProps) {
  const school = schools[index];
  const isSelected = school['School No.'] === selectedSchoolId;
  return (
    <div style={{ ...style, paddingLeft: 10, paddingRight: 10, paddingBottom: 8 }}>
      <SchoolCard
        school={school}
        isSelected={isSelected}
        onClick={() => onSchoolClick(school)}
      />
    </div>
  );
}

function ListContent({
  availableHeight,
  filteredSchools,
  totalCount,
  t,
  onClose,
  onResetFilters,
}: {
  availableHeight: number;
  filteredSchools: any[];
  totalCount: number;
  t: {
    noResults: string;
    resetFilters: string;
    schools: string;
    title: string;
    showing: string;
    of: string;
    close: string;
    viewport: string;
    all: string;
  };
  onClose: () => void;
  onResetFilters: () => void;
}) {
  const { selectedSchool, setSelectedSchool, listFilterMode, setListFilterMode } = useStore(
    useShallow((s) => ({
      selectedSchool: s.selectedSchool,
      setSelectedSchool: s.setSelectedSchool,
      listFilterMode: s.listFilterMode,
      setListFilterMode: s.setListFilterMode,
    }))
  );

  const listRef = useRef<{
    element: HTMLDivElement | null;
    scrollToRow: (config: { align?: string; behavior?: string; index: number }) => void;
  } | null>(null);

  const selectedIndex = filteredSchools.findIndex(
    (s) => s['School No.'] === selectedSchool?.['School No.']
  );

  useEffect(() => {
    if (selectedIndex >= 0 && listRef.current) {
      listRef.current.scrollToRow({ index: selectedIndex, align: 'smart' });
    }
  }, [selectedIndex]);

  const handleSchoolClick = useCallback(
    (school: any) => {
      setSelectedSchool(school);
      // On mobile, close the list drawer so BottomSheet opens cleanly without overlap
      if (typeof window !== 'undefined' && window.innerWidth < 768) {
        onClose();
      }
    },
    [setSelectedSchool, onClose]
  );

  const selectedSchoolId = selectedSchool?.['School No.'] ?? null;

  const rowProps = {
    schools: filteredSchools,
    selectedSchoolId,
    onSchoolClick: handleSchoolClick,
  } as any;

  const HEADER_HEIGHT = 54;
  const COUNT_HEIGHT = 38;
  const listHeight = Math.max(160, availableHeight - HEADER_HEIGHT - COUNT_HEIGHT);

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between flex-shrink-0 bg-surface-container-low/60">
        <div className="flex items-center gap-2">
          <SchoolIcon className="w-4 h-4 text-primary" aria-hidden="true" />
          <p className="text-sm font-semibold text-on-surface tracking-tight">{t.title}</p>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="rounded-xl bg-surface-container-low p-0.5 flex gap-0.5 border border-white/5">
            <button
              type="button"
              onClick={() => setListFilterMode('viewport')}
              aria-pressed={listFilterMode === 'viewport'}
              aria-label={t.viewport}
              className={cn(
                'min-h-7 px-2 py-1 rounded-lg text-[11px] font-medium transition-all flex items-center gap-1 cursor-pointer',
                listFilterMode === 'viewport'
                  ? 'bg-primary text-on-primary font-semibold'
                  : 'text-on-surface-variant hover:text-on-surface'
              )}
              title={t.viewport}
            >
              <MapPin className="w-3 h-3" aria-hidden="true" />
              <span className="hidden sm:inline">{t.viewport}</span>
            </button>
            <button
              type="button"
              onClick={() => setListFilterMode('all')}
              aria-pressed={listFilterMode === 'all'}
              aria-label={t.all}
              className={cn(
                'min-h-7 px-2 py-1 rounded-lg text-[11px] font-medium transition-all flex items-center gap-1 cursor-pointer',
                listFilterMode === 'all'
                  ? 'bg-primary text-on-primary font-semibold'
                  : 'text-on-surface-variant hover:text-on-surface'
              )}
              title={t.all}
            >
              <ListIcon className="w-3 h-3" aria-hidden="true" />
              <span className="hidden sm:inline">{t.all}</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-white/10 text-on-surface-variant hover:text-on-surface transition-colors flex items-center justify-center cursor-pointer"
            aria-label={t.close}
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="px-4 py-2 border-b border-white/5 flex-shrink-0">
        <p className="text-xs text-on-surface-variant font-medium tabular-nums">
          {t.showing}{' '}
          <span className="text-on-surface font-semibold">{filteredSchools.length.toLocaleString()}</span>{' '}
          {t.of} {totalCount.toLocaleString()} {t.schools}
        </p>
      </div>

      <div className="flex-1 overflow-hidden pt-2">
        {filteredSchools.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full px-6 gap-3 text-center">
            <SchoolIcon className="w-8 h-8 text-outline" aria-hidden="true" />
            <p className="text-sm text-on-surface-variant">{t.noResults}</p>
            <button
              type="button"
              onClick={onResetFilters}
              className="px-3.5 py-2 rounded-xl bg-surface-container-high hover:bg-surface-container-highest border border-white/10 text-xs font-medium text-on-surface transition-colors cursor-pointer"
            >
              {t.resetFilters}
            </button>
          </div>
        ) : (
          <List
            listRef={listRef}
            rowComponent={SchoolRow}
            rowCount={filteredSchools.length}
            rowHeight={CARD_HEIGHT}
            rowProps={rowProps}
            style={{ height: listHeight, width: '100%' }}
          />
        )}
      </div>
    </div>
  );
}

export default function ListPanel() {
  const {
    filteredSchools,
    language,
    setListPanelOpen,
    mapBounds,
    listFilterMode,
    setListFilterMode,
    clearFilters,
  } = useStore(
    useShallow((s) => ({
      filteredSchools: s.filteredSchools,
      language: s.language,
      setListPanelOpen: s.setListPanelOpen,
      mapBounds: s.mapBounds,
      listFilterMode: s.listFilterMode,
      setListFilterMode: s.setListFilterMode,
      clearFilters: s.clearFilters,
    }))
  );

  const desktopRef = useRef<HTMLDivElement>(null);
  const mobileRef = useRef<HTMLDivElement>(null);
  const dragControls = useDragControls();
  const [desktopHeight, setDesktopHeight] = useState(600);
  const [mobileHeight, setMobileHeight] = useState(420);

  const dedupedSchools = useMemo(() => {
    const seen = new Map<string, School>();
    for (const school of filteredSchools) {
      const id = school['School No.'] || '';
      if (id && !seen.has(id)) {
        seen.set(id, school);
      }
    }
    return Array.from(seen.values());
  }, [filteredSchools]);

  const displayedSchools = useMemo(() => {
    if (listFilterMode !== 'viewport' || !mapBounds) return dedupedSchools;
    return dedupedSchools.filter((school) => {
      const lat = parseFloat(school.Latitude || (school as any).latitude || '');
      const lng = parseFloat(school.Longitude || (school as any).longitude || '');
      if (isNaN(lat) || isNaN(lng)) return false;
      return (
        lat <= mapBounds.north &&
        lat >= mapBounds.south &&
        lng <= mapBounds.east &&
        lng >= mapBounds.west
      );
    });
  }, [dedupedSchools, listFilterMode, mapBounds]);

  useEffect(() => {
    const observers: ResizeObserver[] = [];
    if (desktopRef.current) {
      const ro = new ResizeObserver((entries) => {
        for (const entry of entries) {
          if (entry.contentRect.height > 0) setDesktopHeight(entry.contentRect.height);
        }
      });
      ro.observe(desktopRef.current);
      observers.push(ro);
    }
    if (mobileRef.current) {
      const ro = new ResizeObserver((entries) => {
        for (const entry of entries) {
          if (entry.contentRect.height > 0) setMobileHeight(entry.contentRect.height - 28);
        }
      });
      ro.observe(mobileRef.current);
      observers.push(ro);
    }
    return () => observers.forEach((o) => o.disconnect());
  }, []);

  const t = language === 'zh'
    ? {
        noResults: '沒有符合條件的學校',
        resetFilters: '顯示全部學校',
        schools: '所學校',
        title: '學校列表',
        showing: '顯示',
        of: '/',
        close: '關閉列表',
        viewport: '地圖範圍',
        all: '全部',
      }
    : {
        noResults: 'No schools match your filters',
        resetFilters: 'Show all schools',
        schools: 'schools',
        title: 'Schools',
        showing: 'Showing',
        of: 'of',
        close: 'Close list',
        viewport: 'In view',
        all: 'All',
      };

  const handleClose = useCallback(() => setListPanelOpen(false), [setListPanelOpen]);
  const handleResetFilters = useCallback(() => {
    clearFilters();
    setListFilterMode('all');
  }, [clearFilters, setListFilterMode]);

  return (
    <>
      {/* Desktop: floating right panel */}
      <aside
        ref={desktopRef}
        aria-label={t.title}
        className="hidden md:flex fixed top-[68px] right-3 bottom-3 z-35 glass-panel rounded-2xl flex-col overflow-hidden"
        style={{ width: PANEL_WIDTH }}
      >
        <ListContent
          availableHeight={desktopHeight}
          filteredSchools={displayedSchools}
          totalCount={dedupedSchools.length}
          t={t}
          onClose={handleClose}
          onResetFilters={handleResetFilters}
        />
      </aside>

      {/* Mobile: bottom drawer (z-35 so BottomSheet backdrop z-40 & sheet z-50 layer cleanly above) */}
      <motion.aside
        ref={mobileRef}
        aria-label={t.title}
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 280 }}
        drag="y"
        dragListener={false}
        dragControls={dragControls}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={0.2}
        onDragEnd={(_, info) => {
          if (info.offset.y > 100) {
            handleClose();
          }
        }}
        className="md:hidden fixed bottom-0 left-0 right-0 glass-panel rounded-t-2xl border-b-0 flex flex-col h-[62dvh] z-35 overflow-hidden"
      >
        <div
          onPointerDown={(e) => dragControls.start(e)}
          className="flex justify-center py-2.5 flex-shrink-0 cursor-grab active:cursor-grabbing touch-none"
        >
          <div className="w-10 h-1 bg-white/25 rounded-full" />
        </div>
        <ListContent
          availableHeight={mobileHeight}
          filteredSchools={displayedSchools}
          totalCount={dedupedSchools.length}
          t={t}
          onClose={handleClose}
          onResetFilters={handleResetFilters}
        />
      </motion.aside>
    </>
  );
}
