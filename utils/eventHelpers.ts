import { Lunar, Solar } from "lunar-javascript";

export type EventType = "birthday" | "death_anniversary" | "custom_event";
export type CalendarType = "solar" | "lunar";
export type EventCategory = "gio_chap" | "ky_niem" | "hop_ho" | "le_tet" | "other";

export const EVENT_CATEGORY_LABELS: Record<EventCategory, string> = {
  gio_chap: "Giỗ chạp / Tảo mộ",
  ky_niem: "Kỷ niệm dòng họ",
  hop_ho: "Họp họ",
  le_tet: "Lễ Tết",
  other: "Sự kiện khác",
};

export const VIETNAMESE_LUNAR_MONTHS = [
  "Tháng Giêng",
  "Tháng Hai",
  "Tháng Ba",
  "Tháng Tư",
  "Tháng Năm",
  "Tháng Sáu",
  "Tháng Bảy",
  "Tháng Tám",
  "Tháng Chín",
  "Tháng Mười",
  "Tháng Một",
  "Tháng Chạp",
] as const;

const THIEN_CAN = [
  "Canh",
  "Tân",
  "Nhâm",
  "Quý",
  "Giáp",
  "Ất",
  "Bính",
  "Đinh",
  "Mậu",
  "Kỷ",
] as const;

const DIA_CHI = [
  "Thân",
  "Dậu",
  "Tuất",
  "Hợi",
  "Tý",
  "Sửu",
  "Dần",
  "Mão",
  "Thìn",
  "Tỵ",
  "Ngọ",
  "Mùi",
] as const;

export function getVietnameseCanChiYear(lunarYear: number): string {
  const can = THIEN_CAN[((lunarYear % 10) + 10) % 10];
  const chi = DIA_CHI[((lunarYear % 12) + 12) % 12];
  return `${can} ${chi}`;
}

export function getVietnameseLunarMonthName(
  month: number,
  isLeap = false,
): string {
  const base = VIETNAMESE_LUNAR_MONTHS[Math.abs(month) - 1] ?? `Tháng ${Math.abs(month)}`;
  return isLeap ? `${base} (nhuận)` : base;
}

export function formatVietnameseLunarDayName(day: number): string {
  if (day === 15) return "Rằm";
  if (day >= 1 && day <= 10) return `Mùng ${day}`;
  return `Ngày ${day}`;
}

export interface VietnameseLunarDateInfo {
  day: number;
  month: number;
  year: number;
  isLeap: boolean;
  monthName: string;
  canChiYear: string;
  /** Compact cell label for calendar grids (e.g. "1/11", "15", "23") */
  cellLabel: string;
  /** Short readable label (e.g. "15/03 ÂL") */
  shortLabel: string;
  /** Full readable Vietnamese label (e.g. "Rằm Tháng Ba năm Bính Ngọ") */
  fullLabel: string;
}

export function solarToVietnameseLunar(date: Date): VietnameseLunarDateInfo {
  const solar = Solar.fromYmd(
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate(),
  );
  const lunar = solar.getLunar();
  const rawMonth = lunar.getMonth();
  const isLeap = rawMonth < 0;
  const month = Math.abs(rawMonth);
  const day = lunar.getDay();
  const year = lunar.getYear();
  const monthName = getVietnameseLunarMonthName(month, isLeap);
  const canChiYear = getVietnameseCanChiYear(year);
  const padDay = String(day).padStart(2, "0");
  const padMonth = String(month).padStart(2, "0");

  return {
    day,
    month,
    year,
    isLeap,
    monthName,
    canChiYear,
    cellLabel: day === 1 ? `1/${month}${isLeap ? "N" : ""}` : String(day),
    shortLabel: `${padDay}/${padMonth}${isLeap ? " nhuận" : ""} ÂL`,
    fullLabel: `${formatVietnameseLunarDayName(day)} ${monthName} năm ${canChiYear}`,
  };
}

export function formatSolarKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function normalizeDateString(raw: unknown): string {
  if (!raw) return "";
  if (raw instanceof Date) {
    if (Number.isNaN(raw.getTime())) return "";
    return formatSolarKey(raw);
  }
  return String(raw).split("T")[0];
}

