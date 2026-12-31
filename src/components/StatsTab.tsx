import React, { useMemo, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useStore } from '../store';
import {
  cn,
  getSchoolDistrictByLanguage,
  getSchoolFinancingByLanguage,
  getSchoolGenderByLanguage,
  getSchoolLevelByLanguage,
  getSchoolReligionByLanguage,
  localizeFinancingValue,
  localizeGenderValue,
  localizeReligionValue,
  localizeDistrictValue,
} from '../utils';

type ChartDatum = {
  name: string;
  value: number;
};

type TooltipProps = {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
  valueLabel: string;
};

function normalizeText(value: string, fallback: string): string {
  const trimmed = String(value || '').trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

function normalizeLevelLabel(value: string, language: 'en' | 'zh', fallback: string): string {
  const upper = value.toUpperCase();
  if (upper.includes('KINDERGARTEN') || upper.includes('幼稚')) return language === 'zh' ? '幼稚園' : 'Kindergarten';
  if (upper.includes('PRIMARY') || upper.includes('小學')) return language === 'zh' ? '小學' : 'Primary';
  if (upper.includes('SECONDARY') || upper.includes('中學')) return language === 'zh' ? '中學' : 'Secondary';
  return normalizeText(value, fallback);
}

function getCanonicalLevel(value: string): 'KINDERGARTEN' | 'PRIMARY' | 'SECONDARY' | 'OTHER' {
  const upper = value.toUpperCase();
  if (upper.includes('KINDERGARTEN') || upper.includes('幼稚')) return 'KINDERGARTEN';
  if (upper.includes('PRIMARY') || upper.includes('小學')) return 'PRIMARY';
  if (upper.includes('SECONDARY') || upper.includes('中學')) return 'SECONDARY';
  return 'OTHER';
}

function buildDistribution(values: string[], fallback: string): ChartDatum[] {
  const map = new Map<string, number>();

  values.forEach((value) => {
    const key = normalizeText(value, fallback);
    map.set(key, (map.get(key) || 0) + 1);
  });

  return Array.from(map.entries())
    .map(([name, count]) => ({ name, value: count }))
    .sort((a, b) => b.value - a.value);
}

function normalizeReligionLabel(value: string, fallback: string, noneLabel: string): string {
  const normalized = normalizeText(value, fallback);
  const upper = normalized.toUpperCase();
  const compact = upper.replace(/[\s./_-]/g, '');

  const isNoReligion =
    normalized === '無' ||
    normalized === '不適用' ||
    upper === 'N.A.' ||
    upper === 'N/A' ||
    compact === 'NA' ||
    compact === 'NONE' ||
    compact === 'NOTAPPLICABLE' ||
    compact === 'NORELIGION';

  return isNoReligion ? noneLabel : normalized;
}

function buildReligionDistribution(values: string[], fallback: string, noneLabel: string): ChartDatum[] {
  const base = buildDistribution(values.map((value) => normalizeReligionLabel(value, fallback, noneLabel)), fallback);
  const regular = base.filter((item) => item.name !== noneLabel);
  const none = base.find((item) => item.name === noneLabel);
  return none ? [...regular, none] : regular;
}

const cardClass = 'rounded-2xl bg-surface-container border border-white/8';

function StatCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className={`${cardClass} p-5`}>
      <p className="text-xs text-on-surface-variant font-medium">{label}</p>
      <p className="text-3xl font-semibold text-on-surface tracking-tight tabular-nums mt-1.5">{value}</p>
      {sub && <p className="text-xs text-outline mt-1">{sub}</p>}
    </div>
  );
}

function ChartCard({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn(cardClass, 'p-5', className)}>
      <h2 className="text-sm sm:text-base font-semibold text-on-surface tracking-tight mb-4">{title}</h2>
      {children}
    </section>
  );
}

function LocalizedTooltip({ active, payload, label, valueLabel }: TooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="glass-panel rounded-xl px-3.5 py-2.5">
      <p className="text-on-surface font-medium text-xs">{label}</p>
      <p className="text-primary text-lg font-semibold tabular-nums mt-0.5">
        {Number(payload[0].value || 0).toLocaleString()}{' '}
        <span className="text-xs font-normal text-on-surface-variant">{valueLabel}</span>
      </p>
    </div>
  );
}

