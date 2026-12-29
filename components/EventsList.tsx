"use client";

import FamilyCalendar from "@/components/FamilyCalendar";
import CustomEventModal from "@/components/modal/CustomEventModal";
import { useMemberListView } from "@/context/MemberListContext";
import { getZodiacSign } from "@/utils/dateHelpers";
import {
  buildEventsIcs,
  computeEvents,
  CustomEventRecord,
  EVENT_CATEGORY_LABELS,
  EventPersonInput,
  FamilyEvent,
  solarToVietnameseLunar,
} from "@/utils/eventHelpers";
import { motion } from "framer-motion";
import {
  AlignLeft,
  Cake,
  CalendarDays,
  Clock,
  Download,
  Flower2,
  List,
  MapPin,
  Plus,
  Repeat,
  Star,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

interface EventsListProps {
  treeId: string;
  canEdit: boolean;
  persons: EventPersonInput[];
  customEvents?: CustomEventRecord[];
}

const DAY_LABELS: Record<string, string> = {
  "-1": "Hôm qua",
  "0": "Hôm nay",
  "1": "Ngày mai",
};

function daysUntilLabel(days: number): string {
  if (days.toString() in DAY_LABELS) return DAY_LABELS[days.toString()];
  if (days < 0) {
    const abs = Math.abs(days);
    if (abs <= 30) return `${abs} ngày trước`;
    if (abs <= 60) return `${Math.ceil(abs / 7)} tuần trước`;
    return `${Math.ceil(abs / 30)} tháng trước`;
  }
  if (days <= 30) return `${days} ngày nữa`;
  if (days <= 60) return `${Math.ceil(days / 7)} tuần nữa`;
  return `${Math.ceil(days / 30)} tháng nữa`;
}

function EventCard({
  event,
  index,
  onSelectEvent,
}: {
  event: FamilyEvent;
  index: number;
  onSelectEvent: (e: FamilyEvent) => void;
}) {
  const isBirthday = event.type === "birthday";
  const isCustom = event.type === "custom_event";
  const isGio =
    event.type === "death_anniversary" ||
    (isCustom && event.eventCategory === "gio_chap");
  const isToday = event.daysUntil === 0;
  const isPast = event.daysUntil < 0;
  const isSoon = event.daysUntil > 0 && event.daysUntil <= 7;

  const yearsInfo = (() => {
    if (!event.originYear) return null;
    const now = new Date().getFullYear();
    const diff = now - event.originYear;
    if (diff <= 0) return null;
    if (isBirthday) return `${diff} tuổi`;
    if (event.type === "death_anniversary") return `${diff} năm`;
    return null;
  })();

  const dateLabel = (() => {
    const weekdays = [
      "Chủ nhật",
      "Thứ Hai",
      "Thứ Ba",
      "Thứ Tư",
      "Thứ Năm",
      "Thứ Sáu",
      "Thứ Bảy",
    ];
    const d = event.nextOccurrence;
    const dayOfWeek = weekdays[d.getDay()];
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();

    let label = `${dayOfWeek}, ${day}/${month}/${year}`;
    if (event.calendarType === "lunar") {
      label += ` (${event.eventDateLabel})`;
    }
    return label;
  })();

  const categoryBadge =
    isCustom && event.eventCategory
      ? EVENT_CATEGORY_LABELS[event.eventCategory]
      : event.type === "death_anniversary"
        ? "Ngày giỗ"
        : null;

  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: Math.min(index * 0.03, 0.25) }}
      onClick={() => onSelectEvent(event)}
      className={`w-full text-left flex items-start gap-3 sm:gap-4 p-3.5 sm:p-4 rounded-2xl border transition-all cursor-pointer active:scale-[0.99] hover:shadow-sm group ${
        isToday
          ? "bg-amber-50 border-amber-300 shadow-xs"
          : isPast
            ? "bg-stone-50 border-stone-200/70"
            : "bg-surface border-border hover:border-amber-300"
      }`}
    >
      <div
        className={`shrink-0 size-10 sm:size-11 flex items-center justify-center rounded-xl ${
          isToday
            ? "bg-amber-100 text-amber-700"
            : isPast
              ? "bg-stone-100 text-stone-400"
              : isGio
                ? "bg-red-50 text-error"
                : isBirthday
                  ? "bg-primary-soft text-primary"
                  : "bg-amber-50 text-amber-700"
        }`}
      >
        {isBirthday ? (
          <Cake className="size-5" aria-hidden="true" />
        ) : isGio ? (
          <Flower2 className="size-5" aria-hidden="true" />
        ) : (
          <Star className="size-5" aria-hidden="true" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <p
            className={`font-semibold text-sm sm:text-base transition-colors ${
              isPast
                ? "text-stone-500"
                : "text-stone-900 group-hover:text-primary"
            }`}
          >
            {event.type === "death_anniversary"
              ? `Giỗ ${event.personName}`
              : event.type === "birthday"
                ? `Sinh nhật ${event.personName}`
                : event.personName}
          </p>

          {categoryBadge && (
            <span
              className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                isGio
                  ? "bg-red-50 text-error border border-red-200"
                  : "bg-amber-50 text-amber-800 border border-amber-200"
              }`}
            >
              {categoryBadge}
            </span>
          )}

          {isBirthday &&
            event.originDay &&
            event.originMonth &&
            getZodiacSign(event.originDay, event.originMonth) && (
              <span className="shrink-0 text-[10px] font-sans font-bold text-primary bg-primary-soft border border-emerald-200 rounded-md px-1.5 py-0.5 whitespace-nowrap">
                {getZodiacSign(event.originDay, event.originMonth)}
              </span>
            )}

          <span
            className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold leading-tight whitespace-nowrap ${
              isToday
                ? "bg-amber-600 text-white"
                : isPast
                  ? "bg-stone-200 text-stone-600"
                  : isSoon
                    ? "bg-red-100 text-error"
                    : "bg-stone-100 text-stone-600"
            }`}
          >
            {!isToday && <Clock className="size-2.5" aria-hidden="true" />}
            {daysUntilLabel(event.daysUntil)}
          </span>
        </div>

        <div className="flex flex-col gap-0.5 mt-1">
          <p className="text-xs sm:text-sm text-stone-600 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 leading-snug">
            <CalendarDays className="size-3.5 shrink-0 text-amber-700" aria-hidden="true" />
            <span className="font-medium">{dateLabel}</span>
            {yearsInfo && <span className="text-stone-400">· {yearsInfo}</span>}
            {event.isRecurring && (
              <span className="inline-flex items-center gap-0.5 text-xs text-primary font-medium">
                · <Repeat className="size-3" aria-hidden="true" /> Hằng năm
              </span>
            )}
          </p>

          {event.location && (
            <p className="text-xs sm:text-sm text-stone-500 flex items-center gap-1.5 leading-snug">
              <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{event.location}</span>
            </p>
          )}
          {event.content && (
            <p className="text-xs sm:text-sm text-stone-500 flex items-start gap-1.5 leading-snug mt-0.5">
              <AlignLeft className="size-3.5 shrink-0 mt-0.5" aria-hidden="true" />
              <span className="line-clamp-2">{event.content}</span>
            </p>
          )}
        </div>
      </div>
    </motion.button>
  );
}

