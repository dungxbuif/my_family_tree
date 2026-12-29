"use client";

import { useMemberListView } from "@/context/MemberListContext";
import { HeritagePageHero } from "@/components/heritage";
import MemberList from "@/components/MemberList";
import TreeAddMember from "./TreeAddMember";
import RootSelector from "@/components/RootSelector";
import ViewToggle, { type ViewMode } from "@/components/ViewToggle";
import { Person, Relationship } from "@/types";
import { Circle, ListTree, Network } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";

const FamilyTree = dynamic(() => import("@/components/FamilyTree"));
const MindmapTree = dynamic(() => import("@/components/MindmapTree"));
const BubbleMapTree = dynamic(
  () =>
    import("@/components/BubbleMapTree").catch((err) => {
      console.error("Failed to load BubbleMapTree:", err);
      return {
        default: () => (
          <div className="flex absolute inset-0 items-center justify-center p-4 text-center bg-stone-50 rounded-2xl border border-stone-200/60 shadow-inner text-stone-500">
            Tính năng này không được hỗ trợ trên trình duyệt của bạn. Vui lòng
            cập nhật hoặc sử dụng trình duyệt khác.
          </div>
        ),
      };
    }),
  { ssr: false },
);

const GRAPH_VIEW_OPTIONS: Array<{
  id: Exclude<ViewMode, "list">;
  label: string;
  Icon: typeof Network;
}> = [
  { id: "tree", label: "Sơ đồ cây", Icon: Network },
  { id: "mindmap", label: "Mindmap", Icon: ListTree },
  { id: "bubble", label: "Bong bóng", Icon: Circle },
];

interface MembersViewsProps {
  treeId: string;
  persons: Person[];
  relationships: Relationship[];
  canEdit?: boolean;
}