export interface EventPersonInput {
  id: string;
  full_name: string;
  birth_year: number | null;
  birth_month: number | null;
  birth_day: number | null;
  death_year: number | null;
  death_month: number | null;
  death_day: number | null;
  death_lunar_year: number | null;
  death_lunar_month: number | null;
  death_lunar_day: number | null;
  is_deceased: boolean | null;
}

export interface CustomEventRecord {
  id: string;
  name: string;
  content: string | null;
  event_date: string;
  calendar_type?: CalendarType;
  is_recurring?: boolean;
  lunar_month?: number | null;
  lunar_day?: number | null;
  event_category?: EventCategory;
  location: string | null;
  created_by: string | null;
}

export interface FamilyEvent {
  personId: string | null;
  personName: string;
  type: EventType;
  /** Solar date of the occurrence */
  nextOccurrence: Date;
  /** Days until the occurrence (negative = already passed) */
  daysUntil: number;
  /** Display label for the date of the event (e.g., "12/03" solar or "05/02 ÂL") */
  eventDateLabel: string;
  /** The actual year of original event (birth year or death year) */
  originYear?: number | null;
  originMonth?: number | null;
  originDay?: number | null;
  /** Whether the person is deceased */
  isDeceased: boolean | null;
  /** Optional location for the event */
  location?: string | null;
  /** Optional content/description for the event */
  content?: string | null;
  /** Calendar system for custom events & anniversaries */
  calendarType?: CalendarType;
  /** Whether this event repeats annually */
  isRecurring?: boolean;
  /** Category for custom clan events */
  eventCategory?: EventCategory;
  lunarMonth?: number | null;
  lunarDay?: number | null;
}

/**
 * Safely converts a lunar (year, month, day) to a solar Date.
 * In Vietnamese tradition, if a death anniversary/memorial falls on day 30
 * but the lunar month in a given year only has 29 days (tháng thiếu),
 * it is observed on day 29 of that lunar month.
 */
export function lunarToSolarSafe(
  lunarYear: number,
  lunarMonth: number,
  lunarDay: number,
): Date | null {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const LunarClass = Lunar as any;
  const tryDays = lunarDay === 30 ? [30, 29] : [lunarDay];

  for (const d of tryDays) {
    try {
      const l = LunarClass.fromYmd(lunarYear, lunarMonth, d);
      const s = l.getSolar();
      return new Date(s.getYear(), s.getMonth() - 1, s.getDay());
    } catch {
      // Try fallback day if month is short
    }
  }
  return null;
}

/**
 * Finds the next solar Date on which a given lunar (month, day) falls,
 * starting from `fromDate`.
 */
export function nextSolarForLunar(
  lunarMonth: number,
  lunarDay: number,
  fromDate: Date,
): Date | null {
  const todaySolar = Solar.fromYmd(
    fromDate.getFullYear(),
    fromDate.getMonth() + 1,
    fromDate.getDate(),
  );
  const currentLunarYear = todaySolar.getLunar().getYear();

  for (let offset = -1; offset <= 2; offset++) {
    const candidate = lunarToSolarSafe(
      currentLunarYear + offset,
      lunarMonth,
      lunarDay,
    );
    if (candidate && candidate >= fromDate) return candidate;
  }
  return null;
}

function prevSolarForLunar(
  lunarMonth: number,
  lunarDay: number,
  beforeDate: Date,
): Date | null {
  const todaySolar = Solar.fromYmd(
    beforeDate.getFullYear(),
    beforeDate.getMonth() + 1,
    beforeDate.getDate(),
  );
  const currentLunarYear = todaySolar.getLunar().getYear();

  let best: Date | null = null;
  for (let offset = -1; offset <= 1; offset++) {
    const candidate = lunarToSolarSafe(
      currentLunarYear + offset,
      lunarMonth,
      lunarDay,
    );
    if (candidate && candidate < beforeDate) {
      if (!best || candidate > best) best = candidate;
    }
  }
  return best;
}

function parseSolarDateString(raw: unknown): { y: number; m: number; d: number } | null {
  const normalized = normalizeDateString(raw);
  if (!normalized) return null;
  const [y, m, d] = normalized.split("-").map(Number);
  if (!y || !m || !d) return null;
  return { y, m, d };
}

