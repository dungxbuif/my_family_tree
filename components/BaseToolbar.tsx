"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Filter, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useMemberListView } from "@/context/MemberListContext";
import ExportButton from "./ExportButton";

export interface BaseToolbarProps {
  hideDaughtersInLaw: boolean;
  setHideDaughtersInLaw: (val: boolean) => void;
  hideSonsInLaw: boolean;
  setHideSonsInLaw: (val: boolean) => void;
  hideDaughters: boolean;
  setHideDaughters: (val: boolean) => void;
  hideSons: boolean;
  setHideSons: (val: boolean) => void;
  hideMales: boolean;
  setHideMales: (val: boolean) => void;
  hideFemales: boolean;
  setHideFemales: (val: boolean) => void;
  hideExpandButtons?: boolean;
  setHideExpandButtons?: (val: boolean) => void;
  autoCollapseLevel?: number;
  setAutoCollapseLevel?: (val: number) => void;
  canEdit?: boolean;
  children?: React.ReactNode;
}

export default function BaseToolbar({
  hideDaughtersInLaw,
  setHideDaughtersInLaw,
  hideSonsInLaw,
  setHideSonsInLaw,
  hideDaughters,
  setHideDaughters,
  hideSons,
  setHideSons,
  hideMales,
  setHideMales,
  hideFemales,
  setHideFemales,
  hideExpandButtons,
  setHideExpandButtons,
  autoCollapseLevel,
  setAutoCollapseLevel,
  canEdit,
  children,
}: BaseToolbarProps) {
  const { showAvatar, setShowAvatar } = useMemberListView();
  const [showFilters, setShowFilters] = useState(false);
  const filtersRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    // defer state init to avoid hydration mismatch checks with strict mode
    const timer = setTimeout(() => setMounted(true), 0);

    const handleClickOutside = (event: MouseEvent) => {
      if (
        filtersRef.current &&
        !filtersRef.current.contains(event.target as Node)
      ) {
        setShowFilters(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShowFilters(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  if (!mounted) return null;

  const portalNode =
    typeof document !== "undefined"
      ? document.getElementById("tree-toolbar-portal")
      : null;
  if (!portalNode) return null;

  return createPortal(
    <div
      className="flex shrink-0 items-center justify-end gap-1.5 sm:gap-2"
      ref={filtersRef}
    >
      {/* Custom Controls (Zoom or Expand/Collapse) */}
      {children}

      {/* Filters */}
      <div className="relative">
        <button
          onClick={() => setShowFilters(!showFilters)}
          aria-expanded={showFilters}
          aria-haspopup="dialog"
          aria-label={showFilters ? "Đóng bộ lọc hiển thị" : "Mở bộ lọc hiển thị"}
          className={`flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border px-0 sm:px-4 font-semibold text-sm shadow-sm transition-all duration-300 ${
            showFilters
              ? "bg-amber-100 text-amber-800 border-amber-200"
              : "bg-surface text-stone-600 border-stone-200/80 hover:bg-white hover:text-stone-900 hover:shadow-md"
          }`}
        >
          <Filter className="size-4" />
          <span className="hidden sm:inline">Hiển thị</span>
        </button>

        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.15, ease: "easeOut" }}
              role="dialog"
              aria-label="Bộ lọc hiển thị"
              className="fixed inset-x-3 top-[3.75rem] bottom-[calc(var(--mobile-nav-height)+var(--safe-bottom)+0.75rem)] z-50 flex flex-col gap-1 overflow-y-auto rounded-3xl border border-border bg-surface p-4 shadow-soft md:absolute md:inset-x-auto md:bottom-auto md:right-0 md:top-full md:mt-2 md:w-64 md:max-h-none"
            >
              <div className="flex items-center justify-between gap-3 pb-1">
                <p className="text-sm font-semibold text-stone-900">Bộ lọc hiển thị</p>
                <button
                  type="button"
                  onClick={() => setShowFilters(false)}
                  aria-label="Đóng bộ lọc"
                  className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-stone-500 hover:bg-stone-100 hover:text-stone-900"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
              <div className="text-xs font-bold text-stone-400 uppercase tracking-wider mb-1">
                HIỂN THỊ
              </div>
              <label className="flex min-h-11 items-center gap-3 text-sm text-stone-700 cursor-pointer hover:text-stone-900 transition-colors select-none">
                <input
                  type="checkbox"
                  checked={!showAvatar}
                  onChange={(e) => setShowAvatar(!e.target.checked)}
                  className="rounded text-amber-600 focus:ring-amber-500 cursor-pointer size-4"
                />
                Tối giản
              </label>
              {setHideExpandButtons && (
                <label className="flex min-h-11 items-center gap-3 text-sm text-stone-700 cursor-pointer hover:text-stone-900 transition-colors select-none">
                  <input
                    type="checkbox"
                    checked={!!hideExpandButtons}
                    onChange={(e) => setHideExpandButtons(e.target.checked)}
                    className="rounded text-amber-600 focus:ring-amber-500 cursor-pointer size-4"
                  />
                  Ẩn nút đóng/mở
                </label>
              )}
              {setAutoCollapseLevel && (
                <label className="flex min-h-11 items-center justify-between gap-2 text-sm text-stone-700 cursor-pointer hover:text-stone-900 transition-colors select-none">
                  <span>Số thế hệ</span>
                  <input
                    type="number"
                    min={0}
                    max={99}
                    value={autoCollapseLevel ?? 0}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setAutoCollapseLevel(isNaN(val) ? 0 : val);
                    }}
                    className="w-16 px-2 py-1.5 text-center text-sm border border-stone-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-amber-400"
                  />
                </label>
              )}

              <div className="h-px w-full bg-stone-100 my-1"></div>
              <div className="text-xs font-bold text-stone-400 uppercase tracking-wider mb-1">
                LỌC DỮ LIỆU
              </div>
              <label className="flex min-h-11 items-center gap-3 text-sm text-stone-700 cursor-pointer hover:text-stone-900 transition-colors select-none">
                <input
                  type="checkbox"
                  checked={hideDaughtersInLaw}
                  onChange={(e) => setHideDaughtersInLaw(e.target.checked)}
                  className="rounded text-amber-600 focus:ring-amber-500 cursor-pointer size-4"
                />
                Ẩn dâu
              </label>
              <label className="flex min-h-11 items-center gap-3 text-sm text-stone-700 cursor-pointer hover:text-stone-900 transition-colors select-none">
                <input
                  type="checkbox"
                  checked={hideSonsInLaw}
                  onChange={(e) => setHideSonsInLaw(e.target.checked)}
                  className="rounded text-amber-600 focus:ring-amber-500 cursor-pointer size-4"
                />
                Ẩn rể
              </label>
              <label className="flex min-h-11 items-center gap-3 text-sm text-stone-700 cursor-pointer hover:text-stone-900 transition-colors select-none">
                <input
                  type="checkbox"
                  checked={hideDaughters}
                  onChange={(e) => setHideDaughters(e.target.checked)}
                  className="rounded text-amber-600 focus:ring-amber-500 cursor-pointer size-4"
                />
                Ẩn con gái
              </label>
              <label className="flex min-h-11 items-center gap-3 text-sm text-stone-700 cursor-pointer hover:text-stone-900 transition-colors select-none">
                <input
                  type="checkbox"
                  checked={hideSons}
                  onChange={(e) => setHideSons(e.target.checked)}
                  className="rounded text-amber-600 focus:ring-amber-500 cursor-pointer size-4"
                />
                Ẩn con trai
              </label>
              <label className="flex min-h-11 items-center gap-3 text-sm text-stone-700 cursor-pointer hover:text-stone-900 transition-colors select-none">
                <input
                  type="checkbox"
                  checked={hideMales}
                  onChange={(e) => setHideMales(e.target.checked)}
                  className="rounded text-amber-600 focus:ring-amber-500 cursor-pointer size-4"
                />
                Ẩn nam
              </label>
              <label className="flex min-h-11 items-center gap-3 text-sm text-stone-700 cursor-pointer hover:text-stone-900 transition-colors select-none">
                <input
                  type="checkbox"
                  checked={hideFemales}
                  onChange={(e) => setHideFemales(e.target.checked)}
                  className="rounded text-amber-600 focus:ring-amber-500 cursor-pointer size-4"
                />
                Ẩn nữ
              </label>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Export Button */}
      {canEdit && <ExportButton />}
    </div>,
    portalNode,
  );
}
