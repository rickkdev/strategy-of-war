import { randomBytes, randomInt } from "node:crypto";
import {
  advance,
  command,
  snapshot,
  startMatch,
  STEP,
  winner,
} from "./match.js";

function send(player, message) {
  const socket = player?.socket;
  if (socket?.readyState !== 1) return;
  if (socket.bufferedAmount > 4 * 1024 * 1024) return socket.terminate();
  socket.send(JSON.stringify(message));
}

function resetReady(room) {
  room.revision++;
  for (const player of room.players) if (player) player.ready = false;
}

function publish(room) {
  if (room.state === "playing" && room.players.every((p) => p.score.dead)) {
    room.state = "results";
    room.winner = winner(room.players.map((p) => p.score));
    for (const player of room.players) player.run = null;
  }
  const {
    code,
    host,
    mode,
    ranks,
    round,
    state,
    countdown,
    winner: result,
    revision,
  } = room;
  const players = room.players.map(
    (p) =>
      p && {
        name: p.name,
        connected: !!p.socket,
        ready: p.ready,
        ...p.score,
      },
  );
  for (const p of room.players)
    send(p, {
      type: "room",
      code,
      host,
      players,
      mode,
      ranks,
      round,
      state,
      countdown,
      winner: result,
      revision,
    });
}

function finish(player) {
  if (!player.score.dead)
    player.score = { ...player.score, dead: true, status: "finished" };
}

function remove(room, player) {
  player.socket = null;
  player.token = null;
  player.expires = null;
  if (room.state === "countdown") {
    room.state = "lobby";
    room.countdown = 0;
  }
  if (room.state === "lobby") {
    room.players[room.players.indexOf(player)] = null;
    resetReady(room);
  } else if (room.state === "playing") finish(player);
  if (!room.players[room.host]?.token) room.host = 1 - room.host;
}

export function createRooms(game, now = () => performance.now()) {
  const rooms = new Map();
  const attempts = new Map();

  function cleanup(room) {
    if (room.players.every((p) => !p?.token)) rooms.delete(room.code);
    else publish(room);
  }

  function tick() {
    const time = now();
    for (const [ip, limit] of attempts)
      if (limit.until <= time) attempts.delete(ip);
    for (const room of rooms.values()) {
      for (const p of room.players) {
        if (p?.expires && time >= p.expires) {
          remove(room, p);
          cleanup(room);
        }
      }
      if (room.state === "countdown") {
        const seconds = Math.max(0, Math.ceil((room.next - time) / 1000));
        if (seconds === room.countdown) continue;
        room.countdown = seconds;
        if (!seconds) startMatch(room, game);
        publish(room);
        if (!seconds) {
          for (const p of room.players) send(p, snapshot(room, p));
          room.next += STEP;
        }
      }
      while (room.state === "playing" && time >= room.next) {
        room.next += STEP;
        if (advance(room, game, send)) publish(room);
      }
    }
  }

  function connect(socket, ip) {
    let room, player;
    const error = (message) => send({ socket }, { type: "error", message });

    function enter(msg) {
      const limit = attempts.get(ip) ?? { count: 0, until: now() + 60000 };
      attempts.set(ip, limit);
      if (++limit.count > 30)
        return error("Too many attempts. Try again in a minute.");
      if (msg.version !== 1)
        return error("Incompatible game version. Reload the game.");
      let code =
        typeof msg.code === "string" ? msg.code.trim().toUpperCase() : "";
      let target = rooms.get(code);
      if (msg.type !== "create" && !target)
        return error("Room expired or code invalid.");
      if (msg.type === "resume") {
        const found = target.players.find(
          (p) => p?.token && p.token === msg.token,
        );
        if (!found || (found.expires && found.expires <= now()))
          return error("Seat expired or token invalid.");
        const previous = found.socket;
        found.socket = socket;
        previous?.close(4001, "Seat opened in another tab");
        player = found;
        player.expires = null;
      } else {
        const name = typeof msg.name === "string" && msg.name.trim();
        if (!name || name.length > 24 || /[\p{Cc}\p{Bidi_Control}]/u.test(name))
          return error("Enter a name of 1–24 characters.");
        if (msg.type === "create") {
          do {
            code = Array.from(
              { length: 6 },
              () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[randomInt(32)],
            ).join("");
          } while (rooms.has(code));
          target = {
            code,
            players: [null, null],
            host: 0,
            mode: "random",
            ranks: game.raceRanks("random"),
            state: "lobby",
            round: 0,
            revision: 0,
            countdown: 0,
            winner: null,
          };
          rooms.set(code, target);
        }
        const seat = target.players.indexOf(null);
        if (seat < 0 || target.state !== "lobby")
          return error("Room full or race already started.");
        player = { name, socket, token: randomBytes(24).toString("hex") };
        target.players[seat] = player;
        resetReady(target);
      }
      room = target;
      send(player, {
        type: "seat",
        code,
        seat: room.players.indexOf(player),
        token: player.token,
      });
      publish(room);
      if (room.state === "playing" && !player.score.dead)
        send(player, snapshot(room, player));
    }

    function receive(msg) {
      if (!msg || typeof msg.type !== "string")
        return error("Invalid request.");
      if (!player) {
        if (["create", "join", "resume"].includes(msg.type)) return enter(msg);
        return error("Join a room first.");
      }
      if (player.socket !== socket) return;
      if (msg.type === "leave") {
        remove(room, player);
        player = null;
        return cleanup(room);
      }
      if (msg.round !== undefined && msg.round !== room.round) return;
      if (msg.type === "action") {
        if (command(room, player, msg, game)) publish(room);
        return;
      }
      const host = room.players[room.host] === player;
      if (msg.type === "finish" && room.state === "playing") finish(player);
      else if (msg.type === "rematch" && host && room.state === "results") {
        room.state = "lobby";
        room.winner = null;
        room.players = room.players.map((p) => {
          if (!p.token) return null;
          p.score = null;
          return p;
        });
        resetReady(room);
      } else if (room.state !== "lobby") return error("Race already started.");
      else if (msg.type === "ready" && typeof msg.ready === "boolean") {
        if (msg.revision !== undefined && msg.revision !== room.revision)
          return error("Settings changed.");
        player.ready = msg.ready;
      } else if (!host) return error("Only the host can do that.");
      else if (msg.type === "settings") {
        const { mode, ranks = {} } = msg;
        if (
          !["random", "custom", "all"].includes(mode) ||
          !ranks ||
          typeof ranks !== "object" ||
          Array.isArray(ranks) ||
          Object.values(ranks).some((n) => !Number.isSafeInteger(n) || n < 0)
        )
          return error("Invalid race settings.");
        room.ranks = game.raceRanks(mode, ranks);
        room.mode = mode;
        resetReady(room);
      } else if (
        msg.type === "start" &&
        room.players.every((p) => p?.socket && p.ready)
      ) {
        room.state = "countdown";
        room.round++;
        room.countdown = 3;
        room.next = now() + 3000;
      } else return error("Invalid request or players not ready.");
      publish(room);
    }

    socket.on("message", (data) => {
      try {
        receive(JSON.parse(data));
      } catch {
        error("Invalid request.");
      }
    });
    socket.on("close", () => {
      if (player?.socket !== socket) return;
      player.socket = null;
      player.expires = now() + 30000;
      if (room.state === "lobby") resetReady(room);
      publish(room);
    });
    socket.on("error", () => socket.terminate());
  }
  return { connect, tick };
}
