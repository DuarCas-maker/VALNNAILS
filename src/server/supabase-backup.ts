import type { DataState } from "@/lib/model";
import type { SupabaseStore } from "./supabase";

export interface SupabaseBackup {
  version: 1;
  createdAt: string;
  state: DataState;
  receipts: string[];
  catalogImages?: string[];
}
export async function backupSupabase(store: Pick<SupabaseStore, "read" | "download">, save: (name: string, value: unknown) => Promise<void>) {
  const state = await store.read();
  const receipts = [...new Set(state.payments.map(p => p.receiptId).filter((id): id is string => !!id))];
  for (const id of receipts) {
    const receipt = await store.download(id);
    await save("receipts/" + id + ".json", { id, mime: receipt.mime, bytes: receipt.bytes.toString("base64") });
  }
  const catalogImages = [...new Set((state.categories || []).map(c => c.imageId).filter((id): id is string => !!id))];
  for (const id of catalogImages) {
    const image = await store.download(id);
    await save("catalog-images/" + id + ".json", { id, mime: image.mime, bytes: image.bytes.toString("base64") });
  }
  const manifest: SupabaseBackup = { version: 1, createdAt: new Date().toISOString(), state, receipts, ...(catalogImages.length ? { catalogImages } : {}) };
  // The manifest is the completion marker: a partial backup never looks complete.
  await save("manifest.json", manifest);
  return { receipts: receipts.length, revision: state.revision };
}
