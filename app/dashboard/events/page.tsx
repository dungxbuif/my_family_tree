import { MemberListProvider } from "@/context/MemberListContext";
import EventsList from "@/components/EventsList";
import MemberDetailModal from "@/components/modal/MemberDetailModal";
import { currentFamilyPage } from "@/utils/family/browser";

export const metadata = {
  title: "Lịch & Sự kiện gia phả",
};

export default async function EventsPage() {
  const { people } = await currentFamilyPage();
  const [{ persons, role, treeId }, customEvents] = await Promise.all([people.graph(), people.calendar()]);
  return (
    <MemberListProvider key={treeId + role}>
      <div className="flex-1 w-full relative flex flex-col pb-6 md:pb-12">
        <main className="max-w-4xl mx-auto px-3 sm:px-6 lg:px-8 pt-3 sm:pt-6 w-full flex-1">
          <EventsList
            treeId={treeId}
            canEdit={role !== "viewer"}
            persons={persons ?? []}
            customEvents={customEvents ?? []}
          />
        </main>
      </div>

      {/* Modal for member details when clicking an event card */}
      <MemberDetailModal treeId={treeId} role={role} />
    </MemberListProvider>
  );
}
