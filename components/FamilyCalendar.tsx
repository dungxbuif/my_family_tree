"use client";

import {
  CustomEventRecord,
  EVENT_CATEGORY_LABELS,
  EventPersonInput,
  FamilyEvent,
  formatSolarKey,
  getEventsForMonth,
  getVietnameseCanChiYear,
  solarToVietnameseLunar,
} from "@/utils/eventHelpers";
import {
  Cake,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Flower2,
  MapPin,
  Plus,
  Repeat,
  Star,
} from "lucide-react";
import { useMemo, useState } from "react";

const WEEKDAY_HEADERS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"] as const;
const WEEKDAY_FULL = [
  "Chủ nhật",
  "Thứ Hai",
  "Thứ Ba",
  "Thứ Tư",
  "Thứ Năm",
  "Thứ Sáu",
  "Thứ Bảy",
] as const;

interface FamilyCalendarProps {
  persons: EventPersonInput[];
  customEvents: CustomEventRecord[];
  showDeceasedBirthdays: boolean;
  onSelectEvent: (event: FamilyEvent) => void;
  onCreateEventForDate: (date: Date) => void;
}

function isGioEvent(event: FamilyEvent): boolean {
  return (
    event.type === "death_anniversary" ||
    (event.type === "custom_event" && event.eventCategory === "gio_chap")
  );
}

