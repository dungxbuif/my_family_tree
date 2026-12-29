"use client";

import { ArrowLeft, Printer } from "lucide-react";
import Link from "next/link";

export default function PrintBookToolbar() {
  return (
    <div className="print:hidden sticky top-14 md:top-20 z-30 mb-4 flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-3 shadow-soft">
      <Link
        href="/dashboard"
        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-neutral px-3.5 text-sm font-semibold text-stone-700 hover:text-primary transition-colors"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Quay lại
      </Link>

      <button
        type="button"
        onClick={() => window.print()}
        className="btn-primary min-h-11 py-2.5 px-4 text-sm"
      >
        <Printer className="size-4" aria-hidden="true" />
        In / Lưu PDF
      </button>
    </div>
  );
}
