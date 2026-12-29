"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart2,
  BookOpen,
  CalendarDays,
  ChevronDown,
  Database,
  GitMerge,
  Image as ImageIcon,
  Menu,
  Network,
  Type,
  UserCircle,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import LogoutButton from "./LogoutButton";
import { useUser } from "./UserProvider";

export default function HeaderMenu() {
  const { user, profile, treeRole } = useUser();
  const isSuperAdmin = profile?.is_active && profile.is_super_admin;
  const userEmail = user?.email;
  const [isOpen, setIsOpen] = useState(false);
  const [largeText, setLargeText] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem("gp_text_scale") === "large";
        setLargeText(saved);
        if (saved) document.documentElement.dataset.textScale = "large";
      } catch {
        // ignore storage errors
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const toggleLargeText = () => {
    setLargeText((prev) => {
      const next = !prev;
      try {
        if (next) {
          document.documentElement.dataset.textScale = "large";
          localStorage.setItem("gp_text_scale", "large");
        } else {
          delete document.documentElement.dataset.textScale;
          localStorage.removeItem("gp_text_scale");
        }
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? "Đóng menu tài khoản" : "Mở menu tài khoản"}
        aria-expanded={isOpen}
        className="relative flex min-h-11 min-w-11 items-center justify-center rounded-full border border-[var(--color-border)] bg-white text-[var(--color-primary)] transition-colors hover:bg-[var(--color-primary-soft)]"
      >
        <Menu className="size-5" aria-hidden="true" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className="absolute right-0 mt-2 w-60 max-w-[calc(100vw-1.5rem)] bg-surface rounded-3xl shadow-soft border border-border py-2 z-50 overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-stone-100 bg-stone-50/50">
              <div className="flex items-center gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-soft)] font-bold text-[var(--color-primary)]">
                  {userEmail ? userEmail.charAt(0).toUpperCase() : <UserCircle className="size-5" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">Tài khoản</p>
                  <p className="truncate text-sm font-medium text-stone-900">{userEmail}</p>
                </div>
                <ChevronDown className={`size-4 text-stone-400 transition-transform ${isOpen ? "rotate-180" : ""}`} />
              </div>
            </div>

            <div className="py-1">
              <Link
                href="/dashboard"
                onClick={() => setIsOpen(false)}
                className="flex min-h-11 items-center gap-2.5 px-4 py-2 text-sm font-medium text-stone-700 hover:text-amber-700 hover:bg-amber-50 transition-colors"
              >
                <Network className="size-4 shrink-0" />
                Bảng điều khiển
              </Link>

              <Link
                href="/dashboard/members?view=tree"
                onClick={() => setIsOpen(false)}
                className="flex min-h-11 items-center gap-2.5 px-4 py-2 text-sm font-medium text-stone-700 hover:text-amber-700 hover:bg-amber-50 transition-colors"
              >
                <Network className="size-4 shrink-0" />
                Cây gia phả
              </Link>

              <Link
                href="/dashboard/events"
                onClick={() => setIsOpen(false)}
                className="flex min-h-11 items-center gap-2.5 px-4 py-2 text-sm font-medium text-stone-700 hover:text-amber-700 hover:bg-amber-50 transition-colors"
              >
                <CalendarDays className="size-4 shrink-0" />
                Lịch &amp; Sự kiện
              </Link>

              <Link
                href="/dashboard/kinship"
                onClick={() => setIsOpen(false)}
                className="flex min-h-11 items-center gap-2.5 px-4 py-2 text-sm font-medium text-stone-700 hover:text-amber-700 hover:bg-amber-50 transition-colors"
              >
                <GitMerge className="size-4 shrink-0" />
                Tra cứu danh xưng
              </Link>

              <Link
                href="/dashboard/stats"
                onClick={() => setIsOpen(false)}
                className="flex min-h-11 items-center gap-2.5 px-4 py-2 text-sm font-medium text-stone-700 hover:text-amber-700 hover:bg-amber-50 transition-colors"
              >
                <BarChart2 className="size-4 shrink-0" />
                Thống kê
              </Link>

              <Link
                href="/dashboard/gallery"
                onClick={() => setIsOpen(false)}
                className="flex min-h-11 items-center gap-2.5 px-4 py-2 text-sm font-medium text-stone-700 hover:text-amber-700 hover:bg-amber-50 transition-colors"
              >
                <ImageIcon className="size-4 shrink-0" />
                Thư viện ảnh
              </Link>

              <Link
                href="/dashboard/print"
                onClick={() => setIsOpen(false)}
                className="flex min-h-11 items-center gap-2.5 px-4 py-2 text-sm font-medium text-stone-700 hover:text-amber-700 hover:bg-amber-50 transition-colors"
              >
                <BookOpen className="size-4 shrink-0" />
                In Sách Gia Phả
              </Link>

              <button
                type="button"
                onClick={toggleLargeText}
                aria-pressed={largeText}
                className="flex min-h-11 w-full items-center justify-between gap-2 px-4 py-2 text-sm font-medium text-stone-700 hover:text-amber-700 hover:bg-amber-50 transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <Type className="size-4 shrink-0" />
                  Cỡ chữ lớn
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    largeText
                      ? "bg-primary text-white"
                      : "bg-stone-100 text-stone-500"
                  }`}
                >
                  {largeText ? "Bật" : "Tắt"}
                </span>
              </button>

              {isSuperAdmin && (
                // Open a document so browser Back also triggers the form's unload guard.
                <a
                  href="/dashboard/users"
                  className="flex min-h-11 items-center gap-2.5 px-4 py-2 text-sm font-medium text-primary hover:bg-primary-soft"
                >
                  <Users className="size-5 shrink-0" aria-hidden="true" />
                  Quản lý người dùng
                </a>
              )}

              {(treeRole === "owner" || treeRole === "editor") && (
                  <Link
                    href="/dashboard/lineage"
                    onClick={() => setIsOpen(false)}
                    className="flex min-h-11 items-center gap-2.5 px-4 py-2 text-sm font-medium text-stone-700 hover:text-amber-700 hover:bg-amber-50 transition-colors"
                  >
                    <Network className="size-4 shrink-0" />
                    Thứ tự gia phả
                  </Link>

              )}
              {treeRole === "owner" && (
                  <Link
                    href="/dashboard/data"
                    onClick={() => setIsOpen(false)}
                    className="flex min-h-11 items-center gap-2.5 px-4 py-2 text-sm font-medium text-stone-700 hover:text-teal-700 hover:bg-teal-50 transition-colors"
                  >
                    <Database className="size-4 shrink-0" />
                    Sao lưu & Phục hồi
                  </Link>
              )}

              <div className="h-px bg-stone-100 my-1 mx-4" />

              <LogoutButton />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
