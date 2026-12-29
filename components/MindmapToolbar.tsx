import { ChevronsDownUp, ChevronsUpDown } from "lucide-react";
import BaseToolbar, { type BaseToolbarProps } from "./BaseToolbar";

interface MindmapToolbarProps extends BaseToolbarProps {
  setExpandSignal: (val: { type: "expand" | "collapse"; ts: number }) => void;
}

export default function MindmapToolbar({
  setExpandSignal,
  ...baseProps
}: MindmapToolbarProps) {
  return (
    <BaseToolbar {...baseProps}>
      {/* Expand/Collapse Controls */}
      <div className="flex min-h-11 items-center bg-surface shadow-sm border border-stone-200/80 rounded-full overflow-hidden transition-opacity">
        <button
          type="button"
          onClick={() => setExpandSignal({ type: "collapse", ts: Date.now() })}
          aria-label="Thu gọn tất cả"
          className="min-h-11 min-w-11 px-2.5 md:px-4 flex items-center justify-center gap-1.5 hover:bg-stone-100/50 text-stone-600 transition-colors font-medium border-r border-stone-200/60"
          title="Thu gọn tất cả"
        >
          <ChevronsDownUp className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline text-xs sm:text-sm">Thu gọn</span>
        </button>
        <button
          type="button"
          onClick={() => setExpandSignal({ type: "expand", ts: Date.now() })}
          aria-label="Mở rộng tất cả"
          className="min-h-11 min-w-11 px-2.5 md:px-4 flex items-center justify-center gap-1.5 hover:bg-stone-100/50 text-stone-600 transition-colors font-medium"
          title="Mở rộng tất cả"
        >
          <ChevronsUpDown className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline text-xs sm:text-sm">Mở rộng</span>
        </button>
      </div>
    </BaseToolbar>
  );
}
