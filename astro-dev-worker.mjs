// astro-dev-worker.mjs（由 astro-dev-tui.tsx 自动生成）
import { parentPort, workerData } from "node:worker_threads";
import { pathToFileURL } from "node:url";

globalThis.__astroTuiSink = (msg) => {
  parentPort.postMessage({ type: "log", ...msg });
};

let server = null;

async function start() {
  const astro = await import("astro");
  const t0 = performance.now();
  parentPort.postMessage({ type: "boot" });
  server = await astro.dev({
    root: workerData.root,
    logger: { entrypoint: pathToFileURL(workerData.logger).href },
  });
  const readyMs = Math.round(performance.now() - t0);
  const address = server.address;
  const host = address.address === "::" ? "localhost" : address.address;
  parentPort.postMessage({ type: "ready", readyMs, url: "http://" + host + ":" + address.port });
  server.watcher.on("error", (err) => {
    parentPort.postMessage({ type: "log", level: "error", label: null, message: String(err) });
  });
}

parentPort.on("message", async (msg) => {
  if (msg.type === "stop") {
    try { if (server) { await server.stop(); server = null; } } catch {}
    parentPort.postMessage({ type: "stopped" });
  }
});

start().catch((err) => {
  parentPort.postMessage({ type: "startError", message: String(err) });
});
