import { readRows, type FamilyPage } from "./read-rows";
import type { PoolClient } from "pg";
import type { GalleryItem, TreeRole } from "@/types";
import { FamilyDataError, uuid } from "./records";
import {
  presignUpload,
  readObject,
  requireUploadedImage,
  type UploadFolder,
  type UploadIdentity,
} from "@/utils/storage/s3";
import type { CustomEventRecord } from "@/utils/eventHelpers";

type Access = <T>(
  write: boolean,
  operation: (client: PoolClient, role: TreeRole) => Promise<T>,
) => Promise<T>;
export type EventDraft = Pick<
  CustomEventRecord,
  | "name"
  | "event_date"
  | "location"
  | "content"
  | "calendar_type"
  | "is_recurring"
  | "lunar_month"
  | "lunar_day"
  | "event_category"
> & { id?: string };
export type GalleryDraft = {
  id?: string;
  title: string;
  description: string;
  eventDate: string;
  imageUrl: string;
  personId?: string | null;
  eventId?: string | null;
};
const missing = () =>
  new FamilyDataError("Không tìm thấy mục này trong cây gia phả.", {
    kind: "unavailable",
  });
export class MediaUploadConflict extends FamilyDataError {}
export class UnavailableImage extends FamilyDataError {}
const invalidImage = () =>
  new UnavailableImage("Ảnh không hợp lệ hoặc chưa được tải lên.");

export const mediaReferenced = `(EXISTS(SELECT FROM gallery_items g WHERE g.tree_id=m.tree_id AND g.image_url=m.object_url)
  OR EXISTS(SELECT FROM persons p WHERE p.tree_id=m.tree_id AND p.avatar_url=m.object_url))`;

// Serialize attachment with cleanup. Only the signer or legacy migration can
// create ownership. A user-supplied URL can never establish it.
export async function requireMedia(
  client: PoolClient,
  tree: string,
  folder: UploadFolder,
  url: string,
) {
  const media = await client.query(
    "SELECT expected_bytes FROM tree_media WHERE tree_id=$1 AND folder=$2 AND object_url=$3 AND cleanup_claim IS NULL FOR SHARE",
    [tree, folder, url],
  );
  if (!media.rowCount) throw invalidImage();
  return media.rows[0].expected_bytes as number | null;
}

export async function requireAttachment(
  client: PoolClient,
  tree: string,
  folder: UploadFolder,
  url: string,
) {
  const size = await requireMedia(client, tree, folder, url);
  try {
    await requireUploadedImage(url, size);
  } catch {
    throw invalidImage();
  }
}

