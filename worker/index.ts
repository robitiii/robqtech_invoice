// @ts-ignore -- Generated at build time by `opennextjs-cloudflare build` (absent on clean Vercel checkouts)
import openNextWorker from "../.open-next/worker.js";

interface WorkerExecutionContext {
  waitUntil: (promise: Promise<unknown>) => void;
  passThroughOnException?: () => void;
}

interface ScheduledController {
  cron: string;
  scheduledTime: number;
}

interface WorkerEnv extends Record<string, unknown> {
  CRON_SECRET?: string;
}

const worker = {
  async fetch(
    request: Request,
    env: WorkerEnv,
    ctx: WorkerExecutionContext
  ): Promise<Response> {
    return openNextWorker.fetch(request, env, ctx);
  },

  async scheduled(
    controller: ScheduledController,
    env: WorkerEnv,
    ctx: WorkerExecutionContext
  ): Promise<void> {
    const cronSecret =
      typeof env.CRON_SECRET === "string" ? env.CRON_SECRET.trim() : "";

    if (!cronSecret) {
      console.warn(
        JSON.stringify({
          event: "cron_skipped",
          reason: "CRON_SECRET not configured",
          cron: controller.cron,
        })
      );
      return;
    }

    const internalRequest = new Request(
      "https://invoice.robqtech.co.za/api/cron/reminders",
      {
        method: "GET",
        headers: {
          authorization: `Bearer ${cronSecret}`,
          "x-cf-cron": controller.cron,
        },
      }
    );

    ctx.waitUntil(
      (async () => {
        try {
          const response = await openNextWorker.fetch(
            internalRequest,
            env,
            ctx
          );
          console.info(
            JSON.stringify({
              event: "cron_completed",
              cron: controller.cron,
              status: response.status,
              ok: response.ok,
            })
          );
        } catch (err) {
          console.error(
            JSON.stringify({
              event: "cron_failed",
              cron: controller.cron,
              error: err instanceof Error ? err.message : String(err),
            })
          );
        }
      })()
    );
  },
};

export default worker;
