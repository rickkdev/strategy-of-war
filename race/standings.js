export function arrival(ticks) {
  const seconds = Math.floor(ticks / 40);
  return [Math.floor(seconds / 60), seconds % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

export function progress(player) {
  const phase = player.phase ? " · Phase " + player.phase : "";
  return `Map ${player.stage} · ${player.realm}${phase} · entered at ${arrival(player.entered)} · ${player.status}`;
}

export function canFinish(room, seat) {
  const me = room.players[seat],
    other = room.players[1 - seat];
  return (
    room.state === "playing" &&
    !me.dead &&
    other.dead &&
    (me.stage > other.stage ||
      (me.stage === other.stage && me.entered < other.entered))
  );
}

export function verdict({ players, winner }) {
  if (winner == null)
    return `Draw! Both entered Map ${players[0].stage} at the same time.`;
  const first = players[winner],
    second = players[1 - winner];
  if (first.stage !== second.stage)
    return `${first.name} wins by reaching Map ${first.stage}. ${second.name} reached Map ${second.stage}.`;
  const seconds = (second.entered - first.entered) / 40;
  return `${first.name} wins by entering Map ${first.stage} ${seconds} second${seconds === 1 ? "" : "s"} earlier.`;
}
