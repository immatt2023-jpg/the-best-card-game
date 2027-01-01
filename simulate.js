const E = require('../src/engine.js');
function run(N, deck, label) {
  let w = { mantis: 0, snake: 0 }, first = 0, draws = 0, turns = 0, stuck = 0, lens = [];
  for (let g = 0; g < N; g++) {
    const s = E.newGame(g * 7919 + 13, { deck });
    let steps = 0;
    while (s.winner == null && steps++ < 3000) {
      const p = E.actor(s), a = E.bot(s, p), r = E.act(s, p, a);
      if (r.err) { console.log('BOT ERR', r.err, JSON.stringify(a), s.players[p].hand); process.exit(1); }
    }
    if (s.winner == null) { stuck++; continue; }
    if (s.winner === 2) draws++; else { w[s.players[s.winner].char]++; if (s.winner === s.first) first++; }
    turns += s.turnNo; lens.push(s.turnNo);
  }
  lens.sort((a, b) => a - b);
  const n = N - stuck;
  console.log(label, '| 平均回合', (turns / n).toFixed(1), '中位', lens[n >> 1], 'p10', lens[Math.floor(n * .1)], 'p90', lens[Math.floor(n * .9)],
    '| 螳螂勝', (w.mantis / n * 100).toFixed(1) + '%', '蛇勝', (w.snake / n * 100).toFixed(1) + '%', '| 先手勝', (first / n * 100).toFixed(1) + '%', '平手', draws, '卡住', stuck);
}
const base = E.DECK;
const v = (o) => Object.assign({}, base, o);
run(5000, base, '預設');
if (process.argv[2]) {
  run(5000, v({ atk: 18, def: 10 }), '攻多');
  run(5000, v({ def: 16, defJ: 5, heal: 11 }), '防多');
  run(5000, v({ heal: 6 }), '回少');
  run(5000, v({ job: 9, atkJ: 8 }), '職業多');
  run(5000, v({ atk: 16, atkJ: 6, def: 10, defJ: 3, heal: 7 }), 'A');
  run(5000, v({ atk: 12, def: 14, heal: 10 }), 'B');
}
