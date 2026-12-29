import { currentFamilyPage } from "@/utils/family/browser";
import GalleryClient from "@/components/GalleryClient";

export const metadata = {
  title: "Phòng trưng bày | Gia Phả",
  description: "Lưu giữ và chia sẻ hình ảnh, kỷ niệm dòng họ",
};

interface GalleryPageProps {
  searchParams: Promise<{ personId?: string }>;
}

export default async function GalleryPage({ searchParams }: GalleryPageProps) {
  const { personId } = await searchParams;
  const { tree, people } = await currentFamilyPage();
  const [items, persons, events] = await Promise.all([
    people.gallery(),
    people.selector(),
    people.calendar(),
  ]);
  return (
    <main className="flex-1 flex flex-col p-4 sm:p-8 max-w-7xl mx-auto w-full min-w-0">
      <GalleryClient
        key={tree.id + tree.role}
        treeId={tree.id}
        initialItems={items}
        canEdit={tree.role !== "viewer"}
        persons={persons}
        events={events.map((ev) => ({ id: ev.id, name: ev.name }))}
        initialPersonFilter={personId || ""}
      />
    </main>
  );
}
