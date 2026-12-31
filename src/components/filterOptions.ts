import { School } from '../types';
import {
  getSchoolDistrictByLanguage,
  getSchoolFinancingByLanguage,
  getSchoolGenderByLanguage,
  getSchoolReligionByLanguage,
  localizeDistrictValue,
  localizeFinancingValue,
  localizeGenderValue,
  localizeReligionValue,
} from '../utils';

export const ZH_TO_EN_ADDRESS: Record<string, string> = {
  '銅鑼灣': 'Causeway Bay, Hong Kong',
  '旺角': 'Mong Kok, Hong Kong',
  '尖沙咀': 'Tsim Sha Tsui, Hong Kong',
  '中環': 'Central, Hong Kong',
  '灣仔': 'Wan Chai, Hong Kong',
  '上環': 'Sheung Wan, Hong Kong',
  '西營盤': 'Sai Ying Pun, Hong Kong',
  '北角': 'North Point, Hong Kong',
  '鰂魚涌': 'Quarry Bay, Hong Kong',
  '太古城': 'Tai Koo Shing, Hong Kong',
  '沙田': 'Sha Tin, Hong Kong',
  '大埔': 'Tai Po, Hong Kong',
  '屯門': 'Tuen Mun, Hong Kong',
  '元朗': 'Yuen Long, Hong Kong',
  '荃灣': 'Tsuen Wan, Hong Kong',
  '葵涌': 'Kwai Chung, Hong Kong',
  '觀塘': 'Kwun Tong, Hong Kong',
  '九龍城': 'Kowloon City, Hong Kong',
  '黃大仙': 'Wong Tai Sin, Hong Kong',
  '深水埗': 'Sham Shui Po, Hong Kong',
  '油尖旺': 'Yau Tsim Mong, Hong Kong',
  '將軍澳': 'Tseung Kwan O, Hong Kong',
  '馬鞍山': 'Ma On Shan, Hong Kong',
  '東涌': 'Tung Chung, Hong Kong',
  '薄扶林': 'Pok Fu Lam, Hong Kong',
  '香港仔': 'Aberdeen, Hong Kong',
  '赤柱': 'Stanley, Hong Kong',
  '淺水灣': 'Repulse Bay, Hong Kong',
  '西貢': 'Sai Kung, Hong Kong',
  '紅磡': 'Hung Hom, Hong Kong',
  '土瓜灣': 'To Kwa Wan, Hong Kong',
  '鑽石山': 'Diamond Hill, Hong Kong',
  '石硤尾': 'Shek Kip Mei, Hong Kong',
  '九龍塘': 'Kowloon Tong, Hong Kong',
  '何文田': 'Ho Man Tin, Hong Kong',
  '青衣': 'Tsing Yi, Hong Kong',
  '天水圍': 'Tin Shui Wai, Hong Kong',
  '粉嶺': 'Fanling, Hong Kong',
  '上水': 'Sheung Shui, Hong Kong',
  '沙頭角': 'Sha Tau Kok, Hong Kong',
  '大圍': 'Tai Wai, Hong Kong',
  '石門': 'Shek Mun, Hong Kong',
  '火炭': 'Fo Tan, Hong Kong',
  '馬料水': 'Ma Liu Shui, Hong Kong',
};

export interface DistrictRegion {
  en: string;
  zh: string;
  districts: string[];
}

export const DISTRICT_REGIONS: DistrictRegion[] = [
  {
    en: 'Hong Kong Island',
    zh: '香港島',
    districts: ['CENTRAL AND WESTERN', 'EASTERN', 'SOUTHERN', 'WAN CHAI'],
  },
  {
    en: 'Kowloon',
    zh: '九龍',
    districts: ['KOWLOON CITY', 'KWUN TONG', 'SHAM SHUI PO', 'WONG TAI SIN', 'YAU TSIM MONG'],
  },
  {
    en: 'New Territories',
    zh: '新界',
    districts: ['KWAI TSING', 'NORTH', 'SAI KUNG', 'SHA TIN', 'TAI PO', 'TSUEN WAN', 'TUEN MUN', 'YUEN LONG'],
  },
  {
    en: 'Islands',
    zh: '離島',
    districts: ['ISLANDS'],
  },
];

export interface FilterOption {
  value: string;
  label: string;
}

export function normalizeFilterKey(value: string): string {
  const upper = value.trim().toUpperCase();
  if (!upper) return '';
  if (
    upper === 'N.A.' ||
    upper === 'N/A' ||
    upper === 'NA' ||
    upper === 'NOT APPLICABLE' ||
    upper === '不適用' ||
    upper === '無'
  ) {
    return 'N.A.';
  }
  return upper;
}

export function extractSchoolNetId(school: School): string {
  const raw = String(
    school['Primary One Admission School Net'] ||
      school['小一學校網'] ||
      school['School Net'] ||
      ''
  ).trim();
  const match = raw.match(/\d+/);
  return match ? match[0] : '';
}

export function extractFilterOptions(schools: School[], language: 'en' | 'zh') {
  const genderMap = new Map<string, string>();
  const financingMap = new Map<string, string>();
  const religionMap = new Map<string, string>();
  const districtSet = new Set<string>();
  const netSet = new Set<string>();

  for (const school of schools) {
    const rawGender = getSchoolGenderByLanguage(school, 'en');
    const genderKey = normalizeFilterKey(rawGender);
    if (genderKey && genderKey !== 'N.A.' && !genderMap.has(genderKey)) {
      genderMap.set(genderKey, localizeGenderValue(rawGender, language));
    }

    const rawFinancing = getSchoolFinancingByLanguage(school, 'en');
    const financingKey = normalizeFilterKey(rawFinancing);
    if (financingKey && financingKey !== 'N.A.' && !financingMap.has(financingKey)) {
      financingMap.set(financingKey, localizeFinancingValue(rawFinancing, language));
    }

    const rawReligion = getSchoolReligionByLanguage(school, 'en');
    const religionKey = normalizeFilterKey(rawReligion);
    if (religionKey && !religionMap.has(religionKey)) {
      const label =
        religionKey === 'N.A.'
          ? language === 'zh'
            ? '無宗教 / 不適用'
            : 'No religion / N.A.'
          : localizeReligionValue(rawReligion, language);
      religionMap.set(religionKey, label);
    }

    const rawDistrict = getSchoolDistrictByLanguage(school, 'en').trim().toUpperCase();
    if (rawDistrict) {
      districtSet.add(rawDistrict);
    }

    const netId = extractSchoolNetId(school);
    if (netId) {
      netSet.add(netId);
    }
  }

  const toSorted = (map: Map<string, string>): FilterOption[] =>
    Array.from(map.entries())
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => {
        if (a.value === 'N.A.') return 1;
        if (b.value === 'N.A.') return -1;
        return a.label.localeCompare(b.label);
      });

  const districtGroups = DISTRICT_REGIONS.map((region) => ({
    label: language === 'zh' ? region.zh : region.en,
    options: region.districts
      .filter((d) => districtSet.has(d))
      .map((d) => ({ value: d, label: localizeDistrictValue(d, language) })),
  })).filter((g) => g.options.length > 0);

  const schoolNets = Array.from(netSet).sort((a, b) => Number(a) - Number(b));

  return {
    genders: toSorted(genderMap),
    financingTypes: toSorted(financingMap),
    religions: toSorted(religionMap),
    districtGroups,
    schoolNets,
  };
}
