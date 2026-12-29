import { randomInt } from "node:crypto";
import { serialize } from "@ungap/structured-clone";

export const STEP = 25;

export function winner([a, b]) {
  const difference = a.stage - b.stage || b.entered - a.entered;
  return difference > 0 ? 0 : difference < 0 ? 1 : null;
}

export function startMatch(room, game) {
  const seed = randomInt(2 ** 32);
  room.tick = 0;
  room.state = "playing";
  for (const player of room.players) {
    player.run = game.createRun({
      seed,
      roundId: room.round,
      ranks: { ...room.ranks },
    });
    player.score = { ...game.summary(player.run), entered: 0 };
    player.seq = -1;
    player.actions = [];
  }
}

export function snapshot(room, player) {
  player.actions = [];
  return {
    type: "snapshot",
    round: room.round,
    tick: room.tick,
    seq: player.seq,
    data: JSON.stringify(serialize(player.run)),
  };
}

export function command(room, player, { round, seq, action }, game) {
  if (
    room.state !== "playing" ||
    round !== room.round ||
    player.score.dead ||
    !Number.isSafeInteger(seq) ||
    seq <= player.seq ||
    !action ||
    typeof action !== "object" ||
    Array.isArray(action)
  )
    return;
  player.seq = seq;
  if (game.commandRun(player.run, action)) {
    player.actions.push({ tick: room.tick, action });
    return updateScore(player, game.summary(player.run), room.tick);
  }
}

function updateScore(player, next, tick) {
  const prior = player.score;
  const score = {
    ...next,
    stage: Math.max(next.stage, prior.stage),
    entered: next.stage > prior.stage ? tick : prior.entered,
  };
  if (Object.keys(score).some((key) => score[key] !== prior[key])) {
    player.score = score;
    return true;
  }
}

export function advance(room, game, send) {
  room.tick++;
  let changed = false;
  for (const player of room.players) {
    if (player.score.dead) continue;
    game.tickRun(player.run);
    if (updateScore(player, game.summary(player.run), room.tick))
      changed = true;
    if (room.tick % 4 === 0 || player.score.dead) {
      send(player, {
        type: "frame",
        tick: room.tick,
        round: room.round,
        actions: player.actions,
      });
      player.actions = [];
    }
  }
  return changed;
}
