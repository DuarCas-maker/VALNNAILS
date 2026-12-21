export async function register() {
  if (
    process.env.NEXT_RUNTIME === "nodejs" &&
    process.env.START_BACKGROUND_JOBS === "true"
  ) {
    const { startBackground } = await import("./server/background");
    startBackground();
  }
}
