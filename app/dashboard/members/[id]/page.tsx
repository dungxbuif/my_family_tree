import { HeritagePageHero } from "@/components/heritage";
import DeleteMemberButton from "@/components/DeleteMemberButton";
import MemberDetailContent from "@/context/MemberDetailContent";
import { currentFamilyPage } from "@/utils/family/browser";
import { GitBranch, Pencil } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function MemberDetailPage({ params }: PageProps) {
  const { id } = await params;

  const { people } = await currentFamilyPage();
  const detail = await people.detail(id);
  if (!detail) notFound();
  const { person, privateData, role } = detail;
  const selfPersonId = "selfPersonId" in detail ? (detail.selfPersonId ?? null) : null;
  const kinshipFromMe = "kinshipFromMe" in detail ? (detail.kinshipFromMe ?? null) : null;
  const galleryItems = "galleryItems" in detail ? (detail.galleryItems ?? []) : [];
  const isOwner = role === "owner";
  const canEdit = role !== "viewer";

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 pb-6 pt-3 sm:px-6 md:pb-8 md:pt-4 lg:px-8">
      <HeritagePageHero title="Hồ sơ thành viên" backHref="/dashboard/members?view=list" />

      <main className="relative z-10 w-full flex-1 py-4 sm:py-6">
        <div className="overflow-hidden rounded-[20px] border border-border bg-surface shadow-soft">
          <MemberDetailContent
            person={person}
            privateData={privateData}
            isOwner={isOwner}
            canEdit={canEdit}
            selfPersonId={selfPersonId}
            kinshipFromMe={kinshipFromMe}
            galleryItems={galleryItems}
          />
        </div>
        {canEdit && (
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Link href={`/dashboard/members/${id}/edit`} className="btn min-h-13 border-amber-500 text-primary"><Pencil className="size-5" />Chỉnh sửa</Link>
            <Link href="#relationships" className="btn-primary min-h-13"><GitBranch className="size-5" />Thêm quan hệ</Link>
            <DeleteMemberButton memberId={id} treeId={person.tree_id} className="col-span-2" />
          </div>
        )}
      </main>
    </div>
  );
}
