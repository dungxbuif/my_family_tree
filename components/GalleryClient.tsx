"use client";

import { GalleryItem, PersonOption } from "@/types";
import { useState, useEffect, useMemo } from "react";
import GalleryGrid from "./GalleryGrid";
import UploadModal from "./modal/UploadModal";
import { Plus, User } from "lucide-react";
import { useRouter } from "next/navigation";

export default function GalleryClient({
  treeId,
  initialItems,
  canEdit,
  persons = [],
  events = [],
  initialPersonFilter = "",
}: {
  treeId: string;
  initialItems: GalleryItem[];
  canEdit: boolean;
  persons?: PersonOption[];
  events?: Array<{ id: string; name: string }>;
  initialPersonFilter?: string;
}) {
  const [items, setItems] = useState<GalleryItem[]>(initialItems);
  const [personFilter, setPersonFilter] = useState(initialPersonFilter);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<GalleryItem | null>(null);
  const router = useRouter();

  // Sync with server items when they change
  useEffect(() => {
    // Server-component refreshes replace the authoritative gallery snapshot.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setItems(initialItems);
  }, [initialItems]);

  const filteredItems = useMemo(() => {
    if (!personFilter) return items;
    return items.filter((item) => item.person_id === personFilter);
  }, [items, personFilter]);

  const handleUploadSuccess = () => {
    setIsModalOpen(false);
    setEditingItem(null);
    router.refresh();
  };

  const handleDeleteSuccess = (deletedId: string) => {
    setItems((prev) => prev.filter((item) => item.id !== deletedId));
    router.refresh();
  };

  const handleEdit = (item: GalleryItem) => {
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingItem(null);
  };

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 sm:mb-10">
        <div>
          <h1 tabIndex={-1} data-collection-focus className="title">Phòng trưng bày</h1>
          <p className="text-secondary mt-1 text-sm sm:text-base">
            Lưu giữ những kỷ niệm theo thành viên và các dịp lễ giỗ dòng họ
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {persons.length > 0 && (
            <div className="relative flex-1 sm:flex-none">
              <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-stone-400" />
              <select
                aria-label="Lọc ảnh theo thành viên"
                value={personFilter}
                onChange={(e) => setPersonFilter(e.target.value)}
                className="h-11 w-full sm:w-52 rounded-xl border border-border bg-surface pl-9 pr-3 text-sm font-medium text-stone-700 shadow-xs outline-none focus:border-amber-400"
              >
                <option value="">Tất cả thành viên</option>
                {persons.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name}
                    {p.birth_year ? ` (${p.birth_year})` : ""}
                  </option>
                ))}
              </select>
            </div>
          )}

          {canEdit ? (
            <button onClick={() => setIsModalOpen(true)} className="btn-primary min-h-11 py-2.5 px-4 text-sm">
              <Plus className="size-4" />
              Thêm hình ảnh
            </button>
          ) : (
            <span className="text-secondary">Chỉ xem</span>
          )}
        </div>
      </div>

      <GalleryGrid
        treeId={treeId}
        items={filteredItems}
        canEdit={canEdit}
        onEdit={handleEdit}
        onDeleteSuccess={handleDeleteSuccess}
      />

      {isModalOpen && canEdit && (
        <UploadModal
          treeId={treeId}
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          onSuccess={handleUploadSuccess}
          initialData={editingItem}
          persons={persons}
          events={events}
          defaultPersonId={personFilter || undefined}
        />
      )}
    </>
  );
}
