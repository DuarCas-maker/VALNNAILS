export const ADMIN_CHECKOUT_PATH = "/admin?view=checkout";

// OAuth only carries this known destination, never an arbitrary redirect URL.
export function adminDestination(view: unknown) {
  return view === "checkout" ? ADMIN_CHECKOUT_PATH : "/admin";
}