function resolvePersonLunarDeath(p: EventPersonInput): { month: number; day: number } | null {
  if (!p.is_deceased) return null;
  if (p.death_lunar_month && p.death_lunar_day) {
    return { month: Math.abs(p.death_lunar_month), day: p.death_lunar_day };
  }
  if (p.death_month && p.death_day) {
    try {
      const deathYear = p.death_year ?? new Date().getFullYear();
      const solar = Solar.fromYmd(deathYear, p.death_month, p.death_day);
      const lunar = solar.getLunar();
      return { month: Math.abs(lunar.getMonth()), day: lunar.getDay() };
    } catch {
      return null;
    }
  }
  return null;
}

function resolveCustomEventLunar(ce: CustomEventRecord): { month: number; day: number } | null {
  if (ce.lunar_month && ce.lunar_day) {
    return { month: ce.lunar_month, day: ce.lunar_day };
  }
  const parsed = parseSolarDateString(ce.event_date);
  if (!parsed) return null;
  try {
    const lunar = Solar.fromYmd(parsed.y, parsed.m, parsed.d).getLunar();
    return { month: Math.abs(lunar.getMonth()), day: lunar.getDay() };
  } catch {
    return null;
  }
}

/**
 * Computes upcoming & recent past FamilyEvents from persons and custom events.
 * - Birthdays use solar birth_month / birth_day (recurring annually).
 * - Death anniversaries (ngày giỗ) use Vietnamese lunar date of death (recurring annually).
 * - Custom clan events support solar OR Vietnamese lunar calendar, one-time OR recurring annually.
 */
