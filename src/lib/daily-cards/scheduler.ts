import { getDhakaDate } from "@/src/lib/i18n-format";
import { ensureDailyCardFiles } from "./generate";

const schedulerFlag = "__rashikothaDailyCardSchedulerStarted";
type SchedulerGlobal = typeof globalThis & {
  __rashikothaDailyCardSchedulerStarted?: boolean;
};

function delayUntilNextDhakaRun() {
  const now = new Date();
  const nextRun = new Date(`${getDhakaDate()}T18:45:00.000Z`);
  if (nextRun <= now) nextRun.setUTCDate(nextRun.getUTCDate() + 1);
  return nextRun.getTime() - now.getTime();
}

export function startDailyCardScheduler() {
  const globalState = globalThis as SchedulerGlobal;
  if (globalState[schedulerFlag]) return;
  globalState[schedulerFlag] = true;

  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL ??
    `http://127.0.0.1:${process.env.PORT ?? "3000"}`;

  const schedule = (delay: number) => {
    const timer = setTimeout(() => {
      void run();
    }, delay);
    timer.unref();
  };

  const run = async () => {
    const date = getDhakaDate();
    try {
      const result = await ensureDailyCardFiles(date, baseUrl);
      console.info(
        `Daily card images are ready in ${result.directory} (${result.files.length} files).`,
      );
      schedule(delayUntilNextDhakaRun());
    } catch (error) {
      console.error(
        "Daily card image refresh failed; retrying in five minutes:",
        error,
      );
      schedule(5 * 60 * 1000);
    }
  };

  schedule(30 * 1000);
}