export function familyMedia(actor: string, tree: string, access: Access) {
  return {
    calendar: (page?: FamilyPage) =>
      access(false, (client) =>
        readRows<CustomEventRecord>(
          client,
          "SELECT id,name,content,event_date::text,calendar_type,is_recurring,lunar_month,lunar_day,event_category,location,created_by FROM custom_events WHERE tree_id=$1 ORDER BY event_date,id LIMIT $2 OFFSET $3",
          [tree, page?.limit ?? null, page?.offset ?? 0],
          ["name", "content", "location"],
          page?.maxBytes,
        ),
      ),
    event: (id: string) =>
      access(false, async (client) => {
        const { rows } = await client.query<CustomEventRecord>(
          "SELECT name,content,event_date::text,calendar_type,is_recurring,lunar_month,lunar_day,event_category,location FROM custom_events WHERE tree_id=$1 AND id=$2",
          [tree, id],
        );
        if (!rows.length) throw missing();
        return rows[0];
      }),
    saveEvent: (draft: EventDraft) =>
      access(true, async (client) => {
        if (!draft.name?.trim() || !/^\d{4}-\d\d-\d\d$/.test(draft.event_date))
          throw new FamilyDataError("Vui lòng nhập tên và ngày sự kiện.");
        const calendarType = draft.calendar_type === "lunar" ? "lunar" : "solar";
        const isRecurring = Boolean(draft.is_recurring);
        const lunarMonth =
          calendarType === "lunar" && draft.lunar_month
            ? Math.max(1, Math.min(12, Math.trunc(draft.lunar_month)))
            : null;
        const lunarDay =
          calendarType === "lunar" && draft.lunar_day
            ? Math.max(1, Math.min(30, Math.trunc(draft.lunar_day)))
            : null;
        const validCategories = new Set([
          "gio_chap",
          "ky_niem",
          "hop_ho",
          "le_tet",
          "other",
        ]);
        const eventCategory =
          draft.event_category && validCategories.has(draft.event_category)
            ? draft.event_category
            : "other";
        const values = [
          tree,
          draft.name.trim(),
          draft.event_date,
          draft.location || null,
          draft.content || null,
          calendarType,
          isRecurring,
          lunarMonth,
          lunarDay,
          eventCategory,
        ];
        if (draft.id !== undefined && !uuid.test(draft.id)) throw missing();
        const result = draft.id
          ? await client.query(
              "UPDATE custom_events SET name=$2,event_date=$3,location=$4,content=$5,calendar_type=$6,is_recurring=$7,lunar_month=$8,lunar_day=$9,event_category=$10 WHERE tree_id=$1 AND id=$11 RETURNING id",
              [...values, draft.id],
            )
          : await client.query(
              "INSERT INTO custom_events(tree_id,name,event_date,location,content,calendar_type,is_recurring,lunar_month,lunar_day,event_category,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id",
              [...values, actor],
            );
        if (!result.rowCount) throw missing();
        return result.rows[0].id as string;
      }),
    deleteEvent: (id: string) =>
      access(true, async (client) => {
        if (
          !uuid.test(id) ||
          !(
            await client.query(
              "DELETE FROM custom_events WHERE tree_id=$1 AND id=$2",
              [tree, id],
            )
          ).rowCount
        )
          throw missing();
      }),
    gallery: (page?: FamilyPage) =>
      access(false, (client) =>
        readRows<GalleryItem>(
          client,
          `SELECT g.id,g.tree_id,g.title,g.description,m.object_url AS image_url,g.event_date::text,g.person_id,g.event_id,g.created_at::text,g.created_by
      FROM gallery_items g LEFT JOIN tree_media m ON m.tree_id=g.tree_id AND m.object_url=g.image_url AND m.folder='gallery' AND m.cleanup_claim IS NULL
      WHERE g.tree_id=$1 ORDER BY g.event_date DESC NULLS LAST,g.created_at DESC,g.id LIMIT $2 OFFSET $3`,
          [tree, page?.limit ?? null, page?.offset ?? 0],
          ["title", "description", "image_url"],
          page?.maxBytes,
        ),
      ),
    saveGallery: (draft: GalleryDraft) =>
      access(true, async (client) => {
        if (!draft.title?.trim())
          throw new FamilyDataError("Vui lòng nhập tiêu đề.");
        let original: string | undefined;
        if (draft.id !== undefined) {
          if (!uuid.test(draft.id)) throw missing();
          const record = await client.query(
            "SELECT image_url FROM gallery_items WHERE tree_id=$1 AND id=$2",
            [tree, draft.id],
          );
          if (!record.rowCount) throw missing();
          original = record.rows[0].image_url;
        }
        if (original === draft.imageUrl)
          await requireMedia(client, tree, "gallery", draft.imageUrl);
        else await requireAttachment(client, tree, "gallery", draft.imageUrl);

        let personId: string | null = null;
        if (draft.personId) {
          if (!uuid.test(draft.personId)) throw missing();
          const pCheck = await client.query(
            "SELECT id FROM persons WHERE tree_id=$1 AND id=$2",
            [tree, draft.personId],
          );
          if (!pCheck.rowCount) throw missing();
          personId = draft.personId;
        }
        let eventId: string | null = null;
        if (draft.eventId) {
          if (!uuid.test(draft.eventId)) throw missing();
          const eCheck = await client.query(
            "SELECT id FROM custom_events WHERE tree_id=$1 AND id=$2",
            [tree, draft.eventId],
          );
          if (!eCheck.rowCount) throw missing();
          eventId = draft.eventId;
        }

        const values = [
          tree,
          draft.title.trim(),
          draft.description || null,
          draft.eventDate || null,
          draft.imageUrl,
          personId,
          eventId,
        ];
        if (draft.id) {
          await client.query(
            "UPDATE gallery_items SET title=$2,description=$3,event_date=$4,image_url=$5,person_id=$6,event_id=$7 WHERE tree_id=$1 AND id=$8",
            [...values, draft.id],
          );
          return draft.id;
        }
        // Retrying a completed upload after losing the response returns its item.
        const prior = await client.query(
          "SELECT id FROM gallery_items WHERE tree_id=$1 AND image_url=$2 LIMIT 1",
          [tree, draft.imageUrl],
        );
        if (prior.rowCount) return prior.rows[0].id as string;
        const created = await client.query(
          "INSERT INTO gallery_items(tree_id,title,description,event_date,image_url,person_id,event_id,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id",
          [...values, actor],
        );
        return created.rows[0].id as string;
      }),
    deleteGallery: (id: string) =>
      access(true, async (client) => {
        if (
          !uuid.test(id) ||
          !(
            await client.query(
              "DELETE FROM gallery_items WHERE tree_id=$1 AND id=$2",
              [tree, id],
            )
          ).rowCount
        )
          throw missing();
      }),
    issueUpload: (
      folder: UploadFolder,
      fileName: string,
      type: string,
      size: number,
      identity: Pick<UploadIdentity, "submissionId" | "sha256">,
    ) =>
      access(true, (client) =>
        presignUpload(
          folder,
          fileName,
          type,
          size,
          {
            ...identity,
            actorId: actor,
            treeId: tree,
          },
          async (logicalUrl) => {
            const generationUrl = logicalUrl.replace(
              /(\.[^.]+)$/,
              `-${crypto.randomUUID()}$1`,
            );
            const result = await client.query<{ object_url: string }>(
              `INSERT INTO tree_media(logical_url,object_url,tree_id,folder,expected_bytes,cleanup_after)
             VALUES($1,$2,$3,$4,$5,now()+interval '1 day')
             ON CONFLICT(logical_url) DO UPDATE SET cleanup_after=excluded.cleanup_after
             WHERE tree_media.tree_id=excluded.tree_id AND tree_media.folder=excluded.folder
               AND tree_media.cleanup_claim IS NULL AND tree_media.expected_bytes=excluded.expected_bytes
             RETURNING object_url`,
              [logicalUrl, generationUrl, tree, folder, size],
            );
            if (!result.rowCount)
              throw new MediaUploadConflict(
                "Ảnh đang được cập nhật. Vui lòng thử lại.",
              );
            return result.rows[0].object_url;
          },
        ),
      ),
    readMedia: (url: string, range?: string) =>
      access(false, async (client) => {
        const record = await client.query(
          `SELECT FROM tree_media m WHERE m.tree_id=$1 AND m.object_url=$2 AND m.cleanup_claim IS NULL AND ${mediaReferenced}`,
          [tree, url],
        );
        if (!record.rowCount) throw missing();
        return readObject(url, range);
      }),
  };
}
