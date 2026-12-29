import { deserialize } from "@ungap/structured-clone";
import { commandRun, tickRun } from "./run.js";

// The server stamps accepted orders with their simulation tick. Replay only
// confirmed ticks, spreading each batch across animation frames.
export function raceBoard(render) {
  let run, tick, confirmed, last, pending;
  return {
    snapshot(message) {
      run = deserialize(JSON.parse(message.data));
      tick = confirmed = message.tick;
      pending = [];
      last = performance.now() + 75;
      render(run);
    },
    frame(message) {
      if (!run || message.tick < confirmed) return;
      pending.push(...message.actions);
      confirmed = message.tick;
    },
    draw(now) {
      if (!run) return;
      const until = Math.min(confirmed, tick + Math.floor((now - last) / 25));
      while (tick < until) {
        const { game } = run;
        const { tick: second, sweep } = game;
        const count = game.units.length;
        const offers = run.offers;
        const acted = pending.length && pending[0].tick <= tick;
        while (pending.length && pending[0].tick <= tick)
          commandRun(run, pending.shift().action);
        tickRun(run);
        tick++;
        last += 25;
        if (
          acted ||
          game !== run.game ||
          second !== game.tick ||
          count !== game.units.length ||
          sweep !== game.sweep ||
          game.impacts.length ||
          game.hits.length ||
          offers !== run.offers
        )
          render(run, !!sweep);
      }
      if (tick === confirmed) last = Math.max(last, now - 25);
    },
    clear() {
      run = null;
    },
  };
}
