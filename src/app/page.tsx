import { publicInfo } from "@/server/public";
import { initialState } from "@/lib/catalog";
import { Booking } from "@/components/booking";
export const dynamic = "force-dynamic";
export default async function Home() {
  let info;
  try {
    info = await publicInfo();
  } catch {
    const state = initialState();
    info = {
      name: state.settings.name,
      services: state.services,
      leadHours: 24,
      horizonDays: 7,
      stepMin: 30,
      bufferMin: 15,
      available: false,
      demo: false,
    };
  }
  return <Booking info={info} />;
}
