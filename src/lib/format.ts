import { DateTime } from "luxon";
import { ZONE } from "./model";
export const money = (value: number) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(value);
export const priceRange = (base: number) =>
  money(base) + " – " + money(Math.round((base * 130) / 100));
export function duration(value: number) {
  const h = Math.floor(value / 60),
    m = value % 60;
  return (
    [h ? h + " h" : "", m ? m + " min" : ""].filter(Boolean).join(" ") ||
    "0 min"
  );
}
export const localDate = (iso: string) =>
  DateTime.fromISO(iso, { zone: ZONE })
    .setLocale("es")
    .toFormat("ccc d 'de' LLL");
export const localTime = (iso: string) =>
  DateTime.fromISO(iso, { zone: ZONE }).toFormat("HH:mm");
