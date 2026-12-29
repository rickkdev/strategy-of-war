import { Worker, parentPort } from "node:worker_threads";
import { once } from "node:events";
import { simulate } from "./run.js";

if (parentPort) {
  parentPort.on("message", ({ config, control }) => {
    parentPort.postMessage(simulate(config, control));
  });
}

export async function batch(
  configs,
  { workers, seconds, trace, previous = [] },
) {
  const started = performance.now();
  const deadline = seconds ? Date.now() + seconds * 1000 : Infinity;
  const stop = new Int32Array(new SharedArrayBuffer(4));
  const interrupt = () => Atomics.store(stop, 0, 1);
  process.on("SIGINT", interrupt);
  const control = { deadline, stop, trace };
  const results = configs.map((config, i) => {
    const row = previous[i];
    return ["cap", "defeat", "scenario"].includes(row?.status) ? row : null;
  });
  const threads = [];
  let cursor = 0;
  async function work(worker) {
    while (cursor < configs.length && Date.now() < deadline && !stop[0]) {
      const index = cursor++;
      if (results[index]) continue;
      worker.postMessage({ config: configs[index], control });
      [results[index]] = await once(worker, "message");
    }
  }
  try {
    for (let i = 0; i < Math.min(workers, configs.length); i++)
      threads.push(
        new Worker(new URL("./batch.js", import.meta.url), { execArgv: [] }),
      );
    await Promise.all(threads.map(work));
  } finally {
    await Promise.all(threads.map((w) => w.terminate()));
    process.off("SIGINT", interrupt);
  }
  for (const [i, config] of configs.entries())
    results[i] ??= {
      config,
      status: stop[0] ? "interrupted" : "timeout",
      reached: 0,
      maps: [],
      events: [],
    };
  return {
    results,
    ms: Math.round(performance.now() - started),
    workers: threads.length,
  };
}
