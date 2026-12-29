import { lobby } from "./lobby.js";

export const raceSessionKey = "strategy-race";

export function raceClient(
  { url, onSnapshot, onFrame, onExit, onLobby },
  createView = lobby,
) {
  let socket, ticket, room, retry, timeout, seq, tick, seat;
  function playing() {
    return room?.state === "playing" && !room.players[seat].dead;
  }
  const view = createView({ connect, send, leave });

  function stop() {
    clearTimeout(retry);
    clearTimeout(timeout);
    const previous = socket;
    socket = null;
    previous?.close();
    room = null;
    tick = null;
  }

  function send(message) {
    if (socket?.readyState === WebSocket.OPEN)
      socket.send(JSON.stringify(message));
  }

  function leave() {
    send({ type: "leave" });
    stop();
    ticket = null;
    sessionStorage.removeItem(raceSessionKey);
    view.close();
    onExit();
  }

  function connect(request) {
    stop();
    onLobby();
    view.wait(
      ticket ? "Reconnecting… The race clock keeps running." : "Connecting…",
    );
    let ws;
    try {
      ws = new WebSocket(url);
    } catch {
      view.entry(
        request.code,
        request.name,
        "Race service unavailable. Return to solo or try again.",
      );
      return;
    }
    socket = ws;
    timeout = setTimeout(() => ws.close(), 6000);
    ws.onopen = () => {
      if (socket === ws) send({ ...request, version: 1 });
    };
    ws.onclose = () => {
      if (socket !== ws) return;
      stop();
      onLobby();
      if (ticket) {
        view.wait("Reconnecting… The race clock keeps running.");
        retry = setTimeout(() => connect(ticket), 1500);
      } else {
        view.entry(
          request.code,
          request.name,
          "Race service unavailable. Try again or return to solo.",
        );
      }
    };
    ws.onmessage = (event) => {
      if (socket !== ws) return;
      const msg = JSON.parse(event.data);
      if (msg.type === "error") {
        if (room) return view.error(msg.message);
        stop();
        ticket = null;
        sessionStorage.removeItem(raceSessionKey);
        view.entry(request.code, request.name, msg.message);
      } else if (msg.type === "seat") {
        clearTimeout(timeout);
        ticket = { type: "resume", code: msg.code, token: msg.token };
        sessionStorage.setItem(raceSessionKey, JSON.stringify(ticket));
        seat = msg.seat;
      } else if (msg.type === "room") {
        if (msg.code !== ticket?.code || msg.round < room?.round) return;
        room = msg;
        if (!playing()) {
          tick = null;
          onLobby();
        }
        view.update(room, seat);
      } else if (playing() && msg.round === room.round) {
        if (msg.type === "snapshot" && (tick == null || msg.tick >= tick)) {
          seq = msg.seq ?? -1;
          tick = msg.tick;
          onSnapshot(msg);
        } else if (msg.type === "frame" && tick != null && msg.tick > tick) {
          tick = msg.tick;
          onFrame(msg);
        }
      }
    };
  }

  return {
    open(code = "") {
      code = code.trim().toUpperCase();
      const saved = JSON.parse(sessionStorage.getItem(raceSessionKey));
      if (saved && (!code || code === saved.code)) {
        ticket = { type: "resume", code: saved.code, token: saved.token };
        connect(ticket);
      } else {
        onLobby();
        view.entry(code);
      }
    },
    action(action) {
      if (tick != null)
        send({ type: "action", round: room.round, seq: ++seq, action });
    },
  };
}
