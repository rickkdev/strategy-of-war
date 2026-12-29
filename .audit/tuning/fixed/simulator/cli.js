import { gzipSync, gunzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import {
  readFileSync,
  readdirSync,
  writeFileSync,
  renameSync,
  mkdirSync,
} from "node:fs";
import { dirname, resolve } from "node:path";
import { batch } from "./batch.js";
import { options } from "./options.js";
import { report } from "./report.js";

function fingerprint(folder) {
  const root = new URL(folder, import.meta.url);
  const hash = createHash("sha256");
  for (const name of readdirSync(root).sort()) {
    if (!name.endsWith(".js") || name.endsWith(".test.js")) continue;
    if (folder === "./" && ["cli.js", "report.js", "batch.js"].includes(name))
      continue;
    hash.update(name).update(readFileSync(new URL(name, root)));
  }
  return hash.digest("hex").slice(0, 16);
}

async function benchmark(runtime) {
  const end = Date.now() + runtime.seconds * 1000;
  for (const [cap, n] of [
    [1, 1],
    [15, 1],
    [300, 1],
    [5, 100],
  ]) {
    const { configs } = options([
      "--max-map",
      String(cap),
      "--runs",
      String(n),
    ]);
    const seconds = (end - Date.now()) / 1000;
    if (seconds <= 0) throw Error("Benchmark deadline reached");
    const { results, ms, workers } = await batch(configs, {
      ...runtime,
      seconds,
    });
    console.log(
      `${n} × ${cap} maps | ${ms} ms | ${workers} workers | ${results.reduce((a, r) => a + (r.cleared ?? 0), 0)} clears | `,
      Object.fromEntries(
        Object.entries(Object.groupBy(results, (r) => r.status)).map(
          ([k, v]) => [k, v.length],
        ),
      ),
    );
    if (results.some((r) => !["cap", "defeat"].includes(r.status)))
      throw Error("Benchmark incomplete");
  }
}

async function main() {
  const args = options(process.argv.slice(2));
  if (args.help) return console.log(args.help);
  if (args.benchmark) {
    const version = fingerprint("../");
    console.log("Game", version, "runner", fingerprint("./"), process.version);
    await benchmark(args);
    if (version !== fingerprint("../"))
      throw Error("Game changed during benchmark");
    return;
  }
  const game = fingerprint("../"),
    runner = fingerprint("./");
  const source = args.compare ?? args.resume;
  let before;
  if (source !== undefined) {
    const bytes = readFileSync(source);
    const saved = JSON.parse(
      (source.endsWith(".gz") ? gunzipSync(bytes) : bytes).toString(),
    );
    if (saved.schema !== 1 || !saved.results?.length || saved.runner !== runner)
      throw Error(
        "Invalid baseline or changed simulator/player. Regenerate on the original game with the current runner.",
      );
    if (args.resume && saved.game !== game)
      throw Error("Game changed. Use --compare instead of --resume");
    if (args.index > saved.results.length)
      throw Error("Index exceeds saved sample");
    if (args.out && resolve(args.out) === resolve(source))
      throw Error("Choose a separate output to preserve the original");
    const rows = args.index ? [saved.results[args.index - 1]] : saved.results;
    args.configs = rows.map((r) => r.config);
    if (args.compare) before = rows;
    else args.previous = rows;
    console.log(`Saved game ${saved.game}, current ${game}, runner ${runner}`);
  }
  const data = await batch(args.configs, args);
  if (game !== fingerprint("../") || runner !== fingerprint("./"))
    throw Error("Source changed during simulation. Discarding mixed results.");
  const incomplete = data.results.some(
    (r) => !["cap", "scenario", "defeat"].includes(r.status),
  );
  const out =
    args.out ??
    (args.resume || incomplete ? "simulator-" + Date.now() + ".json" : null);
  if (out) {
    mkdirSync(dirname(out), { recursive: true });
    const tmp = out + "." + process.pid + ".tmp";
    const json =
      JSON.stringify({
        schema: 1,
        game,
        runner,
        node: process.version,
        ...data,
      }) + "\n";
    writeFileSync(tmp, out.endsWith(".gz") ? gzipSync(json) : json, {
      flag: "wx",
    });
    renameSync(tmp, out);
    console.log("Saved", out);
  }
  const cap = args.configs[0].maxMap ?? Infinity;
  report(
    data.results,
    args.milestones ?? [3, 5, 10, 15].filter((m) => m <= cap),
    before,
  );
  console.log(
    `${data.ms} ms wall, ${data.workers} worker(s), game ${game}, runner ${runner}`,
  );
  if (incomplete) process.exitCode = 2;
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
