import { formatDateKey } from './date';

export type DayLabelKind = 'holiday' | 'festival' | 'solar-term';

export interface DayLabel {
  name: string;
  kind: DayLabelKind;
}

export interface DayMeta {
  lunarShort: string;
  lunarFull: string;
  solarTerm?: string;
  labels: DayLabel[];
  primary?: DayLabel;
}

interface LunarInfo {
  month: number;
  day: number;
  leap: boolean;
  short: string;
  full: string;
}

const LUNAR_MONTHS = ['', '正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];
const LUNAR_DAYS = [
  '',
  '初一',
  '初二',
  '初三',
  '初四',
  '初五',
  '初六',
  '初七',
  '初八',
  '初九',
  '初十',
  '十一',
  '十二',
  '十三',
  '十四',
  '十五',
  '十六',
  '十七',
  '十八',
  '十九',
  '二十',
  '廿一',
  '廿二',
  '廿三',
  '廿四',
  '廿五',
  '廿六',
  '廿七',
  '廿八',
  '廿九',
  '三十',
];

// 1900-01-06 起算的 24 节气分钟偏移；用于 1900–2100 年的通用排期。
const SOLAR_TERM_OFFSETS = [
  0, 21208, 42467, 63836, 85337, 107014, 128867, 150921, 173149, 195551, 218072, 240693, 263343,
  285989, 308563, 331033, 353350, 375494, 397447, 419210, 440795, 462224, 483532, 504758,
];

const SOLAR_TERM_NAMES = [
  '小寒',
  '大寒',
  '立春',
  '雨水',
  '惊蛰',
  '春分',
  '清明',
  '谷雨',
  '立夏',
  '小满',
  '芒种',
  '夏至',
  '小暑',
  '大暑',
  '立秋',
  '处暑',
  '白露',
  '秋分',
  '寒露',
  '霜降',
  '立冬',
  '小雪',
  '大雪',
  '冬至',
];

const LUNAR_FESTIVALS: Record<string, DayLabel> = {
  '1-1': { name: '春节', kind: 'holiday' },
  '1-15': { name: '元宵节', kind: 'festival' },
  '2-2': { name: '龙抬头', kind: 'festival' },
  '3-3': { name: '上巳节', kind: 'festival' },
  '5-5': { name: '端午节', kind: 'holiday' },
  '7-7': { name: '七夕', kind: 'festival' },
  '7-15': { name: '中元节', kind: 'festival' },
  '8-15': { name: '中秋节', kind: 'holiday' },
  '9-9': { name: '重阳节', kind: 'festival' },
  '10-1': { name: '寒衣节', kind: 'festival' },
  '12-8': { name: '腊八节', kind: 'festival' },
  '12-23': { name: '小年', kind: 'festival' },
};

const SOLAR_FESTIVALS: Record<string, DayLabel> = {
  '1-1': { name: '元旦', kind: 'holiday' },
  '2-14': { name: '情人节', kind: 'festival' },
  '3-8': { name: '妇女节', kind: 'festival' },
  '3-12': { name: '植树节', kind: 'festival' },
  '3-15': { name: '消费者权益日', kind: 'festival' },
  '4-1': { name: '愚人节', kind: 'festival' },
  '4-22': { name: '世界地球日', kind: 'festival' },
  '4-23': { name: '世界读书日', kind: 'festival' },
  '5-1': { name: '劳动节', kind: 'holiday' },
  '5-4': { name: '青年节', kind: 'festival' },
  '5-12': { name: '护士节', kind: 'festival' },
  '6-1': { name: '儿童节', kind: 'festival' },
  '6-5': { name: '世界环境日', kind: 'festival' },
  '7-1': { name: '建党节', kind: 'festival' },
  '8-1': { name: '建军节', kind: 'festival' },
  '9-10': { name: '教师节', kind: 'festival' },
  '10-1': { name: '国庆节', kind: 'holiday' },
  '10-24': { name: '程序员节', kind: 'festival' },
  '12-24': { name: '平安夜', kind: 'festival' },
  '12-25': { name: '圣诞节', kind: 'festival' },
};

const lunarCache = new Map<string, LunarInfo | null>();
const termCache = new Map<number, Map<string, string>>();
const dayMetaCache = new Map<string, DayMeta>();

function getLunarInfo(date: Date): LunarInfo | null {
  const key = formatDateKey(date);
  if (lunarCache.has(key)) return lunarCache.get(key) ?? null;

  try {
    const parts = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {
      month: 'numeric',
      day: 'numeric',
      timeZone: 'Asia/Shanghai',
    }).formatToParts(date);
    const monthText = parts.find((part) => part.type === 'month')?.value || '';
    const dayText = parts.find((part) => part.type === 'day')?.value || '';
    const leap = monthText.startsWith('闰');
    const month = Number.parseInt(monthText.replace('闰', ''), 10);
    const day = Number.parseInt(dayText, 10);
    if (!month || !day) {
      lunarCache.set(key, null);
      return null;
    }

    const monthName = `${leap ? '闰' : ''}${LUNAR_MONTHS[month] || ''}月`;
    const dayName = LUNAR_DAYS[day] || String(day);
    const info: LunarInfo = {
      month,
      day,
      leap,
      short: day === 1 ? monthName : dayName,
      full: `农历${monthName}${dayName}`,
    };
    lunarCache.set(key, info);
    return info;
  } catch {
    lunarCache.set(key, null);
    return null;
  }
}

