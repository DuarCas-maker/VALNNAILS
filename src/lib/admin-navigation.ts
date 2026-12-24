export const ADMIN_CHECKOUT_PATH = "/admin?view=checkout";
export const ADMIN_UNPAID_RECORDS_PATH = "/admin?view=unpaid-records";

export function adminView(view: unknown) {
  return view === "checkout" || view === "unpaid-records" ? view : undefined;
}

// OAuth only carries this known destination, never an arbitrary redirect URL.
export function adminDestination(view: unknown) {
  return view === "checkout" ? ADMIN_CHECKOUT_PATH : view === "unpaid-records" ? ADMIN_UNPAID_RECORDS_PATH : "/admin";
}