export function computeEvents(
  persons: EventPersonInput[],
  customEvents: CustomEventRecord[] = [],
): FamilyEvent[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const events: FamilyEvent[] = [];

  for (const p of persons) {
    // ── Birthday (solar) ────────────────────────────────────────────
    if (p.birth_month && p.birth_day) {
      const thisYear = today.getFullYear();
      const thisYearDate = new Date(thisYear, p.birth_month - 1, p.birth_day);
      const isUpcoming = thisYearDate >= today;

      const next = isUpcoming
        ? thisYearDate
        : new Date(thisYear + 1, p.birth_month - 1, p.birth_day);

      const daysUntil = Math.round(
        (next.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
      );

      const baseEvent: FamilyEvent = {
        personId: p.id,
        personName: p.full_name,
        type: "birthday",
        nextOccurrence: next,
        daysUntil,
        eventDateLabel: `${String(p.birth_day).padStart(2, "0")}/${String(p.birth_month).padStart(2, "0")}`,
        originYear: p.birth_year || null,
        originMonth: p.birth_month,
        originDay: p.birth_day,
        isDeceased: p.is_deceased,
        calendarType: "solar",
        isRecurring: true,
      };
      events.push(baseEvent);

      if (!isUpcoming) {
        const pastDaysUntil = Math.round(
          (thisYearDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
        );
        events.push({
          ...baseEvent,
          nextOccurrence: thisYearDate,
          daysUntil: pastDaysUntil,
        });
      }
    }

    // ── Death anniversary (Vietnamese lunar) ────────────────────────
    const lunarDeath = resolvePersonLunarDeath(p);
    if (lunarDeath) {
      const next = nextSolarForLunar(lunarDeath.month, lunarDeath.day, today);
      if (next) {
        const daysUntil = Math.round(
          (next.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
        );
        const deathEvent: FamilyEvent = {
          personId: p.id,
          personName: p.full_name,
          type: "death_anniversary",
          nextOccurrence: next,
          daysUntil,
          eventDateLabel: `${String(lunarDeath.day).padStart(2, "0")}/${String(lunarDeath.month).padStart(2, "0")} ÂL`,
          originYear: (p.death_lunar_year ?? p.death_year) || null,
          originMonth: lunarDeath.month,
          originDay: lunarDeath.day,
          isDeceased: p.is_deceased,
          calendarType: "lunar",
          isRecurring: true,
          lunarMonth: lunarDeath.month,
          lunarDay: lunarDeath.day,
        };
        events.push(deathEvent);

        if (daysUntil > 0) {
          const pastDate = prevSolarForLunar(
            lunarDeath.month,
            lunarDeath.day,
            today,
          );
          if (pastDate) {
            const pastDaysUntil = Math.round(
              (pastDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
            );
            events.push({
              ...deathEvent,
              nextOccurrence: pastDate,
              daysUntil: pastDaysUntil,
            });
          }
        }
      }
    }
  }

  // ── Custom Clan Events (Lunar or Solar, One-time or Recurring) ──
  for (const ce of customEvents) {
    const calendarType: CalendarType = ce.calendar_type === "lunar" ? "lunar" : "solar";
    const isRecurring = Boolean(ce.is_recurring);
    const eventCategory: EventCategory = ce.event_category ?? "other";

    if (calendarType === "lunar" && isRecurring) {
      const lunarDate = resolveCustomEventLunar(ce);
      if (!lunarDate) continue;

      const next = nextSolarForLunar(lunarDate.month, lunarDate.day, today);
      if (!next) continue;

      const daysUntil = Math.round(
        (next.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
      );
      const baseEvent: FamilyEvent = {
        personId: ce.id,
        personName: ce.name,
        type: "custom_event",
        nextOccurrence: next,
        daysUntil,
        eventDateLabel: `${String(lunarDate.day).padStart(2, "0")}/${String(lunarDate.month).padStart(2, "0")} ÂL`,
        originYear: null,
        originMonth: lunarDate.month,
        originDay: lunarDate.day,
        isDeceased: false,
        location: ce.location,
        content: ce.content,
        calendarType: "lunar",
        isRecurring: true,
        eventCategory,
        lunarMonth: lunarDate.month,
        lunarDay: lunarDate.day,
      };
      events.push(baseEvent);

      if (daysUntil > 0) {
        const pastDate = prevSolarForLunar(
          lunarDate.month,
          lunarDate.day,
          today,
        );
        if (pastDate) {
          const pastDaysUntil = Math.round(
            (pastDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
          );
          events.push({
            ...baseEvent,
            nextOccurrence: pastDate,
            daysUntil: pastDaysUntil,
          });
        }
      }
      continue;
    }

    const parsed = parseSolarDateString(ce.event_date);
    if (!parsed) continue;

    if (calendarType === "solar" && isRecurring) {
      const thisYear = today.getFullYear();
      const thisYearDate = new Date(thisYear, parsed.m - 1, parsed.d);
      const isUpcoming = thisYearDate >= today;
      const next = isUpcoming
        ? thisYearDate
        : new Date(thisYear + 1, parsed.m - 1, parsed.d);
      const daysUntil = Math.round(
        (next.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
      );
      const baseEvent: FamilyEvent = {
        personId: ce.id,
        personName: ce.name,
        type: "custom_event",
        nextOccurrence: next,
        daysUntil,
        eventDateLabel: `${String(parsed.d).padStart(2, "0")}/${String(parsed.m).padStart(2, "0")}`,
        originYear: parsed.y,
        originMonth: parsed.m,
        originDay: parsed.d,
        isDeceased: false,
        location: ce.location,
        content: ce.content,
        calendarType: "solar",
        isRecurring: true,
        eventCategory,
      };
      events.push(baseEvent);

      if (!isUpcoming) {
        const pastDaysUntil = Math.round(
          (thisYearDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
        );
        events.push({
          ...baseEvent,
          nextOccurrence: thisYearDate,
          daysUntil: pastDaysUntil,
        });
      }
      continue;
    }

    // One-time event (solar or lunar converted to solar)
    const next = new Date(parsed.y, parsed.m - 1, parsed.d);
    const daysUntil = Math.round(
      (next.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
    );
    const lunarInfo =
      calendarType === "lunar" ? resolveCustomEventLunar(ce) : null;

    events.push({
      personId: ce.id,
      personName: ce.name,
      type: "custom_event",
      nextOccurrence: next,
      daysUntil,
      eventDateLabel:
        calendarType === "lunar" && lunarInfo
          ? `${String(lunarInfo.day).padStart(2, "0")}/${String(lunarInfo.month).padStart(2, "0")} ÂL`
          : `${String(parsed.d).padStart(2, "0")}/${String(parsed.m).padStart(2, "0")}/${parsed.y}`,
      originYear: parsed.y,
      originMonth: parsed.m,
      originDay: parsed.d,
      isDeceased: false,
      location: ce.location,
      content: ce.content,
      calendarType,
      isRecurring: false,
      eventCategory,
      lunarMonth: lunarInfo?.month ?? null,
      lunarDay: lunarInfo?.day ?? null,
    });
  }

  events.sort((a, b) => a.daysUntil - b.daysUntil);
  return events;
}

/**
 * Computes all events occurring in a specific solar calendar month (year, monthIndex0: 0..11).
 * Works for any past or future year so users can browse the clan calendar freely.
 */
export function getEventsForMonth(
  year: number,
  monthIndex0: number,
  persons: EventPersonInput[],
  customEvents: CustomEventRecord[] = [],
  includeDeceasedBirthdays = false,
): Map<string, FamilyEvent[]> {
  const map = new Map<string, FamilyEvent[]>();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const monthStart = new Date(year, monthIndex0, 1);
  const monthEnd = new Date(year, monthIndex0 + 1, 0);

  const addEvent = (date: Date, event: FamilyEvent) => {
    if (date.getFullYear() !== year || date.getMonth() !== monthIndex0) return;
    const key = formatSolarKey(date);
    const list = map.get(key) ?? [];
    list.push(event);
    map.set(key, list);
  };

  // Candidate lunar years covering this solar month
  const startLunarYear = Solar.fromYmd(
    monthStart.getFullYear(),
    monthStart.getMonth() + 1,
    monthStart.getDate(),
  )
    .getLunar()
    .getYear();
  const endLunarYear = Solar.fromYmd(
    monthEnd.getFullYear(),
    monthEnd.getMonth() + 1,
    monthEnd.getDate(),
  )
    .getLunar()
    .getYear();
  const lunarYears = Array.from(new Set([startLunarYear, endLunarYear]));

  for (const p of persons) {
    // Solar birthday
    if (
      p.birth_month === monthIndex0 + 1 &&
      p.birth_day &&
      (includeDeceasedBirthdays || !p.is_deceased)
    ) {
      const d = new Date(year, monthIndex0, p.birth_day);
      const daysUntil = Math.round(
        (d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
      );
      addEvent(d, {
        personId: p.id,
        personName: p.full_name,
        type: "birthday",
        nextOccurrence: d,
        daysUntil,
        eventDateLabel: `${String(p.birth_day).padStart(2, "0")}/${String(p.birth_month).padStart(2, "0")}`,
        originYear: p.birth_year || null,
        originMonth: p.birth_month,
        originDay: p.birth_day,
        isDeceased: p.is_deceased,
        calendarType: "solar",
        isRecurring: true,
      });
    }

    // Lunar death anniversary
    const lunarDeath = resolvePersonLunarDeath(p);
    if (lunarDeath) {
      for (const ly of lunarYears) {
        const d = lunarToSolarSafe(ly, lunarDeath.month, lunarDeath.day);
        if (d && d.getFullYear() === year && d.getMonth() === monthIndex0) {
          const daysUntil = Math.round(
            (d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
          );
          addEvent(d, {
            personId: p.id,
            personName: p.full_name,
            type: "death_anniversary",
            nextOccurrence: d,
            daysUntil,
            eventDateLabel: `${String(lunarDeath.day).padStart(2, "0")}/${String(lunarDeath.month).padStart(2, "0")} ÂL`,
            originYear: (p.death_lunar_year ?? p.death_year) || null,
            originMonth: lunarDeath.month,
            originDay: lunarDeath.day,
            isDeceased: p.is_deceased,
            calendarType: "lunar",
            isRecurring: true,
            lunarMonth: lunarDeath.month,
            lunarDay: lunarDeath.day,
          });
        }
      }
    }
  }

  for (const ce of customEvents) {
    const calendarType: CalendarType = ce.calendar_type === "lunar" ? "lunar" : "solar";
    const isRecurring = Boolean(ce.is_recurring);
    const eventCategory: EventCategory = ce.event_category ?? "other";

    if (calendarType === "lunar" && isRecurring) {
      const lunarDate = resolveCustomEventLunar(ce);
      if (!lunarDate) continue;
      for (const ly of lunarYears) {
        const d = lunarToSolarSafe(ly, lunarDate.month, lunarDate.day);
        if (d && d.getFullYear() === year && d.getMonth() === monthIndex0) {
          const daysUntil = Math.round(
            (d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
          );
          addEvent(d, {
            personId: ce.id,
            personName: ce.name,
            type: "custom_event",
            nextOccurrence: d,
            daysUntil,
            eventDateLabel: `${String(lunarDate.day).padStart(2, "0")}/${String(lunarDate.month).padStart(2, "0")} ÂL`,
            originYear: null,
            originMonth: lunarDate.month,
            originDay: lunarDate.day,
            isDeceased: false,
            location: ce.location,
            content: ce.content,
            calendarType: "lunar",
            isRecurring: true,
            eventCategory,
            lunarMonth: lunarDate.month,
            lunarDay: lunarDate.day,
          });
        }
      }
      continue;
    }

    const parsed = parseSolarDateString(ce.event_date);
    if (!parsed) continue;

    if (calendarType === "solar" && isRecurring) {
      if (parsed.m === monthIndex0 + 1) {
        const d = new Date(year, monthIndex0, parsed.d);
        const daysUntil = Math.round(
          (d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
        );
        addEvent(d, {
          personId: ce.id,
          personName: ce.name,
          type: "custom_event",
          nextOccurrence: d,
          daysUntil,
          eventDateLabel: `${String(parsed.d).padStart(2, "0")}/${String(parsed.m).padStart(2, "0")}`,
          originYear: parsed.y,
          originMonth: parsed.m,
          originDay: parsed.d,
          isDeceased: false,
          location: ce.location,
          content: ce.content,
          calendarType: "solar",
          isRecurring: true,
          eventCategory,
        });
      }
      continue;
    }

    // One-time event
    if (parsed.y === year && parsed.m === monthIndex0 + 1) {
      const d = new Date(parsed.y, parsed.m - 1, parsed.d);
      const daysUntil = Math.round(
        (d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
      );
      const lunarInfo =
        calendarType === "lunar" ? resolveCustomEventLunar(ce) : null;
      addEvent(d, {
        personId: ce.id,
        personName: ce.name,
        type: "custom_event",
        nextOccurrence: d,
        daysUntil,
        eventDateLabel:
          calendarType === "lunar" && lunarInfo
            ? `${String(lunarInfo.day).padStart(2, "0")}/${String(lunarInfo.month).padStart(2, "0")} ÂL`
            : `${String(parsed.d).padStart(2, "0")}/${String(parsed.m).padStart(2, "0")}/${parsed.y}`,
        originYear: parsed.y,
        originMonth: parsed.m,
        originDay: parsed.d,
        isDeceased: false,
        location: ce.location,
        content: ce.content,
        calendarType,
        isRecurring: false,
        eventCategory,
        lunarMonth: lunarInfo?.month ?? null,
        lunarDay: lunarInfo?.day ?? null,
      });
    }
  }

  return map;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function formatIcsDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}${m}${d}`;
}

/**
 * Generates an RFC 5545 iCalendar (.ics) string for upcoming family events
 * so members can import lunar giỗ chạp & memorials into Google/Apple Calendar.
 */
export function buildEventsIcs(
  events: FamilyEvent[],
  calendarName = "Lịch Gia Phả",
): string {
  const nowStamp = new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//My Family Tree//Vietnamese Lunar Clan Calendar//VI",
    "CALSCALE:GREGORIAN",
    `X-WR-CALNAME:${escapeIcsText(calendarName)}`,
  ];

  events.forEach((ev, idx) => {
    const start = ev.nextOccurrence;
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
    const prefix =
      ev.type === "birthday"
        ? "Sinh nhật "
        : ev.type === "death_anniversary"
          ? "Ngày giỗ "
          : "";
    const summary = `${prefix}${ev.personName}${ev.calendarType === "lunar" ? ` (${ev.eventDateLabel})` : ""}`;
    const descParts: string[] = [];
    if (ev.calendarType === "lunar") {
      descParts.push(`Lịch Âm Việt Nam: ${ev.eventDateLabel}${ev.isRecurring ? " (Hằng năm)" : ""}`);
    }
    if (ev.content) descParts.push(ev.content);

    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${ev.type}-${ev.personId ?? idx}-${formatIcsDate(start)}@family-tree`);
    lines.push(`DTSTAMP:${nowStamp}`);
    lines.push(`DTSTART;VALUE=DATE:${formatIcsDate(start)}`);
    lines.push(`DTEND;VALUE=DATE:${formatIcsDate(end)}`);
    lines.push(`SUMMARY:${escapeIcsText(summary)}`);
    if (ev.location) lines.push(`LOCATION:${escapeIcsText(ev.location)}`);
    if (descParts.length > 0) {
      lines.push(`DESCRIPTION:${escapeIcsText(descParts.join(" — "))}`);
    }
    lines.push("END:VEVENT");
  });

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}
