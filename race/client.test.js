import { test } from "node:test";
import assert from "node:assert/strict";
import { raceClient } from "./client.js";
import { raceSessionKey, readTicket, storeTicket } from "./session.js";
import { arrival, canFinish, verdict } from "./standings.js";

test("distance beats arrival, including when a defeated player still leads", () => {
  const a = { name: "A", stage: 8, entered: 17200, dead: false };
  const b = { name: "B", stage: 7, entered: 12000, dead: true };
  const room = { state: "playing", players: [a, b] };
  assert.equal(arrival(a.entered), "07:10");
  assert.equal(canFinish(room, 0), true);
  assert.match(verdict({ ...room, winner: 0 }), /A wins by reaching Map 8/);
  b.stage = 8;
  b.entered = 16600;
  assert.equal(canFinish(room, 0), false);
  assert.match(verdict({ ...room, winner: 1 }), /B wins .*15 seconds earlier/);
  b.entered = a.entered;
  assert.equal(canFinish(room, 0), false);
  assert.match(verdict({ ...room, winner: null }), /Draw/);
  b.entered++;
  assert.equal(canFinish(room, 0), true);
  assert.match(verdict({ ...room, winner: 0 }), /0.025 seconds earlier/);
  assert.equal(canFinish(room, 1), false);
});

test("reload resumes the seat, gates orders on a fresh snapshot and isolates rounds and saves", (t) => {
  const saved = new Map(),
    sent = [],
    received = [];
  let socket, controls;
  const original = globalThis.WebSocket;
  const storage = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
  t.after(() => {
    globalThis.WebSocket = original;
    if (storage) Object.defineProperty(globalThis, "sessionStorage", storage);
    else delete globalThis.sessionStorage;
  });
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: {
      setItem: (k, v) => saved.set(k, v),
      getItem: (k) => saved.get(k) ?? null,
      removeItem: (k) => saved.delete(k),
    },
  });
  globalThis.WebSocket = class {
    static OPEN = 1;
    readyState = 1;
    constructor() {
      socket = this;
    }
    send(data) {
      sent.push(JSON.parse(data));
    }
    deliver(data) {
      this.onmessage({ data: JSON.stringify(data) });
    }
    close() {}
  };
  const make = () =>
    raceClient(
      {
        url: "ws://localhost",
        onSnapshot: (m) => received.push(m),
        onFrame: (m) => received.push(m),
        onLobby() {},
        onExit() {},
      },
      (handlers) => {
        controls = handlers;
        return { entry() {}, wait() {}, update() {}, close() {} };
      },
    );
  saved.set(raceSessionKey, "invalid");
  assert.equal(readTicket(), null);
  const code = "ABCDEF";
  const seat = { type: "seat", code, seat: 1, token: "private" };
  make().open(code);
  controls.connect({ type: "join", code, name: "B" });
  socket.onopen();
  socket.deliver(seat);
  assert.deepEqual([...saved.keys()], [raceSessionKey]);
  const client = make();
  client.open();
  socket.onopen();
  assert.deepEqual(sent.at(-1), {
    type: "resume",
    code,
    version: 1,
    token: "private",
  });
  socket.deliver(seat);
  const room = {
    type: "room",
    code,
    state: "playing",
    round: 2,
    players: [{}, {}],
  };
  socket.deliver(room);
  const snapshot = { type: "snapshot", round: 2, tick: 20, seq: 7 };
  socket.deliver({ ...snapshot, round: 1 });
  client.action({});
  assert.equal(sent.length, 2);
  socket.deliver(snapshot);
  client.action({ type: "move" });
  assert.deepEqual(sent.at(-1), {
    type: "action",
    round: 2,
    seq: 8,
    action: { type: "move" },
  });
  const frame = { type: "frame", round: 2, tick: 24 };
  socket.deliver({ ...frame, round: 1 });
  socket.deliver(frame);
  socket.deliver(frame);
  socket.deliver({ ...room, players: [{}, { dead: true }] });
  client.action({});
  socket.deliver({ ...room, state: "lobby" });
  socket.deliver(snapshot);
  assert.deepEqual(received, [snapshot, frame]);
  assert.equal(sent.length, 3);
  controls.leave();
  assert.equal(sent.at(-1).type, "leave");
  assert.equal(saved.size, 0);
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    get() {
      throw new Error("disabled");
    },
  });
  assert.equal(readTicket(), null);
  assert.doesNotThrow(() => storeTicket({ code, token: "private" }));
});
