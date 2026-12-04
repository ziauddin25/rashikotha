export async function register() {
  if (process.env.NEXT_RUNTIME === "edge" || process.env.VERCEL) return;

  const { startDailyCardScheduler } =
    await import("./src/lib/daily-cards/scheduler");
  startDailyCardScheduler();
}
