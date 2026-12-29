for (const path of ["./before", "../.."]) {
  const { create, step } = await import(path + "/game.js");
  const { startTruce, beginTruce, commitTroops } = await import(
    path + "/truce.js"
  );
  for (const type of ["devourer", "crownwatch", "toll"]) {
    const scores = [];
    for (const n of [40, 50, 60, 70, 80, 90]) {
      const g = create();
      g.home.n = g.lands.find((c) => c.owner === 2).n = 101;
      startTruce(g, type);
      beginTruce(g);
      const t = g.truce;
      for (let i = 0; i < 40 && t.phase === "active"; i++) {
        if (type === "toll" ? i % 10 === 2 : i === 2)
          commitTroops(g, g.home, type === "toll" ? Math.floor(n / 3) : n);
        step(g, 1);
      }
      scores.push([
        n,
        t.winner,
        t.scores.map((s) => s.score.toFixed(1)),
        t.scores[1].spent,
      ]);
    }
    console.log(path, type, JSON.stringify(scores));
  }
}
