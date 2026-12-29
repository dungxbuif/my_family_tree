"use client";

import { saveCustomEvent, deleteCustomEvent } from "@/app/actions/data";
import { useCollectionDialog } from "@/hooks/useCollectionDialog";
import {
  useStaleTreeDraft,
  useUnsavedNavigation,
} from "@/hooks/useUnsavedNavigation";
import {
  CalendarType,
  CustomEventRecord,
  EVENT_CATEGORY_LABELS,
  EventCategory,
  formatSolarKey,
  formatVietnameseLunarDayName,
  lunarToSolarSafe,
  nextSolarForLunar,
  normalizeDateString,
  solarToVietnameseLunar,
  VIETNAMESE_LUNAR_MONTHS,
} from "@/utils/eventHelpers";
import { AnimatePresence, motion, Variants } from "framer-motion";
import {
  AlertCircle,
  AlignLeft,
  Calendar as CalendarIcon,
  Loader2,
  MapPin,
  Moon,
  Repeat,
  Sun,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

interface CustomEventModalProps {
  treeId: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  eventToEdit?: CustomEventRecord | null;
  initialDate?: Date | null;
}

const CATEGORIES: Array<{ id: EventCategory; label: string }> = [
  { id: "gio_chap", label: "Giỗ chạp / Tảo mộ" },
  { id: "ky_niem", label: "Kỷ niệm dòng họ" },
  { id: "hop_ho", label: "Họp họ" },
  { id: "le_tet", label: "Lễ Tết" },
  { id: "other", label: "Khác" },
];

export default function CustomEventModal({
  treeId,
  isOpen,
  onClose,
  onSuccess,
  eventToEdit,
  initialDate,
}: CustomEventModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editId, setEditId] = useState(eventToEdit?.id);
  const [name, setName] = useState(eventToEdit?.name || "");
  const [eventCategory, setEventCategory] = useState<EventCategory>(
    eventToEdit?.event_category ?? "gio_chap",
  );
  const [dateMode, setDateMode] = useState<CalendarType>(
    eventToEdit?.calendar_type === "lunar" ? "lunar" : "solar",
  );
  const [isRecurring, setIsRecurring] = useState(
    Boolean(eventToEdit?.is_recurring),
  );
  const [eventDate, setEventDate] = useState(eventToEdit?.event_date || "");
  const [location, setLocation] = useState(eventToEdit?.location || "");
  const [content, setContent] = useState(eventToEdit?.content || "");

  const [lunarDay, setLunarDay] = useState<number>(15);
  const [lunarMonth, setLunarMonth] = useState<number>(1);
  const [lunarYear, setLunarYear] = useState<number>(() =>
    new Date().getFullYear(),
  );

  const [dirty, setDirty] = useState(false);
  const stale = useStaleTreeDraft();
  useUnsavedNavigation(isOpen && dirty, "Hủy các thay đổi chưa lưu?");
  const close = () => {
    if (
      !stale &&
      !loading &&
      (!dirty || window.confirm("Hủy các thay đổi chưa lưu?"))
    ) {
      onClose();
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    /* eslint-disable react-hooks/set-state-in-effect -- Hydrate modal draft when opening */
    if (eventToEdit) {
      const normalizedSolar = normalizeDateString(eventToEdit.event_date);
      const calType: CalendarType =
        eventToEdit.calendar_type === "lunar" ? "lunar" : "solar";
      setEditId(eventToEdit.id);
      setName(eventToEdit.name);
      setEventCategory(eventToEdit.event_category ?? "other");
      setDateMode(calType);
      setIsRecurring(Boolean(eventToEdit.is_recurring));
      setEventDate(normalizedSolar);
      setLocation(eventToEdit.location || "");
      setContent(eventToEdit.content || "");

      const refDate = normalizedSolar
        ? new Date(`${normalizedSolar}T00:00:00`)
        : new Date();
      const refLunar = solarToVietnameseLunar(
        Number.isNaN(refDate.getTime()) ? new Date() : refDate,
      );
      setLunarDay(eventToEdit.lunar_day ?? refLunar.day);
      setLunarMonth(eventToEdit.lunar_month ?? refLunar.month);
      setLunarYear(refLunar.year);
    } else {
      const baseDate = initialDate ?? new Date();
      const baseLunar = solarToVietnameseLunar(baseDate);
      setEditId(undefined);
      setName("");
      setEventCategory("gio_chap");
      setDateMode("lunar");
      setIsRecurring(true);
      setEventDate(formatSolarKey(baseDate));
      setLunarDay(baseLunar.day);
      setLunarMonth(baseLunar.month);
      setLunarYear(baseLunar.year);
      setLocation("");
      setContent("");
    }
    setDirty(false);
    setError(null);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [isOpen, eventToEdit, initialDate]);

  const resolvedLunarSolarDate = useMemo(() => {
    if (dateMode !== "lunar") return null;
    if (isRecurring) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return nextSolarForLunar(lunarMonth, lunarDay, today);
    }
    return lunarToSolarSafe(lunarYear, lunarMonth, lunarDay);
  }, [dateMode, isRecurring, lunarDay, lunarMonth, lunarYear]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    if (isOpen) {
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      let finalSolarDate = eventDate;
      if (dateMode === "lunar") {
        if (!resolvedLunarSolarDate) {
          throw new Error("Ngày âm lịch không hợp lệ. Vui lòng kiểm tra lại.");
        }
        finalSolarDate = formatSolarKey(resolvedLunarSolarDate);
      } else if (!finalSolarDate) {
        throw new Error("Vui lòng chọn ngày diễn ra sự kiện.");
      }

      const result = await saveCustomEvent(
        {
          id: editId,
          name: name.trim(),
          event_date: finalSolarDate,
          calendar_type: dateMode,
          is_recurring: isRecurring,
          lunar_month: dateMode === "lunar" ? lunarMonth : null,
          lunar_day: dateMode === "lunar" ? lunarDay : null,
          event_category: eventCategory,
          location: location.trim() || null,
          content: content.trim() || null,
        },
        treeId,
      );

      if (!result.success) throw new Error(result.error);

      if (document.documentElement.dataset.staleTreeDraft) {
        setEditId(result.id);
        return;
      }
      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error
          ? err.message
          : "Đã xảy ra lỗi khi lưu sự kiện.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!editId) return;
    if (!window.confirm("Bạn có chắc chắn muốn xoá sự kiện này?")) return;

    setLoading(true);
    setError(null);
    try {
      const result = await deleteCustomEvent(editId, treeId);
      if (result.error) throw new Error(result.error);

      if (document.documentElement.dataset.staleTreeDraft) return;
      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error
          ? err.message
          : "Đã xảy ra lỗi khi xoá sự kiện.",
      );
    } finally {
      setLoading(false);
    }
  };

  const formSectionVariants: Variants = {
    hidden: { opacity: 0, y: 10 },
    show: {
      opacity: 1,
      y: 0,
      transition: { type: "spring", stiffness: 300, damping: 24 },
    },
  };

  const dialog = useCollectionDialog(isOpen, close);
  const inputClasses =
    "min-h-11 min-w-0 bg-white text-stone-900 placeholder-stone-500 block w-full rounded-xl border border-stone-300 shadow-xs focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 focus:bg-white text-sm px-3.5 py-2.5 transition-all outline-none!";

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-100 flex items-end justify-center sm:items-center sm:p-6 bg-primary-dark/40"
        >
          <div className="absolute inset-0 cursor-pointer" onClick={close} />

          <motion.div
            initial={{ scale: 0.96, opacity: 0, y: 16 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.96, opacity: 0, y: 16 }}
            transition={{ type: "spring", stiffness: 350, damping: 28 }}
            ref={dialog}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label="Sự kiện"
            className="relative bg-surface rounded-t-3xl sm:rounded-3xl shadow-soft w-full sm:max-w-xl max-h-[92dvh] overflow-hidden flex flex-col border border-border pb-[var(--safe-bottom)] sm:pb-0"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-border bg-neutral px-4 py-3.5 sm:px-6 sm:py-4">
              <h2 className="text-lg sm:text-xl font-serif font-bold text-primary">
                {editId ? "Sửa Sự Kiện Dòng Họ" : "Thêm Ngày Giỗ / Sự Kiện"}
              </h2>
              <button
                type="button"
                disabled={stale || loading}
                onClick={close}
                className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-border bg-surface text-stone-600 hover:bg-stone-100 hover:text-stone-900 transition-colors"
                aria-label="Đóng"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar px-4 sm:px-6 py-5">
              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="mb-4 p-3.5 bg-red-50 border border-red-200 text-error rounded-xl text-sm font-medium flex items-start gap-2.5"
                  >
                    <AlertCircle className="size-5 shrink-0 mt-0.5" />
                    <p>{error}</p>
                  </motion.div>
                )}
              </AnimatePresence>

              <form
                onSubmit={handleSubmit}
                onChange={() => setDirty(true)}
                className="space-y-4"
              >
                <motion.div
                  variants={formSectionVariants}
                  initial="hidden"
                  animate="show"
                  className="space-y-4"
                >
                  <div>
                    <label
                      htmlFor="custom-event-name"
                      className="block text-sm font-semibold text-stone-700 mb-1.5"
                    >
                      Tên sự kiện <span className="text-error">*</span>
                    </label>
                    <input
                      id="custom-event-name"
                      required
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        setDirty(true);
                      }}
                      className={inputClasses}
                      placeholder="VD: Giỗ Tổ dòng họ, Lễ Chạp mã, Họp mặt đầu xuân..."
                    />
                  </div>

                  {/* Category Pills */}
                  <div>
                    <label className="block text-sm font-semibold text-stone-700 mb-1.5">
                      Phân loại
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {CATEGORIES.map((cat) => {
                        const active = eventCategory === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => {
                              setEventCategory(cat.id);
                              setDirty(true);
                              if (cat.id === "gio_chap" || cat.id === "le_tet") {
                                setDateMode("lunar");
                                setIsRecurring(true);
                              }
                            }}
                            className={`min-h-10 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                              active
                                ? "border-primary bg-primary text-white"
                                : "border-border bg-white text-stone-700 hover:border-amber-300"
                            }`}
                          >
                            {cat.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Calendar Mode: Vietnamese Lunar vs Solar */}
                  <div className="rounded-2xl border border-border bg-neutral p-3.5 space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-sm font-semibold text-stone-800 flex items-center gap-1.5">
                        <CalendarIcon className="size-4 text-amber-700" />
                        Ngày tổ chức <span className="text-error">*</span>
                      </label>

                      <div className="inline-flex rounded-xl border border-border bg-surface p-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setDateMode("lunar");
                            setDirty(true);
                          }}
                          className={`flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                            dateMode === "lunar"
                              ? "bg-primary text-white"
                              : "text-stone-600 hover:text-stone-900"
                          }`}
                        >
                          <Moon className="size-3.5" />
                          Âm lịch (VN)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDateMode("solar");
                            setDirty(true);
                          }}
                          className={`flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                            dateMode === "solar"
                              ? "bg-amber-600 text-white"
                              : "text-stone-600 hover:text-stone-900"
                          }`}
                        >
                          <Sun className="size-3.5" />
                          Dương lịch
                        </button>
                      </div>
                    </div>

                    <label className="flex min-h-11 items-center gap-2.5 rounded-xl border border-border bg-surface px-3 py-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={isRecurring}
                        onChange={(e) => {
                          setIsRecurring(e.target.checked);
                          setDirty(true);
                        }}
                        className="size-4 rounded text-primary focus:ring-primary cursor-pointer"
                      />
                      <Repeat className="size-4 shrink-0 text-amber-700" />
                      <span className="text-sm font-medium text-stone-800">
                        Lặp lại hằng năm theo{" "}
                        {dateMode === "lunar" ? "Âm lịch Việt Nam" : "Dương lịch"}
                      </span>
                    </label>

                    {dateMode === "lunar" ? (
                      <div className="space-y-3">
                        <div
                          className={`grid gap-2.5 ${
                            isRecurring ? "grid-cols-2" : "grid-cols-3"
                          }`}
                        >
                          <div>
                            <label className="block text-xs font-semibold text-stone-600 mb-1">
                              Ngày Âm
                            </label>
                            <select
                              aria-label="Ngày âm lịch"
                              value={lunarDay}
                              onChange={(e) => {
                                setLunarDay(Number(e.target.value));
                                setDirty(true);
                              }}
                              className={`${inputClasses} h-11 whitespace-nowrap`}
                            >
                              {Array.from({ length: 30 }, (_, i) => i + 1).map(
                                (d) => (
                                  <option key={d} value={d}>
                                    {formatVietnameseLunarDayName(d)} ({d})
                                  </option>
                                ),
                              )}
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-stone-600 mb-1">
                              Tháng Âm
                            </label>
                            <select
                              aria-label="Tháng âm lịch"
                              value={lunarMonth}
                              onChange={(e) => {
                                setLunarMonth(Number(e.target.value));
                                setDirty(true);
                              }}
                              className={`${inputClasses} h-11 whitespace-nowrap`}
                            >
                              {VIETNAMESE_LUNAR_MONTHS.map((mName, idx) => (
                                <option key={mName} value={idx + 1}>
                                  {mName} ({idx + 1})
                                </option>
                              ))}
                            </select>
                          </div>

                          {!isRecurring && (
                            <div>
                              <label className="block text-xs font-semibold text-stone-600 mb-1">
                                Năm Âm
                              </label>
                              <input
                                type="number"
                                min={1900}
                                max={2100}
                                value={lunarYear}
                                onChange={(e) => {
                                  setLunarYear(
                                    Number(e.target.value) ||
                                      new Date().getFullYear(),
                                  );
                                  setDirty(true);
                                }}
                                className={inputClasses}
                              />
                            </div>
                          )}
                        </div>

                        {resolvedLunarSolarDate && (
                          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                            <p className="font-semibold">
                              {isRecurring
                                ? "Lần diễn ra tiếp theo (Dương lịch): "
                                : "Quy đổi Dương lịch: "}
                              {String(resolvedLunarSolarDate.getDate()).padStart(2, "0")}/
                              {String(resolvedLunarSolarDate.getMonth() + 1).padStart(2, "0")}/
                              {resolvedLunarSolarDate.getFullYear()}
                            </p>
                            {lunarDay === 30 && (
                              <p className="mt-0.5 text-[11px] text-amber-800">
                                Lưu ý: năm nào tháng thiếu (29 ngày), hệ thống tự tính vào ngày 29 Âm lịch.
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div>
                        <input
                          required
                          type="date"
                          value={eventDate}
                          onChange={(e) => {
                            setEventDate(e.target.value);
                            setDirty(true);
                          }}
                          className={inputClasses}
                        />
                        {eventDate && (
                          <p className="mt-1.5 text-xs text-stone-500">
                            Tương ứng Âm lịch:{" "}
                            <strong className="text-amber-800">
                              {
                                solarToVietnameseLunar(
                                  new Date(`${eventDate}T00:00:00`),
                                ).fullLabel
                              }
                            </strong>
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-stone-700 mb-1.5">
                      <span className="flex items-center gap-1.5">
                        <MapPin className="size-4 text-amber-700" />
                        Địa điểm (tuỳ chọn)
                      </span>
                    </label>
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => {
                        setLocation(e.target.value);
                        setDirty(true);
                      }}
                      className={inputClasses}
                      placeholder="VD: Từ đường dòng họ, nhà bác trưởng..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-stone-700 mb-1.5">
                      <span className="flex items-center gap-1.5">
                        <AlignLeft className="size-4 text-amber-700" />
                        Ghi chú / Nghi lễ (tuỳ chọn)
                      </span>
                    </label>
                    <textarea
                      rows={3}
                      value={content}
                      onChange={(e) => {
                        setContent(e.target.value);
                        setDirty(true);
                      }}
                      className={inputClasses}
                      placeholder={`Chi tiết chuẩn bị cho ${EVENT_CATEGORY_LABELS[eventCategory].toLowerCase()}...`}
                    />
                  </div>
                </motion.div>

                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-border">
                  {editId ? (
                    <button
                      type="button"
                      onClick={handleDelete}
                      disabled={loading || stale}
                      className="min-h-11 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-error hover:bg-red-100 transition-colors disabled:opacity-50"
                    >
                      Xoá sự kiện
                    </button>
                  ) : (
                    <div />
                  )}

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={close}
                      disabled={loading || stale}
                      className="min-h-11 rounded-xl border border-border bg-white px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50 transition-colors disabled:opacity-50"
                    >
                      Huỷ
                    </button>
                    <button
                      type="submit"
                      disabled={loading || stale}
                      className="btn-primary min-h-11 py-2.5 px-5 text-sm"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="size-4 animate-spin" />
                          Đang lưu...
                        </>
                      ) : editId ? (
                        "Lưu thay đổi"
                      ) : (
                        "Thêm sự kiện"
                      )}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
