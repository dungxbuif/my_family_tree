"use server";

import { revalidatePath } from "next/cache";
import { changeFamily, currentPeople } from "@/utils/family/browser";
import type { EventDraft } from "@/utils/family/media";

import { FamilyDataError } from "@/utils/family/records";

export async function saveCustomEvent(draft: EventDraft, treeId: string) {
  const res = await changeFamily("/dashboard/events", async () => ({
    id: await (await currentPeople(treeId)).saveEvent(draft),
  }));
  if (!("error" in res)) revalidatePath("/dashboard");
  return res;
}

export async function deleteCustomEvent(id: string, treeId: string) {
  const res = await changeFamily("/dashboard/events", async () => {
    await (await currentPeople(treeId)).deleteEvent(id);
    return {};
  });
  if (!("error" in res)) revalidatePath("/dashboard");
  return res;
}

export async function exportData(treeId: string, root?: string) {
  try {
    return await (await currentPeople(treeId)).exportBackup(root);
  } catch (error) {
    return {
      error:
        error instanceof FamilyDataError
          ? error.message
          : "Không thể xuất dữ liệu.",
    };
  }
}
