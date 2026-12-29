import { pathToFileURL } from "node:url";
import { WebSocketServer } from "ws";
import { createRooms } from "./rooms.js";

export function serve(game, port = 8081, host) {
  const rooms = createRooms(game);
  const server = new WebSocketServer({ port, host, maxPayload: 16384 });
  server.on("connection", (socket, request) => {
    rooms.connect(socket, request.socket.remoteAddress);
    socket.on("pong", () => {
      socket.alive = true;
    });
  });
  const clock = setInterval(rooms.tick, 10);
  const heartbeat = setInterval(() => {
    for (const socket of server.clients) {
      if (socket.alive === false) socket.terminate();
      else {
        socket.alive = false;
        socket.ping();
      }
    }
  }, 10000);
  server.on("close", () => {
    clearInterval(clock);
    clearInterval(heartbeat);
  });
  return server;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const game = await import("../race/run.js");
  const { raceRanks } = await import("../race/rules.js");
  const server = serve(
    { ...game, raceRanks },
    Number(process.env.PORT ?? 8081),
    process.env.HOST ?? "127.0.0.1",
  );
  server.on("listening", () =>
    console.log("Race server listening on port", server.address().port),
  );
}