export default function MembersViews({
  treeId,
  persons,
  relationships,
  canEdit = false,
}: MembersViewsProps) {
  const { view: currentView, setView, rootId, setRootId } = useMemberListView();
  const searchParams = useSearchParams();
  const hasRestored = useRef(false);
  const [showViewMenu, setShowViewMenu] = useState(false);
  const viewMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        viewMenuRef.current &&
        !viewMenuRef.current.contains(event.target as Node)
      ) {
        setShowViewMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Prepare map and roots for tree views
  const { personsMap, roots, defaultRootId } = useMemo(() => {
    const pMap = new Map<string, Person>();
    persons.forEach((p) => pMap.set(p.id, p));

    const childIds = new Set(
      relationships
        .filter(
          (r) => r.type === "biological_child" || r.type === "adopted_child",
        )
        .map((r) => r.person_b),
    );

    let finalRootId = rootId;

    // If no rootId is provided, fallback to generation 1 or earliest birth year
    if (!finalRootId || !pMap.has(finalRootId)) {
      const rootsFallback = persons.filter((p) => !childIds.has(p.id));
      if (rootsFallback.length > 0) {
        const gen1 = rootsFallback.filter((p) => p.generation === 1);
        const sortByBirthYear = (a: Person, b: Person) => {
          const ya = a.birth_year ?? Infinity;
          const yb = b.birth_year ?? Infinity;
          return ya - yb;
        };

        if (gen1.length > 0) {
          finalRootId = gen1.sort(sortByBirthYear)[0].id;
        } else {
          finalRootId = rootsFallback.sort(sortByBirthYear)[0].id;
        }
      } else if (persons.length > 0) {
        finalRootId = persons[0].id; // ultimate fallback
      }
    }

    let calculatedRoots: Person[] = [];
    if (finalRootId && pMap.has(finalRootId)) {
      calculatedRoots = [pMap.get(finalRootId)!];
    }

    return {
      personsMap: pMap,
      roots: calculatedRoots,
      defaultRootId: finalRootId,
    };
  }, [persons, relationships, rootId]);

  const activeRootId = defaultRootId;

  // Khôi phục lựa chọn từ localStorage
  useEffect(() => {
    if (hasRestored.current) return;

    const urlRootId = searchParams.get("rootId");

    if (!urlRootId) {
      try {
        const savedRootId = localStorage.getItem(`members_rootId_${treeId}`);

        if (!urlRootId && savedRootId && personsMap.has(savedRootId) && savedRootId !== rootId) {
          setRootId(savedRootId);
        }
      } catch (e) {
        console.warn("Failed to read from localStorage:", e);
      }
    }

    hasRestored.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Lưu lựa chọn vào localStorage
  useEffect(() => {
    if (!hasRestored.current) return;

    const timeout = setTimeout(() => {
      try {
        if (activeRootId) localStorage.setItem(`members_rootId_${treeId}`, activeRootId);
      } catch (e) {
        console.warn("Failed to write to localStorage:", e);
      }
    }, 100);

    return () => clearTimeout(timeout);
  }, [currentView, activeRootId, treeId]);

  const activeGraphView =
    GRAPH_VIEW_OPTIONS.find((item) => item.id === currentView) ??
    GRAPH_VIEW_OPTIONS[0];
  const ActiveGraphIcon = activeGraphView.Icon;
  const isListView = currentView === "list";

  return (
    <div
      className={`mx-auto flex w-full max-w-7xl flex-1 flex-col ${
        isListView
          ? "px-3 pb-4 pt-3 sm:px-6 md:pb-8 md:pt-4 lg:px-8"
          : "px-0 pb-0 pt-0 md:px-6 md:pb-8 md:pt-4 lg:px-8"
      }`}
    >
      <div className={isListView ? "block" : "hidden md:block"}>
        <HeritagePageHero
          title={isListView ? "Thành viên" : "Cây gia phả"}
          subtitle={
            isListView
              ? "Danh sách thành viên trong dòng họ"
              : "Sơ đồ các thế hệ trong dòng họ"
          }
          backHref="/dashboard"
        />
      </div>
      <ViewToggle />

      <main className="flex min-h-0 flex-1 flex-col overflow-visible bg-transparent">
        {!isListView && canEdit && (
          <div className="px-2.5 pt-1.5 md:px-0 md:py-2">
            <TreeAddMember treeId={treeId} />
          </div>
        )}

        {!isListView && persons.length > 0 && activeRootId && (
          <div className="sticky top-14 z-30 flex w-full items-center gap-1.5 border-b border-border bg-neutral px-2.5 py-1.5 md:top-20 md:justify-between md:gap-3 md:px-0 md:py-3">
            <RootSelector persons={persons} currentRootId={activeRootId} />

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <div className="relative md:hidden" ref={viewMenuRef}>
                <button
                  type="button"
                  onClick={() => setShowViewMenu((prev) => !prev)}
                  aria-expanded={showViewMenu}
                  aria-haspopup="menu"
                  aria-label={`Chế độ xem: ${activeGraphView.label}`}
                  className={`flex min-h-11 min-w-11 items-center justify-center rounded-full border shadow-sm transition-colors ${
                    showViewMenu
                      ? "border-amber-200 bg-amber-100 text-amber-800"
                      : "border-stone-200/80 bg-surface text-primary hover:bg-white"
                  }`}
                >
                  <ActiveGraphIcon className="size-4" aria-hidden="true" />
                </button>
                {showViewMenu && (
                  <div
                    role="menu"
                    aria-label="Chọn kiểu sơ đồ"
                    className="absolute right-0 top-full z-50 mt-2 w-44 overflow-hidden rounded-2xl border border-border bg-surface py-1.5 shadow-soft"
                  >
                    {GRAPH_VIEW_OPTIONS.map(({ id, label, Icon }) => {
                      const selected = currentView === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          role="menuitemradio"
                          aria-checked={selected}
                          onClick={() => {
                            setView(id);
                            setShowViewMenu(false);
                          }}
                          className={`flex min-h-11 w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm font-medium transition-colors ${
                            selected
                              ? "bg-primary-soft text-primary font-semibold"
                              : "text-stone-700 hover:bg-amber-50 hover:text-amber-800"
                          }`}
                        >
                          <Icon className="size-4 shrink-0" aria-hidden="true" />
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div
                id="tree-toolbar-portal"
                className="flex shrink-0 items-center gap-1.5 sm:gap-2"
              />
            </div>
          </div>
        )}

        {isListView && (
          <div className="relative z-10 mx-auto w-full overflow-y-auto py-3 sm:py-6">
            <MemberList
              initialPersons={persons}
              relationships={relationships}
              canEdit={canEdit}
            />
          </div>
        )}

        {!isListView && (
          <div className="relative z-10 flex min-h-0 flex-1 w-full flex-col">
            {currentView === "tree" && (
              <FamilyTree
                personsMap={personsMap}
                relationships={relationships}
                roots={roots}
                canEdit={canEdit}
              />
            )}
            {currentView === "mindmap" && (
              <MindmapTree
                personsMap={personsMap}
                relationships={relationships}
                roots={roots}
                canEdit={canEdit}
              />
            )}
            {currentView === "bubble" && (
              <BubbleMapTree
                personsMap={personsMap}
                relationships={relationships}
                roots={roots}
                canEdit={canEdit}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
}
