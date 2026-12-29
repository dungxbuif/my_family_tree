"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { usePanZoom } from "@/hooks/usePanZoom";
import { Person, Relationship } from "@/types";
import { Crosshair, Minus, Plus, Search, X, ZoomIn, ZoomOut } from "lucide-react";
import { useMemberListView } from "@/context/MemberListContext";
import FamilyNodeCard from "./FamilyNodeCard";
import TreeToolbar from "./TreeToolbar";

import { buildAdjacencyLists, getFilteredTreeData } from "@/utils/treeHelpers";

const DEFAULT_AUTO_COLLAPSE_LEVEL = 2;

export default function FamilyTree({
  personsMap,
  relationships,
  roots,
  canEdit,
}: {
  personsMap: Map<string, Person>;
  relationships: Relationship[];
  roots: Person[];
  canEdit?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hideDaughtersInLaw, setHideDaughtersInLaw] = useState(false);
  const [hideSonsInLaw, setHideSonsInLaw] = useState(false);
  const [hideDaughters, setHideDaughters] = useState(false);
  const [hideSons, setHideSons] = useState(false);
  const [hideMales, setHideMales] = useState(false);
  const [hideFemales, setHideFemales] = useState(false);

  // Tập hợp các personId đang bị đóng (collapsed)
  const [collapsedNodes, setCollapsedNodes] = useState<Set<string>>(new Set());
  const [hideExpandButtons, setHideExpandButtons] = useState(false);
  const [autoCollapseLevel, setAutoCollapseLevel] = useState(
    DEFAULT_AUTO_COLLAPSE_LEVEL,
  );
  const [showTreeSearch, setShowTreeSearch] = useState(false);
  const [treeSearchQuery, setTreeSearchQuery] = useState("");
  const [highlightedPersonId, setHighlightedPersonId] = useState<string | null>(
    null,
  );

  const { showAvatar, focusCreatedPerson, setRootId } = useMemberListView();

  const {
    scale,
    setScale,
    isPressed,
    isDragging,
    handlers: {
      handleMouseDown,
      handleMouseMove,
      handleMouseUpOrLeave,
      handleClickCapture,
      handleZoomIn,
      handleZoomOut,
      handleResetZoom,
      handleTouchStart,
      handleTouchMove,
    },
  } = usePanZoom(containerRef);

  // Center the scroll area horizontally
  const centerTree = useCallback(() => {
    if (!containerRef.current) return;
    const el = containerRef.current;
    const inner = el.querySelector("#export-container");
    if (inner) {
      const innerRect = inner.getBoundingClientRect();
      const containerRect = el.getBoundingClientRect();
      el.scrollLeft +=
        innerRect.left +
        innerRect.width / 2 -
        (containerRect.left + containerRect.width / 2);
    } else {
      el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
    }
  }, []);

  const fitAndCenterTree = useCallback(() => {
    if (!containerRef.current) return;
    const el = containerRef.current;
    const inner = el.querySelector("#export-container") as HTMLElement | null;
    if (inner && typeof window !== "undefined" && window.innerWidth < 768) {
      const naturalWidth = inner.scrollWidth;
      const availableWidth = el.clientWidth - 16;
      if (naturalWidth > availableWidth && availableWidth > 0) {
        const fitted = Math.max(
          0.7,
          Math.min(1, Number((availableWidth / naturalWidth).toFixed(2))),
        );
        setScale(fitted);
      } else {
        setScale(1);
      }
    }
    requestAnimationFrame(() => {
      requestAnimationFrame(centerTree);
    });
  }, [centerTree, setScale]);

  useEffect(() => {
    const equalizeHeights = () => {
      if (!containerRef.current) return;
      const nodes = containerRef.current.querySelectorAll(".node-container");
      const levelMap: Record<string, HTMLElement[]> = {};

      nodes.forEach((node) => {
        const level = node.getAttribute("data-level");
        if (level != null) {
          if (!levelMap[level]) levelMap[level] = [];
          levelMap[level].push(node as HTMLElement);
        }
      });

      Object.values(levelMap).forEach((levelNodes) => {
        // Reset min-height first to get natural height
        levelNodes.forEach((node) => {
          const innerFlex = node.firstElementChild as HTMLElement;
          if (innerFlex) innerFlex.style.minHeight = "0px";
        });

        let maxHeight = 0;
        // Find the maximum height in this level
        levelNodes.forEach((node) => {
          const innerFlex = node.firstElementChild as HTMLElement;
          if (innerFlex) {
            maxHeight = Math.max(maxHeight, innerFlex.offsetHeight);
          }
        });

        // Apply max height to all nodes in this level
        levelNodes.forEach((node) => {
          const innerFlex = node.firstElementChild as HTMLElement;
          if (innerFlex && maxHeight > 0) {
            innerFlex.style.minHeight = `${maxHeight}px`;
          }
        });
      });
    };

    const timeoutId = setTimeout(equalizeHeights, 50);
    window.addEventListener("resize", equalizeHeights);

    return () => {
      clearTimeout(timeoutId);
      window.removeEventListener("resize", equalizeHeights);
    };
  }, [
    roots,
    personsMap,
    relationships,
    showAvatar,
    scale,
    hideDaughtersInLaw,
    hideSonsInLaw,
    hideDaughters,
    hideSons,
    hideMales,
    hideFemales,
    collapsedNodes,
  ]);

  const adj = useMemo(
    () => buildAdjacencyLists(relationships, personsMap),
    [relationships, personsMap],
  );

  const getTreeData = (personId: string) =>
    getFilteredTreeData(personId, personsMap, adj, {
      hideDaughtersInLaw,
      hideSonsInLaw,
      hideDaughters,
      hideSons,
      hideMales,
      hideFemales,
    });

  // Tự động đóng các nhánh từ đời autoCollapseLevel trở đi + căn giữa sau khi layout ổn định
  useEffect(() => {
    const autoCollapsed = new Set<string>();

    const walk = (personId: string, visited: Set<string>, level: number) => {
      if (visited.has(personId)) return;
      visited.add(personId);

      const data = getTreeData(personId);
      if (!data.person) return;

      if (
        autoCollapseLevel > 0 &&
        level >= autoCollapseLevel &&
        data.children.length > 0
      ) {
        autoCollapsed.add(personId);
      }

      data.children.forEach((child) =>
        walk(child.id, new Set(visited), level + 1),
      );
    };

    roots.forEach((root) => walk(root.id, new Set(), 0));
    // Reconcile the interactive collapse state after the external tree inputs change.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCollapsedNodes(autoCollapsed);

    // Double rAF: wait for React to re-render with collapsed state, then fit & center
    const raf = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        fitAndCenterTree();
        const id = roots[0]?.id;
        if (id) {
          const node = containerRef.current?.querySelector<HTMLButtonElement>(`button[data-person-id="${id}"]`);
          focusCreatedPerson(id, node ?? null);
        }
      });
    });
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roots, personsMap, relationships, autoCollapseLevel]);

  const toggleCollapse = useCallback((personId: string) => {
    setCollapsedNodes((prev) => {
      const next = new Set(prev);
      if (next.has(personId)) {
        next.delete(personId);
      } else {
        next.add(personId);
      }
      return next;
    });
  }, []);

  const handleCenter = centerTree;

  const searchCandidates = useMemo(() => {
    const q = treeSearchQuery.trim().toLowerCase();
    const list = Array.from(personsMap.values());
    if (!q) return list.slice(0, 8);
    return list
      .filter((p) =>
        `${p.full_name} ${p.other_names ?? ""} ${p.birth_year ?? ""}`
          .toLowerCase()
          .includes(q),
      )
      .slice(0, 12);
  }, [personsMap, treeSearchQuery]);

  const scrollToPersonNode = useCallback((personId: string) => {
    if (!containerRef.current) return;
    const el = containerRef.current;
    const target = el.querySelector(
      `[data-person-id="${personId}"]`,
    ) as HTMLElement | null;
    if (!target) return;
    const targetRect = target.getBoundingClientRect();
    const containerRect = el.getBoundingClientRect();
    const nextLeft =
      el.scrollLeft +
      (targetRect.left + targetRect.width / 2) -
      (containerRect.left + containerRect.width / 2);
    const nextTop =
      el.scrollTop +
      (targetRect.top + targetRect.height / 2) -
      (containerRect.top + containerRect.height / 2);
    el.scrollTo({
      left: Math.max(0, nextLeft),
      top: Math.max(0, nextTop),
      behavior: "smooth",
    });
  }, []);

  useEffect(() => {
    if (!highlightedPersonId) return;
    const raf = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        scrollToPersonNode(highlightedPersonId);
      });
    });
    const timer = window.setTimeout(() => {
      setHighlightedPersonId((curr) =>
        curr === highlightedPersonId ? null : curr,
      );
    }, 4500);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [highlightedPersonId, scrollToPersonNode]);

  const focusPersonOnTree = useCallback(
    (targetId: string) => {
      const findAncestorPath = (
        currId: string,
        visited: Set<string>,
      ): string[] | null => {
        if (visited.has(currId)) return null;
        visited.add(currId);
        const data = getTreeData(currId);
        if (!data.person) return null;
        if (
          currId === targetId ||
          data.spouses.some((s) => s.person.id === targetId)
        ) {
          return [currId];
        }
        for (const child of data.children) {
          const sub = findAncestorPath(child.id, new Set(visited));
          if (sub) return [currId, ...sub];
        }
        return null;
      };

      let path: string[] | null = null;
      for (const r of roots) {
        path = findAncestorPath(r.id, new Set());
        if (path) break;
      }

      if (path) {
        setCollapsedNodes((prev) => {
          const next = new Set(prev);
          path!.forEach((id) => next.delete(id));
          return next;
        });
      } else {
        setRootId(targetId);
      }

      setHighlightedPersonId(targetId);
      setShowTreeSearch(false);
      setTreeSearchQuery("");
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [roots, adj, personsMap, setRootId],
  );

  // Recursive function for rendering nodes
  // Tracks visited IDs to prevent infinite loops from circular relationships
  const renderTreeNode = (
    personId: string,
    visited: Set<string> = new Set(),
    level: number = 0,
  ): React.ReactNode => {
    if (visited.has(personId)) return null; // cycle guard
    visited.add(personId);

    const data = getTreeData(personId);
    if (!data.person) return null;

    const hasChildren = data.children.length > 0;
    const isCollapsed = collapsedNodes.has(personId);

    return (
      <li>
        <div
          className="node-container inline-flex flex-col items-center"
          data-level={level}
        >
          {/* Main Person & Spouses Row */}
          <div
            className={`flex relative z-10 items-stretch h-full${showAvatar ? " bg-white rounded-2xl shadow-md border border-stone-200/80 transition-opacity" : ""}`}
          >
            <FamilyNodeCard
              person={data.person}
              level={level}
              isHighlighted={highlightedPersonId === data.person.id}
            />

            {data.spouses.length > 0 &&
              data.spouses.map((spouseData, idx) => (
                <div key={spouseData.person.id} className="flex relative">
                  <FamilyNodeCard
                    isRingVisible={idx === 0}
                    isPlusVisible={idx > 0}
                    person={spouseData.person}
                    role={spouseData.person.gender === "male" ? "Chồng" : "Vợ"}
                    note={spouseData.note}
                    level={level}
                    isHighlighted={highlightedPersonId === spouseData.person.id}
                  />
                </div>
              ))}

            {/* Expand/Collapse Toggle – centered cleanly below the card row */}
            {!hideExpandButtons && hasChildren && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  toggleCollapse(personId);
                }}
                aria-label={
                  isCollapsed
                    ? `Mở rộng nhánh ${data.person.full_name}`
                    : `Thu gọn nhánh ${data.person.full_name}`
                }
                className="absolute -bottom-3.5 left-1/2 z-30 flex size-7 -translate-x-1/2 cursor-pointer items-center justify-center rounded-full border border-stone-300 bg-surface text-stone-600 shadow-sm transition-colors hover:border-amber-400 hover:text-amber-700 after:content-[''] after:absolute after:-inset-2"
                title={isCollapsed ? "Mở rộng" : "Thu gọn"}
              >
                {isCollapsed ? (
                  <Plus className="size-3.5" aria-hidden="true" />
                ) : (
                  <Minus className="size-3.5" aria-hidden="true" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Render Children (if any and not collapsed) */}
        {hasChildren && !isCollapsed && (
          <ul>
            {data.children.map((child) => (
              <React.Fragment key={child.id}>
                {renderTreeNode(child.id, new Set(visited), level + 1)}
              </React.Fragment>
            ))}
          </ul>
        )}
      </li>
    );
  };

  if (roots.length === 0)
    return (
      <div className="text-center p-10 text-stone-500">
        Không tìm thấy dữ liệu.
      </div>
    );

  return (
    <div className="relative flex h-[calc(100dvh-var(--mobile-nav-height)-var(--safe-bottom)-6.75rem)] min-h-[380px] w-full flex-1 flex-col md:h-[calc(100dvh-13rem)]">
      <TreeToolbar
        scale={scale}
        handleZoomIn={handleZoomIn}
        handleZoomOut={handleZoomOut}
        handleResetZoom={handleResetZoom}
        handleCenter={handleCenter}
        hideExpandButtons={hideExpandButtons}
        setHideExpandButtons={setHideExpandButtons}
        autoCollapseLevel={autoCollapseLevel}
        setAutoCollapseLevel={setAutoCollapseLevel}
        hideDaughtersInLaw={hideDaughtersInLaw}
        setHideDaughtersInLaw={setHideDaughtersInLaw}
        hideSonsInLaw={hideSonsInLaw}
        setHideSonsInLaw={setHideSonsInLaw}
        hideDaughters={hideDaughters}
        setHideDaughters={setHideDaughters}
        hideSons={hideSons}
        setHideSons={setHideSons}
        hideMales={hideMales}
        setHideMales={setHideMales}
        hideFemales={hideFemales}
        setHideFemales={setHideFemales}
        canEdit={canEdit}
      />

      <div
        ref={containerRef}
        className={`min-h-0 w-full flex-1 overflow-auto overscroll-contain bg-stone-50 touch-none ${isPressed ? "cursor-grabbing" : "cursor-grab"}`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUpOrLeave}
        onMouseLeave={handleMouseUpOrLeave}
        onClickCapture={handleClickCapture}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleMouseUpOrLeave}
        onTouchCancel={handleMouseUpOrLeave}
        onDragStart={(e) => e.preventDefault()} // Prevent browser default dragging of links/images
      >
        {/* We use a style block to inject the CSS logic for the family tree lines */}
        <style
          dangerouslySetInnerHTML={{
            __html: `
        .css-tree ul {
          padding-top: 30px; 
          position: relative;
          display: flex;
          justify-content: center;
          padding-left: 0;
          user-select: none;
        }

        .css-tree li {
          float: left; text-align: center;
          list-style-type: none;
          position: relative;
          padding: 30px 5px 0 5px;
        }

        /* Connecting lines */
        .css-tree li::before, .css-tree li::after {
          content: '';
          position: absolute; top: 0; right: 50%;
          border-top: 2px solid var(--gp-border-subtle);
          width: 50%; height: 30px;
        }
        .css-tree li::after {
          right: auto; left: 50%;
          border-left: 2px solid var(--gp-border-subtle);
        }

        /* Remove left-right connectors from elements without siblings */
        .css-tree li:only-child::after {
          display: none;
        }
        .css-tree li:only-child::before {
          content: '';
          position: absolute;
          top: 0;
          left: 50%;
          border-left: 2px solid var(--gp-border-subtle);
          width: 0;
          height: 30px;
        }

        /* Remove top connector from first child */
        .css-tree ul:first-child > li {
          padding-top: 0px;
        }
        .css-tree ul:first-child > li::before {
          display: none;
        }

        /* Remove left connector from first child and right connector from last child */
        .css-tree li:first-child::before, .css-tree li:last-child::after {
          border: 0 none;
        }

        /* Add back the vertical connector to the last nodes */
        .css-tree li:last-child::before {
          border-right: 2px solid var(--gp-border-subtle);
          border-radius: 0 12px 0 0;
        }
        .css-tree li:first-child::after {
          border-radius: 12px 0 0 0;
        }

        /* Downward connectors from parents */
        .css-tree ul ul::before {
          content: '';
          position: absolute; top: 0; left: 50%;
          border-left: 2px solid var(--gp-border-subtle);
          width: 0; height: 30px;
        }
      `,
          }}
        />

        {/* 
        Use w-max to prevent wrapping and allow scrolling. 
        mx-auto centers it if smaller than screen. 
        p-8 adds padding inside scroll area.
      */}
        <div
          id="export-container"
          className={`mx-auto w-max min-w-full px-3 pt-4 pb-20 sm:p-8 css-tree transition-opacity duration-200 ${isDragging ? "opacity-90" : ""}`}
          style={{
            transform: `scale(${scale})`,
            transformOrigin: "top center",
          }}
        >
          <ul>
            {roots.map((root) => (
              <React.Fragment key={root.id}>
                {renderTreeNode(root.id)}
              </React.Fragment>
            ))}
          </ul>
        </div>
      </div>

      {/* Search-to-Focus Overlay */}
      {showTreeSearch && (
        <div className="absolute inset-x-2.5 top-2.5 z-30 sm:left-3 sm:right-auto sm:w-80 rounded-2xl border border-border bg-surface p-2.5 shadow-soft">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-stone-400" />
              <input
                type="text"
                autoFocus
                aria-label="Tìm người trên cây gia phả"
                value={treeSearchQuery}
                onChange={(e) => setTreeSearchQuery(e.target.value)}
                placeholder="Nhập tên để bay tới..."
                className="w-full min-h-11 rounded-xl border border-stone-200 bg-white pl-9 pr-3 text-sm text-stone-900 placeholder-stone-400 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setShowTreeSearch(false);
                setTreeSearchQuery("");
              }}
              aria-label="Đóng tìm kiếm trên cây"
              className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-neutral text-stone-600 hover:text-stone-900"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="mt-2 max-h-56 overflow-y-auto divide-y divide-stone-100">
            {searchCandidates.length > 0 ? (
              searchCandidates.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => focusPersonOnTree(p.id)}
                  className="flex min-h-11 w-full items-center justify-between gap-2 px-2.5 py-2 text-left text-sm hover:bg-primary-soft rounded-xl transition-colors"
                >
                  <span className="truncate font-semibold text-stone-800">
                    {p.full_name}
                  </span>
                  <span className="shrink-0 text-xs text-stone-500">
                    {p.generation ? `Đời ${p.generation}` : ""}
                    {p.birth_year ? ` · ${p.birth_year}` : ""}
                  </span>
                </button>
              ))
            ) : (
              <p className="py-4 text-center text-xs text-stone-500">
                Không tìm thấy thành viên phù hợp.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Floating Search-on-Tree Button */}
      <div className="pointer-events-auto absolute bottom-3 left-3 z-20">
        <button
          type="button"
          onClick={() => setShowTreeSearch((prev) => !prev)}
          aria-label="Tìm người trên cây"
          className={`flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold shadow-soft transition-colors ${
            showTreeSearch
              ? "border-primary bg-primary text-white"
              : "border-border bg-surface text-primary hover:bg-primary-soft"
          }`}
        >
          <Search className="size-4" aria-hidden="true" />
          <span>Tìm trên cây</span>
        </button>
      </div>

      {/* Mobile Floating Zoom & Center Controls */}
      <div className="pointer-events-auto absolute bottom-3 right-3 z-20 flex items-center gap-1.5 md:hidden">
        <div className="flex min-h-11 items-center overflow-hidden rounded-full border border-border bg-surface shadow-soft">
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="Thu nhỏ sơ đồ"
            className="flex min-h-11 min-w-10 items-center justify-center text-stone-700 hover:bg-stone-100 disabled:opacity-40"
            disabled={scale <= 0.35}
          >
            <ZoomOut className="size-4" />
          </button>
          <button
            type="button"
            onClick={handleResetZoom}
            aria-label="Đặt lại mức thu phóng"
            className="min-h-11 min-w-12 border-x border-border px-1.5 text-center text-xs font-semibold text-stone-700 hover:bg-stone-100"
          >
            {Math.round(scale * 100)}%
          </button>
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="Phóng to sơ đồ"
            className="flex min-h-11 min-w-10 items-center justify-center text-stone-700 hover:bg-stone-100 disabled:opacity-40"
            disabled={scale >= 2}
          >
            <ZoomIn className="size-4" />
          </button>
        </div>
        <button
          type="button"
          onClick={handleCenter}
          aria-label="Căn giữa sơ đồ"
          className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-border bg-surface text-primary shadow-soft hover:bg-primary-soft"
        >
          <Crosshair className="size-4" />
        </button>
      </div>
    </div>
  );
}
