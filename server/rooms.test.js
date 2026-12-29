import { test } from "node:test";
import assert from "node:assert/strict";
import { EventEmitter, once } from "node:events";
import { WebSocket } from "ws";
import { deserialize } from "@ungap/structured-clone";
import { createRooms } from "./rooms.js";
import { serve } from "./index.js";
import { winner } from "./match.js";

const parse = (data) => deserialize(JSON.parse(data));

const game = {
  raceRanks: (_, ranks = {}) => ranks,
  createRun: ({ seed, ranks }) => ({
    seed,
    ranks,
    ticks: 0,
    stage: 1,
    phase: 1,
  }),
  tickRun(run) {
    run.ticks++;
  },
  commandRun(run, action) {
    if (action.type === "advance") run.stage++;
    else if (action.type === "expand") run.phase++;
    else return false;
    return true;
  },
  summary: ({ stage, phase, ticks }) => ({
    stage,
    phase,
    dead: ticks === 2000,
  }),
};

function setup() {
  let time = 0;
  const rooms = createRooms(game, () => time);
  function client() {
    const socket = new EventEmitter();
    socket.readyState = 1;
    socket.send = (data) => {
      const msg = JSON.parse(data);
      socket[msg.type] = msg;
    };
    socket.close = () => socket.emit("close");
    socket.request = (type, fields) =>
      socket.emit("message", JSON.stringify({ type, version: 1, ...fields }));
    rooms.connect(socket, "localhost");
    return socket;
  }
  const host = client(),
    guest = client();
  host.request("create", { name: "A" });
  const { code } = host.seat;
  guest.request("join", { code, name: "B" });
  function step(ms) {
    time += ms;
    rooms.tick();
  }
  function start() {
    for (const p of [host, guest]) p.request("ready", { ready: true });
    host.request("start");
    step(3000);
  }
  return { host, guest, client, code, step, start };
}

test("capacity, host control, stale readiness and duplicate start", () => {
  const { host, guest, code, client, start } = setup();
  const third = client();
  third.request("join", { code, name: "C" });
  assert.match(third.error.message, /full/);
  guest.request("settings", { mode: "all" });
  assert.match(guest.error.message, /host/);
  const { revision } = host.room;
  host.request("ready", { ready: true });
  host.request("settings", { mode: "custom", ranks: { test: 2 } });
  guest.request("ready", { ready: true, revision });
  assert.deepEqual(
    host.room.players.map((p) => p.ready),
    [false, false],
  );
  start();
  host.request("start");
  assert.match(host.error.message, /already/);
  assert.equal(host.room.round, 1);
  assert.deepEqual(parse(host.snapshot.data), parse(guest.snapshot.data));
  assert.equal(JSON.stringify(guest.room).includes(host.seat.token), false);
});

test("ordered private commands, first entry, frozen leader and rematch", () => {
  const { host, guest, start, step } = setup();
  start();
  step(100);
  const input = { round: 1, seq: 1, action: { type: "advance" } };
  host.request("action", input);
  host.request("action", input);
  host.request("action", { ...input, round: 0, seq: 2 });
  step(100);
  assert.deepEqual(host.frame.actions, [{ tick: 4, action: input.action }]);
  assert.deepEqual(guest.frame.actions, []);
  host.request("action", { ...input, seq: 2, action: { type: "expand" } });
  assert.equal(host.room.players[0].phase, 2);
  assert.equal(host.room.players[0].entered, 4);
  host.request("finish");
  guest.request("action", input);
  guest.request("finish");
  assert.equal(host.room.winner, 0);
  host.request("rematch");
  assert.equal(guest.room.state, "lobby");
  assert.equal(host.room.players[0].stage, undefined);
  start();
  host.request("action", input);
  step(50000);
  assert.equal(guest.room.state, "results");
  assert.equal(guest.room.winner, null);
});

test("distance precedes time and identical arrivals draw", () => {
  const score = (stage, entered) => ({ stage, entered });
  assert.equal(winner([score(8, 430), score(7, 300)]), 0);
  assert.equal(winner([score(8, 430), score(8, 415)]), 1);
  assert.equal(winner([score(8, 430), score(8, 430)]), null);
});