export default function FamilyCalendar({
  persons,
  customEvents,
  showDeceasedBirthdays,
  onSelectEvent,
  onCreateEventForDate,
}: FamilyCalendarProps) {
  const [today] = useState(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  });

  const [viewYear, setViewYear] = useState(() => today.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => today.getMonth()); // 0..11
  const [selectedDate, setSelectedDate] = useState<Date>(() => today);

  const todayKey = formatSolarKey(today);
  const selectedKey = formatSolarKey(selectedDate);

  const monthEventsMap = useMemo(
    () =>
      getEventsForMonth(
        viewYear,
        viewMonth,
        persons,
        customEvents,
        showDeceasedBirthdays,
      ),
    [viewYear, viewMonth, persons, customEvents, showDeceasedBirthdays],
  );

  // Build 6-week or 5-week Monday-first grid
  const { cells, lunarHeaderSummary } = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const lastDay = new Date(viewYear, viewMonth + 1, 0);
    // Convert JS getDay() (0=Sun..6=Sat) to Monday-first offset (0=Mon..6=Sun)
    const startOffset = (firstDay.getDay() + 6) % 7;
    const totalDays = lastDay.getDate();
    const totalCells = Math.ceil((startOffset + totalDays) / 7) * 7;

    const list: Array<{
      date: Date;
      key: string;
      inCurrentMonth: boolean;
      lunar: ReturnType<typeof solarToVietnameseLunar>;
    }> = [];

    for (let i = 0; i < totalCells; i++) {
      const date = new Date(viewYear, viewMonth, 1 - startOffset + i);
      list.push({
        date,
        key: formatSolarKey(date),
        inCurrentMonth: date.getMonth() === viewMonth,
        lunar: solarToVietnameseLunar(date),
      });
    }

    const firstLunar = solarToVietnameseLunar(firstDay);
    const lastLunar = solarToVietnameseLunar(lastDay);
    const formatCompactLunarMonth = (m: number, leap: boolean) =>
      `${m === 1 ? "Giêng" : m === 12 ? "Chạp" : m}${leap ? "N" : ""}`;
    const monthRange =
      firstLunar.month === lastLunar.month && firstLunar.isLeap === lastLunar.isLeap
        ? `Thg ${formatCompactLunarMonth(firstLunar.month, firstLunar.isLeap)}`
        : `Thg ${formatCompactLunarMonth(firstLunar.month, firstLunar.isLeap)}–${formatCompactLunarMonth(lastLunar.month, lastLunar.isLeap)}`;
    const yearLabel =
      firstLunar.year === lastLunar.year
        ? getVietnameseCanChiYear(firstLunar.year)
        : `${getVietnameseCanChiYear(firstLunar.year)} / ${getVietnameseCanChiYear(lastLunar.year)}`;

    return {
      cells: list,
      lunarHeaderSummary: `${monthRange} ÂL · ${yearLabel}`,
    };
  }, [viewYear, viewMonth]);

  const selectedLunar = useMemo(
    () => solarToVietnameseLunar(selectedDate),
    [selectedDate],
  );

  const selectedDayEvents = useMemo(() => {
    if (
      selectedDate.getFullYear() === viewYear &&
      selectedDate.getMonth() === viewMonth
    ) {
      return monthEventsMap.get(selectedKey) ?? [];
    }
    const otherMap = getEventsForMonth(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      persons,
      customEvents,
      showDeceasedBirthdays,
    );
    return otherMap.get(selectedKey) ?? [];
  }, [
    selectedDate,
    selectedKey,
    viewYear,
    viewMonth,
    monthEventsMap,
    persons,
    customEvents,
    showDeceasedBirthdays,
  ]);

  const allMonthEvents = useMemo(() => {
    const items: FamilyEvent[] = [];
    monthEventsMap.forEach((evs) => items.push(...evs));
    items.sort((a, b) => a.nextOccurrence.getTime() - b.nextOccurrence.getTime());
    return items;
  }, [monthEventsMap]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    setSelectedDate(today);
  };

  const renderEventRow = (ev: FamilyEvent, idx: number, showSolarDate = false) => {
    const isGio = isGioEvent(ev);
    const isBirthday = ev.type === "birthday";
    const categoryLabel =
      ev.type === "death_anniversary"
        ? "Ngày giỗ"
        : ev.type === "birthday"
          ? "Sinh nhật"
          : ev.eventCategory
            ? EVENT_CATEGORY_LABELS[ev.eventCategory]
            : "Sự kiện";

    return (
      <button
        key={`${ev.type}-${ev.personId}-${idx}`}
        type="button"
        onClick={() => onSelectEvent(ev)}
        className="w-full text-left flex items-start gap-3 rounded-2xl border border-border bg-surface p-3 shadow-xs transition-colors hover:border-amber-300"
      >
        <div
          className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
            isGio
              ? "bg-red-50 text-error"
              : isBirthday
                ? "bg-primary-soft text-primary"
                : "bg-amber-50 text-amber-700"
          }`}
        >
          {isGio ? (
            <Flower2 className="size-5" aria-hidden="true" />
          ) : isBirthday ? (
            <Cake className="size-5" aria-hidden="true" />
          ) : (
            <Star className="size-5" aria-hidden="true" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-sm text-stone-900">
              {ev.type === "death_anniversary"
                ? `Giỗ ${ev.personName}`
                : ev.type === "birthday"
                  ? `Sinh nhật ${ev.personName}`
                  : ev.personName}
            </span>
            <span
              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                isGio
                  ? "bg-red-50 text-error border border-red-200"
                  : isBirthday
                    ? "bg-primary-soft text-primary border border-emerald-200"
                    : "bg-amber-50 text-amber-800 border border-amber-200"
              }`}
            >
              {categoryLabel}
            </span>
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-stone-500">
            {showSolarDate && (
              <span className="font-medium text-stone-700">
                {String(ev.nextOccurrence.getDate()).padStart(2, "0")}/
                {String(ev.nextOccurrence.getMonth() + 1).padStart(2, "0")}/
                {ev.nextOccurrence.getFullYear()}
              </span>
            )}
            {ev.calendarType === "lunar" && (
              <span className="font-semibold text-amber-800">
                {ev.eventDateLabel}
              </span>
            )}
            {ev.isRecurring && (
              <span className="inline-flex items-center gap-0.5 text-stone-500">
                <Repeat className="size-3" aria-hidden="true" />
                Hằng năm
              </span>
            )}
          </div>

          {ev.location && (
            <p className="mt-1 flex items-center gap-1 text-xs text-stone-500 truncate">
              <MapPin className="size-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{ev.location}</span>
            </p>
          )}
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-4">
      {/* Calendar Card */}
      <section className="overflow-hidden rounded-3xl border border-border bg-surface shadow-soft">
        {/* Month Navigation Header */}
        <div className="flex items-center justify-between gap-2 border-b border-border bg-neutral px-3 py-3 sm:px-5 sm:py-4">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="Tháng trước"
              className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-border bg-surface text-stone-700 hover:bg-primary-soft hover:text-primary transition-colors"
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Tháng sau"
              className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-border bg-surface text-stone-700 hover:bg-primary-soft hover:text-primary transition-colors"
            >
              <ChevronRight className="size-5" />
            </button>
          </div>

          <div className="min-w-0 flex-1 text-center">
            <h2 className="font-serif text-lg sm:text-xl font-bold text-primary leading-tight">
              Tháng {viewMonth + 1} / {viewYear}
            </h2>
            <p className="mt-0.5 truncate text-[11px] sm:text-xs font-medium text-amber-800">
              {lunarHeaderSummary}
            </p>
          </div>

          <button
            type="button"
            onClick={goToday}
            className="min-h-11 shrink-0 rounded-full border border-border bg-surface px-3 text-xs font-semibold text-primary hover:bg-primary-soft transition-colors"
          >
            Hôm nay
          </button>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 border-b border-border/70 bg-stone-50/70">
          {WEEKDAY_HEADERS.map((wd, idx) => (
            <div
              key={wd}
              className={`py-2 text-center text-[11px] font-bold uppercase tracking-wider ${
                idx === 6 ? "text-error" : "text-stone-500"
              }`}
            >
              {wd}
            </div>
          ))}
        </div>

        {/* Month Grid */}
        <div className="grid grid-cols-7 gap-px bg-border/60">
          {cells.map(({ date, key, inCurrentMonth, lunar }) => {
            const dayEvents = inCurrentMonth ? monthEventsMap.get(key) ?? [] : [];
            const isToday = key === todayKey;
            const isSelected = key === selectedKey;
            const isLunarSpecial = lunar.day === 1 || lunar.day === 15;
            const isSunday = date.getDay() === 0;

            const hasGio = dayEvents.some(isGioEvent);
            const hasCustom = dayEvents.some(
              (ev) => ev.type === "custom_event" && ev.eventCategory !== "gio_chap",
            );
            const hasBirthday = dayEvents.some((ev) => ev.type === "birthday");

            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setSelectedDate(date);
                  if (!inCurrentMonth) {
                    setViewYear(date.getFullYear());
                    setViewMonth(date.getMonth());
                  }
                }}
                aria-label={`Ngày ${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}, âm lịch ${lunar.shortLabel}${dayEvents.length > 0 ? `, có ${dayEvents.length} sự kiện` : ""}`}
                className={`relative flex min-h-[56px] sm:min-h-[76px] flex-col items-center justify-between px-1 py-1.5 sm:p-2 transition-colors ${
                  isSelected
                    ? "bg-primary text-white"
                    : isToday
                      ? "bg-amber-50 text-stone-900"
                      : inCurrentMonth
                        ? "bg-surface text-stone-800 hover:bg-neutral"
                        : "bg-stone-50 text-stone-400"
                }`}
              >
                <span
                  className={`text-sm sm:text-base font-bold leading-none ${
                    isSelected
                      ? "text-white"
                      : isToday
                        ? "text-primary"
                        : !inCurrentMonth
                          ? "text-stone-400"
                          : isSunday
                            ? "text-error"
                            : "text-stone-800"
                  }`}
                >
                  {date.getDate()}
                </span>

                <span
                  className={`text-[10px] sm:text-[11px] leading-none font-medium ${
                    isSelected
                      ? "text-amber-200"
                      : !inCurrentMonth
                        ? "text-stone-400"
                        : isLunarSpecial
                          ? "text-error font-bold"
                          : "text-stone-500"
                  }`}
                >
                  {lunar.cellLabel}
                </span>

                {/* Event Dots */}
                <span className="flex h-2 items-center justify-center gap-1">
                  {hasGio && (
                    <span
                      className={`size-1.5 rounded-full ${
                        isSelected ? "bg-amber-300" : "bg-error"
                      }`}
                    />
                  )}
                  {hasCustom && (
                    <span
                      className={`size-1.5 rounded-full ${
                        isSelected ? "bg-white" : "bg-amber-500"
                      }`}
                    />
                  )}
                  {hasBirthday && (
                    <span
                      className={`size-1.5 rounded-full ${
                        isSelected ? "bg-emerald-200" : "bg-primary"
                      }`}
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 border-t border-border bg-neutral px-3 py-2.5 text-[11px] font-medium text-stone-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-error" />
            Giỗ chạp
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-amber-500" />
            Kỷ niệm / Họp họ
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-primary" />
            Sinh nhật
          </span>
          <span className="inline-flex items-center gap-1 text-error font-semibold">
            1 / 15 ÂL: Mùng 1 &amp; Rằm
          </span>
        </div>
      </section>

      {/* Selected Day Panel */}
      <section className="rounded-3xl border border-border bg-surface p-4 sm:p-5 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/70">
          <div className="min-w-0">
            <p className="text-sm sm:text-base font-bold text-primary">
              {WEEKDAY_FULL[selectedDate.getDay()]},{" "}
              {String(selectedDate.getDate()).padStart(2, "0")}/
              {String(selectedDate.getMonth() + 1).padStart(2, "0")}/
              {selectedDate.getFullYear()}
            </p>
            <p className="mt-0.5 text-xs sm:text-sm font-medium text-amber-800">
              Âm lịch: {selectedLunar.fullLabel} ({selectedLunar.shortLabel})
            </p>
          </div>
          <button
            type="button"
            onClick={() => onCreateEventForDate(selectedDate)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 transition-colors"
          >
            <Plus className="size-4" aria-hidden="true" />
            Thêm ngày này
          </button>
        </div>

        <div className="mt-3 space-y-2.5">
          {selectedDayEvents.length > 0 ? (
            selectedDayEvents.map((ev, idx) => renderEventRow(ev, idx, false))
          ) : (
            <p className="py-3 text-center text-xs sm:text-sm text-stone-500">
              Không có ngày giỗ, kỷ niệm hay sinh nhật nào trong ngày này.
            </p>
          )}
        </div>
      </section>

      {/* Monthly Overview List */}
      <section className="rounded-3xl border border-border bg-surface p-4 sm:p-5 shadow-soft">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="flex items-center gap-2 font-serif text-base sm:text-lg font-bold text-primary">
            <CalendarDays className="size-5 text-amber-700" aria-hidden="true" />
            Sự kiện trong tháng {viewMonth + 1}/{viewYear}
          </h3>
          <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary">
            {allMonthEvents.length}
          </span>
        </div>

        {allMonthEvents.length > 0 ? (
          <div className="space-y-2.5">
            {allMonthEvents.map((ev, idx) => renderEventRow(ev, idx, true))}
          </div>
        ) : (
          <p className="py-4 text-center text-xs sm:text-sm text-stone-500">
            Tháng {viewMonth + 1}/{viewYear} chưa có sự kiện nào được ghi nhận.
          </p>
        )}
      </section>
    </div>
  );
}
