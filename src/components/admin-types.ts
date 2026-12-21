import type { AdminCommand } from "@/lib/validation";
export type SaveCommand = (command: AdminCommand) => Promise<boolean>;