function DistributionChart({ data, color, valueLabel }: { data: ChartDatum[]; color: string; valueLabel: string }) {
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 6, right: 12, left: -10, bottom: 42 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
          <XAxis
            dataKey="name"
            angle={-25}
            textAnchor="end"
            interval={0}
            height={56}
            axisLine={{ stroke: 'rgba(148,163,184,0.2)' }}
            tickLine={false}
            tick={{ fill: '#9aa5b4', fontSize: 11 }}
          />
          <YAxis
            allowDecimals={false}
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#9aa5b4', fontSize: 11 }}
          />
          <Tooltip
            cursor={{ fill: 'rgba(255,255,255,0.04)' }}
            content={<LocalizedTooltip valueLabel={valueLabel} />}
          />
          <Bar dataKey="value" fill={color} radius={[6, 6, 0, 0]} maxBarSize={48} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function DistrictChart({ data, color, valueLabel }: { data: ChartDatum[]; color: string; valueLabel: string }) {
  const chartHeight = Math.max(360, data.length * 32 + 24);

  return (
    <div style={{ height: chartHeight }} className="w-full overflow-x-hidden">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 20, left: 8, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" horizontal={false} />
          <XAxis
            type="number"
            allowDecimals={false}
            axisLine={{ stroke: 'rgba(148,163,184,0.2)' }}
            tickLine={false}
            tick={{ fill: '#9aa5b4', fontSize: 11 }}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={118}
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#eef2f6', fontSize: 11 }}
          />
          <Tooltip
            cursor={{ fill: 'rgba(255,255,255,0.04)' }}
            content={<LocalizedTooltip valueLabel={valueLabel} />}
          />
          <Bar dataKey="value" fill={color} radius={[0, 6, 6, 0]} barSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const StatsTab: React.FC = () => {
  const { schools, filteredSchools, language } = useStore(
    useShallow((s) => ({
      schools: s.schools,
      filteredSchools: s.filteredSchools,
      language: s.language,
    }))
  );
  const [useFiltered, setUseFiltered] = useState(false);
  const [selectedLevels, setSelectedLevels] = useState<Array<'KINDERGARTEN' | 'PRIMARY' | 'SECONDARY'>>([
    'KINDERGARTEN',
    'PRIMARY',
    'SECONDARY',
  ]);

  const t = language === 'zh'
    ? {
        title: '學校統計總覽',
        subtitle: '按級別、資助類別、性別、宗教及分區檢視香港學校分佈。',
        scopeAll: '全部學校',
        scopeFiltered: '目前篩選',
        levelFilterLabel: '學校級別',
        levelKindergarten: '幼稚園',
        levelPrimary: '小學',
        levelSecondary: '中學',
        totalSchools: '涵蓋學校總數',
        districts: '涵蓋行政區',
        unknown: '未提供',
        byLevel: '按學校級別分布',
        byFinancing: '按資助種類分布',
        byGender: '按學生性別分布',
        byReligion: '按宗教分布',
        byDistrict: '按地區分布（全部）',
        empty: '目前沒有可顯示的統計資料。',
        noReligion: '無宗教 / 不適用',
        countLabel: '所',
      }
    : {
        title: 'School Statistics',
        subtitle: 'Inspect Hong Kong school distribution by level, financing, gender, religion, and district.',
        scopeAll: 'All schools',
        scopeFiltered: 'Current filters',
        levelFilterLabel: 'School level',
        levelKindergarten: 'Kindergarten',
        levelPrimary: 'Primary',
        levelSecondary: 'Secondary',
        totalSchools: 'Total schools',
        districts: 'Districts covered',
        unknown: 'Unknown',
        byLevel: 'Distribution by school level',
        byFinancing: 'Distribution by financing type',
        byGender: 'Distribution by student gender',
        byReligion: 'Distribution by religion',
        byDistrict: 'Distribution by district',
        empty: 'No statistics available for the current filters.',
        noReligion: 'No religion / N.A.',
        countLabel: 'schools',
      };

  const statsSchools = useFiltered ? filteredSchools : schools;

  const levelOptions = useMemo(() => [
    { key: 'KINDERGARTEN' as const, label: t.levelKindergarten },
    { key: 'PRIMARY' as const, label: t.levelPrimary },
    { key: 'SECONDARY' as const, label: t.levelSecondary },
  ], [t.levelKindergarten, t.levelPrimary, t.levelSecondary]);

  const filteredStatsSchools = useMemo(() => {
    if (selectedLevels.length === 0) return statsSchools;
    return statsSchools.filter((school) => {
      const level = getCanonicalLevel(getSchoolLevelByLanguage(school, language));
      if (level === 'OTHER') return false;
      return selectedLevels.includes(level);
    });
  }, [language, selectedLevels, statsSchools]);

  const toggleLevel = (key: 'KINDERGARTEN' | 'PRIMARY' | 'SECONDARY') => {
    setSelectedLevels((prev) => {
      if (prev.includes(key)) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== key);
      }
      return [...prev, key];
    });
  };

  const levelDistribution = useMemo(() => {
    return buildDistribution(
      filteredStatsSchools.map((school) => normalizeLevelLabel(getSchoolLevelByLanguage(school, language), language, t.unknown)),
      t.unknown
    );
  }, [filteredStatsSchools, language, t.unknown]);

  const financingDistribution = useMemo(() => {
    return buildDistribution(
      filteredStatsSchools.map((school) => localizeFinancingValue(getSchoolFinancingByLanguage(school, 'en'), language)),
      t.unknown
    );
  }, [filteredStatsSchools, language, t.unknown]);

  const genderDistribution = useMemo(() => {
    return buildDistribution(
      filteredStatsSchools.map((school) => localizeGenderValue(getSchoolGenderByLanguage(school, 'en'), language)),
      t.unknown
    );
  }, [filteredStatsSchools, language, t.unknown]);

  const religionDistribution = useMemo(() => {
    return buildReligionDistribution(
      filteredStatsSchools.map((school) => localizeReligionValue(getSchoolReligionByLanguage(school, 'en'), language)),
      t.unknown,
      t.noReligion
    );
  }, [filteredStatsSchools, language, t.noReligion, t.unknown]);

  const districtDistribution = useMemo(() => {
    return buildDistribution(
      filteredStatsSchools.map((school) => localizeDistrictValue(getSchoolDistrictByLanguage(school, 'en'), language)),
      t.unknown
    );
  }, [filteredStatsSchools, language, t.unknown]);

  return (
    <div className="h-full pt-20 sm:pt-24 px-3 sm:px-6 pb-10 overflow-y-auto panel-scroll">
      <div className="max-w-6xl mx-auto space-y-5">
        {/* Header & Controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-white/10">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-on-surface tracking-tight">{t.title}</h1>
            <p className="text-sm text-on-surface-variant mt-1 max-w-[65ch]">{t.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Segmented Scope Switcher */}
            <div className="inline-flex items-center bg-surface-container border border-white/8 rounded-xl p-1 gap-0.5">
              <button
                type="button"
                aria-pressed={!useFiltered}
                onClick={() => setUseFiltered(false)}
                className={cn(
                  'min-h-8 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer',
                  !useFiltered
                    ? 'bg-primary text-on-primary font-semibold'
                    : 'text-on-surface-variant hover:text-on-surface'
                )}
              >
                {t.scopeAll}
              </button>
              <button
                type="button"
                aria-pressed={useFiltered}
                onClick={() => setUseFiltered(true)}
                className={cn(
                  'min-h-8 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer',
                  useFiltered
                    ? 'bg-primary text-on-primary font-semibold'
                    : 'text-on-surface-variant hover:text-on-surface'
                )}
              >
                {t.scopeFiltered}
              </button>
            </div>

            {/* Level Filter Chips */}
            <div className="inline-flex items-center gap-1.5">
              {levelOptions.map((option) => {
                const active = selectedLevels.includes(option.key);
                return (
                  <button
                    key={option.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleLevel(option.key)}
                    className={cn(
                      'min-h-8 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer active:scale-[0.98]',
                      active
                        ? 'bg-primary/15 border-primary/40 text-primary font-semibold'
                        : 'bg-surface-container border-white/8 text-on-surface-variant hover:text-on-surface'
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {filteredStatsSchools.length === 0 ? (
          <div className={`${cardClass} p-10 text-center space-y-3`}>
            <p className="text-sm text-on-surface-variant">{t.empty}</p>
            {useFiltered && (
              <button
                type="button"
                onClick={() => setUseFiltered(false)}
                className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold cursor-pointer hover:brightness-110 transition-all"
              >
                {t.scopeAll}
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <StatCard label={t.totalSchools} value={filteredStatsSchools.length.toLocaleString()} />
              <StatCard label={t.districts} value={districtDistribution.length.toLocaleString()} />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              <ChartCard title={t.byLevel}>
                <DistributionChart data={levelDistribution} color="#4fd1c5" valueLabel={t.countLabel} />
              </ChartCard>

              <ChartCard title={t.byFinancing}>
                <DistributionChart data={financingDistribution} color="#38bdf8" valueLabel={t.countLabel} />
              </ChartCard>

              <ChartCard title={t.byGender}>
                <DistributionChart data={genderDistribution} color="#2dd4bf" valueLabel={t.countLabel} />
              </ChartCard>

              <ChartCard title={t.byReligion}>
                <DistributionChart data={religionDistribution} color="#14b8a6" valueLabel={t.countLabel} />
              </ChartCard>

              <ChartCard title={t.byDistrict} className="xl:col-span-2">
                <DistrictChart data={districtDistribution} color="#4fd1c5" valueLabel={t.countLabel} />
              </ChartCard>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default StatsTab;
