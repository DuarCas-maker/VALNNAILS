import { randomUUID } from "node:crypto";
import type { Provider } from "./provider";
import { googleCalendarReady } from "./google";
import { supabaseStore, type SupabaseStore } from "./supabase";

export function createSupabaseProvider(calendar: Provider, store: SupabaseStore = supabaseStore, calendarReady = googleCalendarReady): Provider {
  return {
    ...calendar,
    ready: async () => await store.ready() && await calendarReady(),
    read: () => store.read(),
    write: state => store.write(state),
    receiptId: async () => randomUUID(),
    upload: receipt => store.upload(receipt),
    download: id => store.download(id),
  };
}
