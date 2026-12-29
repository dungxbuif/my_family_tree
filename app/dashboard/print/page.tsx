import config from "@/app/config";
import PrintBookToolbar from "@/components/PrintBookToolbar";
import { Person } from "@/types";
import { currentFamilyPage } from "@/utils/family/browser";
import {
  computeEvents,
  EVENT_CATEGORY_LABELS,
  getVietnameseLunarMonthName,
  solarToVietnameseLunar,
} from "@/utils/eventHelpers";
import { buildAdjacencyLists } from "@/utils/treeHelpers";
import { BookOpen, CalendarDays, MapPin, Users } from "lucide-react";

export const metadata = {
  title: "Sách Gia Phả Bản In",
};

export default async function PrintGenealogyBookPage() {
  const { tree, people } = await currentFamilyPage();
  const [{ persons, relationships }, customEvents] = await Promise.all([
    people.graph(),
    people.calendar(),
  ]);

  const personsMap = new Map<string, Person>();
  persons.forEach((p) => personsMap.set(p.id, p));
  const adj = buildAdjacencyLists(relationships, personsMap);

  const today = new Date();
  const todayLunar = solarToVietnameseLunar(today);

  const generationsMap = new Map<number, Person[]>();
  persons.forEach((p) => {
    const gen = p.generation ?? 0;
    const list = generationsMap.get(gen) ?? [];
    list.push(p);
    generationsMap.set(gen, list);
  });
  const sortedGenerations = Array.from(generationsMap.entries()).sort(
    ([a], [b]) => {
      if (a === 0) return 1;
      if (b === 0) return -1;
      return a - b;
    },
  );

  const upcomingEvents = computeEvents(persons, customEvents).filter(
    (ev) => ev.daysUntil >= 0 && ev.daysUntil <= 365,
  );
  const annualLunarSchedule = upcomingEvents
    .filter((ev) => ev.calendarType === "lunar")
    .sort((a, b) => {
      const mA = a.lunarMonth ?? 99;
      const mB = b.lunarMonth ?? 99;
      if (mA !== mB) return mA - mB;
      return (a.lunarDay ?? 99) - (b.lunarDay ?? 99);
    });

  const deceasedCount = persons.filter((p) => p.is_deceased === true).length;
  const livingCount = persons.length - deceasedCount;
  const totalGenerations = sortedGenerations.filter(([g]) => g > 0).length;

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-3 pb-10 pt-3 sm:px-6 md:pt-5 print:max-w-none print:p-0">
      <PrintBookToolbar />

      <article className="space-y-6 rounded-3xl border border-border bg-surface p-5 sm:p-8 shadow-soft print:rounded-none print:border-none print:shadow-none print:p-4">
        <header className="border-b-2 border-primary pb-6 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-800">
            Phả Ký &amp; Lịch Giỗ Chạp Dòng Họ
          </p>
          <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-bold text-primary">
            {tree.name || config.siteName}
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-stone-600">
            Lập ngày{" "}
            {today.toLocaleDateString("vi-VN", {
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
            })}{" "}
            · Âm lịch: <strong>{todayLunar.fullLabel}</strong>
          </p>

          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-left">
            <div className="rounded-2xl border border-border bg-neutral p-3">
              <p className="text-[11px] font-semibold uppercase text-stone-500">
                Tổng thành viên
              </p>
              <p className="mt-1 font-serif text-2xl font-bold text-primary">
                {persons.length}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-neutral p-3">
              <p className="text-[11px] font-semibold uppercase text-stone-500">
                Số thế hệ
              </p>
              <p className="mt-1 font-serif text-2xl font-bold text-primary">
                {totalGenerations || "—"}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-neutral p-3">
              <p className="text-[11px] font-semibold uppercase text-stone-500">
                Hiện còn / Đã mất
              </p>
              <p className="mt-1 font-serif text-2xl font-bold text-primary">
                {livingCount} / {deceasedCount}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-neutral p-3">
              <p className="text-[11px] font-semibold uppercase text-stone-500">
                Ngày giỗ / Lễ ÂL
              </p>
              <p className="mt-1 font-serif text-2xl font-bold text-primary">
                {annualLunarSchedule.length}
              </p>
            </div>
          </div>
        </header>

        <section className="space-y-3">
          <h2 className="flex items-center gap-2 font-serif text-xl sm:text-2xl font-bold text-primary border-b border-border pb-2">
            <CalendarDays className="size-5 text-amber-700" aria-hidden="true" />
            Phần I. Lịch Giỗ Chạp &amp; Kỷ Niệm Âm Lịch Trong Năm
          </h2>

          {annualLunarSchedule.length > 0 ? (
            <div className="divide-y divide-border rounded-2xl border border-border bg-neutral/40">
              {annualLunarSchedule.map((ev, idx) => (
                <div
                  key={`${ev.type}-${ev.personId}-${idx}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 text-sm break-inside-avoid"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">
                        {ev.eventDateLabel}
                      </span>
                      <span className="font-bold text-stone-900">
                        {ev.type === "death_anniversary"
                          ? `Ngày giỗ ${ev.personName}`
                          : ev.personName}
                      </span>
                      {ev.eventCategory && (
                        <span className="text-xs text-stone-500">
                          ({EVENT_CATEGORY_LABELS[ev.eventCategory]})
                        </span>
                      )}
                    </div>
                    {ev.location && (
                      <p className="mt-1 flex items-center gap-1 text-xs text-stone-600">
                        <MapPin className="size-3.5 shrink-0" />
                        {ev.location}
                      </p>
                    )}
                  </div>
                  <div className="shrink-0 text-xs text-stone-600 sm:text-right">
                    <p className="font-semibold text-stone-800">
                      Dương lịch tới:{" "}
                      {String(ev.nextOccurrence.getDate()).padStart(2, "0")}/
                      {String(ev.nextOccurrence.getMonth() + 1).padStart(2, "0")}/
                      {ev.nextOccurrence.getFullYear()}
                    </p>
                    {ev.lunarMonth && (
                      <p className="text-[11px] text-stone-500">
                        {getVietnameseLunarMonthName(ev.lunarMonth)}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-stone-500 italic">
              Chưa có ngày giỗ hay sự kiện Âm lịch nào được ghi nhận.
            </p>
          )}
        </section>

        <section className="space-y-5 pt-2">
          <h2 className="flex items-center gap-2 font-serif text-xl sm:text-2xl font-bold text-primary border-b border-border pb-2">
            <BookOpen className="size-5 text-amber-700" aria-hidden="true" />
            Phần II. Phả Ký Các Thế Hệ
          </h2>

          {sortedGenerations.map(([gen, genPersons]) => (
            <div key={gen} className="space-y-3">
              <h3 className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-3.5 py-1 font-serif text-base font-bold text-primary">
                <Users className="size-4" aria-hidden="true" />
                {gen === 0 ? "Chưa xác định đời" : `Đời thứ ${gen}`} (
                {genPersons.length} người)
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {genPersons.map((p) => {
                  const spouses = adj.spousesByPersonId.get(p.id) ?? [];
                  const children = adj.childrenByPersonId.get(p.id) ?? [];
                  return (
                    <div
                      key={p.id}
                      className="rounded-2xl border border-border bg-white p-3.5 text-sm break-inside-avoid"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-1">
                        <p className="font-bold text-stone-900">
                          {p.full_name}
                          {p.other_names ? (
                            <span className="font-normal text-stone-500">
                              {" "}
                              ({p.other_names})
                            </span>
                          ) : null}
                        </p>
                        <span className="text-xs font-medium text-stone-500">
                          {p.birth_year || "?"}
                          {p.is_deceased
                            ? ` – ${p.death_year || p.death_lunar_year || "?"}`
                            : ""}
                        </span>
                      </div>

                      <div className="mt-1 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                        {p.is_in_law && (
                          <span className="rounded bg-amber-50 px-1.5 py-0.5 text-amber-800">
                            {p.gender === "female" ? "Dâu" : "Rể"}
                          </span>
                        )}
                        {p.birth_order != null && (
                          <span className="rounded bg-primary-soft px-1.5 py-0.5 text-primary">
                            {p.birth_order === 1
                              ? "Con trưởng"
                              : `Con thứ ${p.birth_order}`}
                          </span>
                        )}
                        {p.is_deceased &&
                          p.death_lunar_day &&
                          p.death_lunar_month && (
                            <span className="rounded bg-red-50 px-1.5 py-0.5 text-error">
                              Giỗ: {String(p.death_lunar_day).padStart(2, "0")}/
                              {String(Math.abs(p.death_lunar_month)).padStart(2, "0")} ÂL
                            </span>
                          )}
                      </div>

                      {spouses.length > 0 && (
                        <p className="mt-2 text-xs text-stone-600">
                          <strong>
                            {p.gender === "male" ? "Vợ" : "Chồng"}:
                          </strong>{" "}
                          {spouses.map((s) => s.person.full_name).join(", ")}
                        </p>
                      )}

                      {children.length > 0 && (
                        <p className="mt-1 text-xs text-stone-600">
                          <strong>Con ({children.length}):</strong>{" "}
                          {children.map((c) => c.full_name).join(", ")}
                        </p>
                      )}

                      {p.is_deceased && p.burial_place && (
                        <p className="mt-1 text-xs text-stone-600">
                          <strong>An nghỉ:</strong> {p.burial_place}
                        </p>
                      )}

                      {p.note && (
                        <p className="mt-1.5 text-xs text-stone-500 italic">
                          {p.note}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </section>
      </article>
    </main>
  );
}