export default function EventsList({
  treeId,
  canEdit,
  persons,
  customEvents = [],
}: EventsListProps) {
  const router = useRouter();
  const { setMemberModalId } = useMemberListView();

  const [displayMode, setDisplayMode] = useState<"calendar" | "list">("calendar");
  const [filter, setFilter] = useState<
    "all" | "death_anniversary" | "custom_event" | "birthday" | "past"
  >("all");
  const [showCount, setShowCount] = useState(20);
  const [showDeceasedBirthdays, setShowDeceasedBirthdays] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomEvent, setEditingCustomEvent] =
    useState<CustomEventRecord | null>(null);
  const [modalInitialDate, setModalInitialDate] = useState<Date | null>(null);

  const handleSelectEvent = (event: FamilyEvent) => {
    if (event.type === "custom_event") {
      if (!canEdit) return;
      const rawEvent = customEvents.find((ce) => ce.id === event.personId);
      if (rawEvent) {
        setEditingCustomEvent(rawEvent);
        setModalInitialDate(null);
        setIsModalOpen(true);
      }
    } else if (event.personId) {
      setMemberModalId(event.personId);
    }
  };

  const handleOpenCreateModal = (forDate?: Date) => {
    if (!canEdit) return;
    setEditingCustomEvent(null);
    setModalInitialDate(forDate ?? null);
    setIsModalOpen(true);
  };

  const handleModalSuccess = () => {
    router.refresh();
  };

  const [todayDate] = useState(() => {
    const today = new Date();
    const weekdays = [
      "Chủ nhật",
      "Thứ Hai",
      "Thứ Ba",
      "Thứ Tư",
      "Thứ Năm",
      "Thứ Sáu",
      "Thứ Bảy",
    ];
    const solarStr = `${weekdays[today.getDay()]}, ${String(today.getDate()).padStart(2, "0")}/${String(today.getMonth() + 1).padStart(2, "0")}/${today.getFullYear()}`;
    const lunarInfo = solarToVietnameseLunar(today);
    return {
      solar: solarStr,
      lunarFull: lunarInfo.fullLabel,
      lunarShort: lunarInfo.shortLabel,
    };
  });

  const allEvents = useMemo(
    () => computeEvents(persons, customEvents),
    [persons, customEvents],
  );

  const upcomingEvents = useMemo(
    () =>
      allEvents.filter(
        (e) =>
          e.daysUntil >= 0 &&
          e.daysUntil <= 365 &&
          (showDeceasedBirthdays || !(e.type === "birthday" && e.isDeceased)),
      ),
    [allEvents, showDeceasedBirthdays],
  );

  const filtered = useMemo(() => {
    let result = allEvents;
    if (filter === "past") {
      return result
        .filter((e) => e.daysUntil < 0 && e.daysUntil >= -365)
        .sort((a, b) => b.daysUntil - a.daysUntil);
    }
    if (filter === "death_anniversary") {
      result = result.filter(
        (e) =>
          e.type === "death_anniversary" ||
          (e.type === "custom_event" && e.eventCategory === "gio_chap"),
      );
    } else if (filter !== "all") {
      result = result.filter((e) => e.type === filter);
    }
    if (!showDeceasedBirthdays) {
      result = result.filter((e) => !(e.type === "birthday" && e.isDeceased));
    }
    return result.filter((e) => e.daysUntil >= 0 && e.daysUntil <= 365);
  }, [allEvents, filter, showDeceasedBirthdays]);

  const visible = filtered.slice(0, showCount);

  const todayCount = upcomingEvents.filter((e) => e.daysUntil === 0).length;
  const soonCount = upcomingEvents.filter(
    (e) => e.daysUntil > 0 && e.daysUntil <= 14,
  ).length;

  const handleExportIcs = () => {
    const ics = buildEventsIcs(upcomingEvents, "Lịch Gia Phả (Âm & Dương)");
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lich-gia-pha-${new Date().getFullYear()}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Compact Today Banner (Vietnamese Solar + Lunar) */}
      <section className="rounded-3xl border border-border bg-primary-dark p-4 sm:p-6 text-white shadow-soft">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              Lịch Âm Dương Dòng Họ
            </p>
            <h1
              tabIndex={-1}
              data-collection-focus
              className="mt-1 font-serif text-xl sm:text-2xl font-bold leading-snug text-white"
            >
              {todayDate.solar}
            </h1>
            <p className="mt-1 text-sm text-white/90">
              Âm lịch:{" "}
              <strong className="text-amber-200">{todayDate.lunarFull}</strong>{" "}
              <span className="text-white/75">({todayDate.lunarShort})</span>
            </p>

            {(todayCount > 0 || soonCount > 0) && (
              <p className="mt-2 inline-flex flex-wrap items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-amber-100">
                {todayCount > 0 && <span>{todayCount} sự kiện hôm nay</span>}
                {todayCount > 0 && soonCount > 0 && <span>·</span>}
                {soonCount > 0 && <span>{soonCount} sự kiện trong 14 ngày tới</span>}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportIcs}
              aria-label="Xuất lịch .ics"
              title="Xuất file lịch .ics (Google / Apple Calendar)"
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-white/20 transition-colors"
            >
              <Download className="size-4" aria-hidden="true" />
              <span>Xuất .ics</span>
            </button>
            {canEdit ? (
              <button
                type="button"
                onClick={() => handleOpenCreateModal()}
                className="inline-flex min-h-11 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs sm:text-sm font-bold text-stone-950 hover:bg-amber-300 transition-colors"
              >
                <Plus className="size-4" strokeWidth={2.5} aria-hidden="true" />
                <span>Thêm sự kiện</span>
              </button>
            ) : (
              <span className="rounded-xl bg-white/10 px-3 py-2 text-xs font-medium text-white/80">
                Chỉ xem
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Mode Switcher: Calendar vs List */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Chế độ xem lịch sự kiện"
          className="inline-flex rounded-full border border-border bg-surface p-1 shadow-xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={displayMode === "calendar"}
            onClick={() => setDisplayMode("calendar")}
            className={`flex min-h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors ${
              displayMode === "calendar"
                ? "bg-primary text-white"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            <CalendarDays className="size-4" aria-hidden="true" />
            Lịch tháng
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={displayMode === "list"}
            onClick={() => setDisplayMode("list")}
            className={`flex min-h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors ${
              displayMode === "list"
                ? "bg-primary text-white"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            <List className="size-4" aria-hidden="true" />
            Danh sách ({upcomingEvents.length})
          </button>
        </div>

        <label className="flex min-h-10 items-center gap-2 text-xs font-medium text-stone-600 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showDeceasedBirthdays}
            onChange={(e) => setShowDeceasedBirthdays(e.target.checked)}
            className="rounded text-primary focus:ring-primary size-4 cursor-pointer"
          />
          <span>Hiện sinh nhật người đã mất</span>
        </label>
      </div>

      {displayMode === "calendar" ? (
        <FamilyCalendar
          persons={persons}
          customEvents={customEvents}
          showDeceasedBirthdays={showDeceasedBirthdays}
          onSelectEvent={handleSelectEvent}
          onCreateEventForDate={(d) => handleOpenCreateModal(d)}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: "all", label: "Tất cả" },
                { key: "death_anniversary", label: "Giỗ chạp" },
                { key: "custom_event", label: "Kỷ niệm / Họp họ" },
                { key: "birthday", label: "Sinh nhật" },
                { key: "past", label: "Đã qua" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setFilter(tab.key);
                  setShowCount(20);
                }}
                className={`min-h-10 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors ${
                  filter === tab.key
                    ? filter === "past"
                      ? "bg-stone-700 text-white"
                      : "bg-primary text-white"
                    : "bg-surface text-stone-600 border border-border hover:border-amber-300 hover:text-primary"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <div className="text-center py-12 rounded-3xl border border-dashed border-border bg-surface text-stone-500">
              <CalendarDays className="size-10 mx-auto mb-3 text-stone-300" />
              <p className="font-semibold text-stone-700">
                Chưa có sự kiện nào phù hợp
              </p>
              <p className="text-xs text-stone-500 mt-1">
                Thêm ngày giỗ chạp, lễ kỷ niệm dòng họ theo lịch Âm Việt Nam hoặc cập nhật ngày sinh/mất của thành viên.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {visible.map((event, idx) => (
                <EventCard
                  key={`${event.personId}-${event.type}-${event.daysUntil}-${idx}`}
                  event={event}
                  index={idx}
                  onSelectEvent={handleSelectEvent}
                />
              ))}

              {filtered.length > showCount && (
                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={() => setShowCount((c) => c + 20)}
                    className="min-h-11 rounded-full border border-border bg-surface px-5 py-2 text-sm font-semibold text-primary hover:bg-primary-soft transition-colors"
                  >
                    Xem thêm ({filtered.length - showCount} sự kiện)
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {isModalOpen && canEdit && (
        <CustomEventModal
          treeId={treeId}
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSuccess={handleModalSuccess}
          eventToEdit={editingCustomEvent}
          initialDate={modalInitialDate}
        />
      )}
    </div>
  );
}
