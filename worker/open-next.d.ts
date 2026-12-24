declare module "../.open-next/worker.js" {
  interface OpenNextWorkerHandler {
    fetch: (
      request: Request,
      env: Record<string, unknown>,
      ctx: {
        waitUntil: (promise: Promise<unknown>) => void;
        passThroughOnException?: () => void;
      }
    ) => Response | Promise<Response>;
  }

  const handler: OpenNextWorkerHandler;
  export default handler;
}