test("resume requires the private token and timeout transfers control", () => {
  const { host, guest, start, step, client, code } = setup();
  start();
  host.close();
  step(2000);
  const back = client();
  back.request("resume", { code, token: "bad" });
  assert.ok(back.error);
  back.request("resume", { code, token: host.seat.token });
  assert.equal(back.seat.seat, 0);
  assert.equal(parse(back.snapshot.data).ticks, 80);
  back.close();
  step(30000);
  assert.equal(guest.room.host, 1);
  assert.equal(guest.room.players[0].dead, true);
  guest.request("finish");
  guest.request("rematch");
  assert.equal(guest.room.players[0], null);
  guest.close();
  step(30000);
  const late = client();
  late.request("join", { code, name: "C" });
  assert.match(late.error.message, /expired/);
});

test("local websocket race with two clients", async (t) => {
  const server = serve(game, 0, "127.0.0.1");
  t.after(() => {
    for (const socket of server.clients) socket.terminate();
    server.close();
  });
  await once(server, "listening");
  async function connect() {
    const socket = new WebSocket("ws://127.0.0.1:" + server.address().port);
    await once(socket, "open");
    const messages = new EventEmitter();
    socket.on("message", (data) => {
      const msg = JSON.parse(data);
      messages.emit(msg.type, msg);
    });
    return {
      send: (type, fields) =>
        socket.send(JSON.stringify({ type, version: 1, ...fields })),
      next: async (type) =>
        (await once(messages, type, { signal: AbortSignal.timeout(6000) }))[0],
      close: () => socket.close(),
    };
  }
  const a = await connect(),
    b = await connect();
  a.send("create", { name: "A" });
  const { code, token } = await a.next("seat");
  b.send("join", { code, name: "B" });
  await Promise.all([a.next("room"), b.next("room")]);
  const times = [];
  for (let i = 0; i < 100; i++) {
    const start = performance.now();
    a.send("settings", { mode: "custom", ranks: { test: i % 3 } });
    const [room] = await Promise.all([b.next("room"), a.next("room")]);
    times.push(performance.now() - start);
    assert.equal(room.ranks.test, i % 3);
  }
  t.diagnostic("Settings p95 ms " + times.sort((x, y) => x - y)[94].toFixed(2));
  for (const p of [a, b]) {
    p.send("ready", { ready: true });
    await Promise.all([a.next("room"), b.next("room")]);
  }
  a.send("start");
  const rooms = await Promise.all([a.next("room"), b.next("room")]);
  assert.deepEqual(rooms[0], rooms[1]);
  assert.equal(rooms[0].countdown, 3);
  const snapshots = await Promise.all([a.next("snapshot"), b.next("snapshot")]);
  assert.deepEqual(snapshots[0], snapshots[1]);
  a.close();
  await b.next("frame");
  const back = await connect();
  back.send("resume", { code, token });
  assert.ok((await back.next("snapshot")).tick >= 4);
  back.send("action", { round: 1, seq: 1, action: { type: "advance" } });
  await back.next("room");
  back.send("finish");
  await back.next("room");
  b.send("finish");
  assert.equal((await back.next("room")).winner, 0);
});

test("invalid requests and repeated joins are rejected", () => {
  const { client, code, step } = setup();
  const third = client();
  third.request("join", { code, name: "C", version: 2 });
  assert.match(third.error.message, /version/);
  third.request("join", { code, name: "  " });
  assert.match(third.error.message, /name/);
  for (let i = 0; i < 30; i++) third.request("join", { code, name: "C" });
  assert.match(third.error.message, /attempts/);
  step(60000);
  third.request("join", { code, name: "C" });
  assert.match(third.error.message, /full/);
});

test("explicit departure during countdown releases the seat and cancels the start", () => {
  const { host, guest, step } = setup();
  for (const p of [host, guest]) p.request("ready", { ready: true });
  host.request("start");
  host.request("leave");
  step(3000);
  assert.equal(guest.room.state, "lobby");
  assert.equal(guest.room.host, 1);
  assert.equal(guest.room.players[0], null);
  assert.equal(guest.room.players[1].ready, false);
});