function getSolarTerms(year: number): Map<string, string> {
  const cached = termCache.get(year);
  if (cached) return cached;

  const result = new Map<string, string>();
  for (let index = 0; index < SOLAR_TERM_NAMES.length; index += 1) {
    const utc = new Date(
      31556925974.7 * (year - 1900) +
        SOLAR_TERM_OFFSETS[index] * 60_000 +
        Date.UTC(1900, 0, 6, 2, 5),
    );
    const key = `${utc.getUTCFullYear()}-${String(utc.getUTCMonth() + 1).padStart(2, '0')}-${String(
      utc.getUTCDate(),
    ).padStart(2, '0')}`;
    result.set(key, SOLAR_TERM_NAMES[index]);
  }
  termCache.set(year, result);
  return result;
}

function getSolarTerm(date: Date): string | undefined {
  return getSolarTerms(date.getFullYear()).get(formatDateKey(date));
}

function nthWeekdayOfMonth(year: number, monthIndex: number, weekday: number, nth: number): number {
  const first = new Date(year, monthIndex, 1);
  const firstWeekday = first.getDay();
  const offset = (weekday - firstWeekday + 7) % 7;
  return 1 + offset + (nth - 1) * 7;
}

function pushLabel(labels: DayLabel[], label: DayLabel): void {
  if (!labels.some((item) => item.name === label.name)) labels.push(label);
}

/**
 * 返回某一天可展示的农历、节气与节日信息。
 * 结果按日期缓存，日历一次渲染 42 个格子也不会重复计算。
 */
export function getDayMeta(date: Date): DayMeta {
  const key = formatDateKey(date);
  const cached = dayMetaCache.get(key);
  if (cached) return cached;

  const lunar = getLunarInfo(date);
  const labels: DayLabel[] = [];
  const solarTerm = getSolarTerm(date);

  if (lunar && !lunar.leap) {
    const festival = LUNAR_FESTIVALS[`${lunar.month}-${lunar.day}`];
    if (festival) pushLabel(labels, festival);

    // 农历腊月最后一天：下一天是正月初一，即除夕。
    if (lunar.month === 12) {
      const tomorrow = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1, 12);
      const tomorrowLunar = getLunarInfo(tomorrow);
      if (
        tomorrowLunar &&
        !tomorrowLunar.leap &&
        tomorrowLunar.month === 1 &&
        tomorrowLunar.day === 1
      ) {
        pushLabel(labels, { name: '除夕', kind: 'holiday' });
      }
    }
  }

  const solarFestival = SOLAR_FESTIVALS[`${date.getMonth() + 1}-${date.getDate()}`];
  if (solarFestival) pushLabel(labels, solarFestival);

  const year = date.getFullYear();
  const month = date.getMonth();
  if (month === 4 && date.getDate() === nthWeekdayOfMonth(year, 4, 0, 2)) {
    pushLabel(labels, { name: '母亲节', kind: 'festival' });
  }
  if (month === 5 && date.getDate() === nthWeekdayOfMonth(year, 5, 0, 3)) {
    pushLabel(labels, { name: '父亲节', kind: 'festival' });
  }
  if (month === 10 && date.getDate() === nthWeekdayOfMonth(year, 10, 4, 4)) {
    pushLabel(labels, { name: '感恩节', kind: 'festival' });
  }

  if (solarTerm) {
    if (solarTerm === '清明') {
      // 清明既是节气也是法定节日，格子里优先显示“清明节”。
      pushLabel(labels, { name: '清明节', kind: 'holiday' });
    } else {
      pushLabel(labels, { name: solarTerm, kind: 'solar-term' });
    }
  }

  const meta: DayMeta = {
    lunarShort: lunar?.short || '',
    lunarFull: lunar?.full || '',
    solarTerm,
    labels,
    primary: labels[0],
  };
  dayMetaCache.set(key, meta);
  return meta;
}
