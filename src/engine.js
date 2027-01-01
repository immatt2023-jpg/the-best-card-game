/* 卡牌對決 規則引擎（瀏覽器與 Node 共用） */
(function (root) {
  'use strict';

  const CARDS = {
    atk:      { n: '攻',       k: 'atk',  icon: '🗡️', d: '攻擊對手，打中扣 1 滴血。一回合只能出一次攻（除非有特性）。' },
    atkJ:     { n: '攻',       k: 'atk',  icon: '🗡️', job: 1, d: '攻擊對手，打中扣 1 滴血。使用後抽一張職業卡。' },
    def:      { n: '防',       k: 'def',  icon: '🛡️', d: '對手攻擊你時打出，擋下這次攻擊。' },
    defJ:     { n: '防',       k: 'def',  icon: '🛡️', job: 1, d: '對手攻擊你時打出，擋下這次攻擊。使用後抽一張職業卡。' },
    parry:    { n: '格擋',     k: 'tec',  icon: '🤺', job: 1, d: '技能（不算「防」）：對手攻擊你時打出，直接化解這次攻擊，而且對手的回合直接結束。使用後抽一張職業卡。' },
    heal:     { n: '回',       k: 'heal', icon: '❤️', d: '回復 1 滴血（不能超過血量上限）。任何時候都可以用，對手的回合也可以。' },
    breakdef: { n: '破防',     k: 'tec',  icon: '💥', d: '這個回合，對手不能用「防」擋你的攻擊。' },
    breakJ:   { n: '破防',     k: 'tec',  icon: '💥', job: 1, d: '這個回合，對手不能用「防」擋你的攻擊。使用後抽一張職業卡。' },
    arrow:    { n: '穿透箭',   k: 'atk',  icon: '🏹', d: '視為一次「攻」，而且對手的「防」無效。' },
    counter:  { n: '反擊',     k: 'tec',  icon: '↩️', d: '技能（不算「防」）：對手用「攻」打你時打出，你不會受傷，並反擊對手 2 點傷害（對手可以用「防」擋）。' },
    duel:     { n: '決鬥',     k: 'tec',  icon: '⚔️', d: '對手必須丟出一張「攻」，否則扣 1 滴血。對手丟出攻之後換你也要丟一張攻，這樣一直輪流，先丟不出來的人扣 1 滴血。' },
    draw2:    { n: '抽2張卡',  k: 'tec',  icon: '🃏', d: '從牌庫抽 2 張牌。' },
    job:      { n: '抽職業卡', k: 'job',  icon: '✨', job: 1, d: '抽一張你的角色專屬技能。四招都拿到後再抽，就獲得大招！' },
    magnet:   { n: '磁鐵',     k: 'tec',  icon: '🧲', job: 1, d: '吸走對手的一張手牌（隨機），或吸走一件裝備直接裝到你身上（你原本那件會被丟掉）。使用後抽一張職業卡。' },
    seal:     { n: '無效',     k: 'tec',  icon: '🚫', d: '隨時可以用：對手出牌、發動角色技能或裝備能力的當下，把它無效掉（用掉的牌直接丟棄）。' },
    destroy:  { n: '破壞',     k: 'tec',  icon: '🔨', d: '破壞對手身上的一件裝備。' },
    dragon:   { n: '龍之吐息', k: 'tec',  icon: '🐲', d: '丟掉一張手牌，直接對對手造成 1 點傷害（不能用防擋）。' },
    vortex:   { n: '無限吸力', k: 'tec',  icon: '🌪️', d: '對手的下一個回合不能使用「攻」。' },
    iron:     { n: '鐵盾',     k: 'def',  icon: '🔰', d: '視為「防」：擋下對手的攻擊，並抽 1 張牌。' },
    balance:  { n: '生命均衡', k: 'tec',  icon: '☯️', d: '把對手的血量變成跟你一樣（不會超過對手的血量上限）。' },
    bigheal:  { n: '大補補',   k: 'tec',  icon: '💗', d: '這個回合，你可以把「防」當作「回」使用。' },
    holy:     { n: '神聖祝福', k: 'tec',  icon: '🕊️', d: '抽一張牌判定：抽到裝備卡就把那張丟掉，然後雙方各抽一張職業卡；抽到其他牌就留在手上。' },
    bless:    { n: '大祝福',   k: 'tec',  icon: '🙏', d: '雙方各抽一張職業卡。' },
    equal:    { n: '平等武士', k: 'tec',  icon: '👺', d: '雙方血量都設為 2，手牌補到 3 張（超過的隨機丟掉），並破壞雙方所有裝備。' },
    m_slashc: { n: '鐮刀斬',   k: 'atk',  icon: '🌙', skill: 1, d: '螳螂專屬技能牌。這回合只要攻擊過就能打出，當成一張「攻」，不算攻擊次數，打出時抽 1 張牌；對手要用 1 張「防」再加任意 1 張牌才能擋下。回合結束時回到手牌（不佔手牌數，不能丟棄）。' },
    unlimited:{ n: '無限連擊', k: 'tec',  icon: '🌀', d: '使用後，這個回合可以無限使用「攻」（就算這回合已經攻擊過也可以）。' },
    w_wood:   { n: '世界樹木劍', k: 'eq', slot: 'weapon', icon: '🌳', d: '武器。可以破壞這件裝備，當作「攻」「防」「回」任一張使用，或抽 2 張牌。' },
    w_spear:  { n: '破甲長槍',   k: 'eq', slot: 'weapon', icon: '🔱', d: '武器。你的攻擊，對手的「防」無效。' },
    w_staff:  { n: '連擊寶杖',   k: 'eq', slot: 'weapon', icon: '🪄', d: '武器。你可以無限使用「攻」。' },
    w_dual:   { n: '死亡雙刀',   k: 'eq', slot: 'weapon', icon: '☠️', d: '武器。你的每個回合開始時，雙方各扣 1 滴血。你使用「回」時多回 1 滴。' },
    w_hero:   { n: '勇者之劍',   k: 'eq', slot: 'weapon', icon: '⚜️', d: '武器。對手每次受傷時，你回 1 滴血。' },
    w_axe:    { n: '巨人斧',     k: 'eq', slot: 'weapon', icon: '🪓', d: '武器。對手要出 2 張「防」才能擋下你的攻擊；被擋下時你抽 1 張牌。但你一回合最多只能攻擊 1 次。' },
    w_sixth:  { n: '第六聖劍',   k: 'eq', slot: 'weapon', icon: '☀️', d: '武器。每回合可以額外攻擊一次（不用出攻）。' },
    w_gold:   { n: '金刀',       k: 'eq', slot: 'weapon', icon: '🔪', d: '武器。你每扣 1 滴血就抽 1 張牌。你剛好 2 滴血時，每回合可以額外攻擊一次（不用出攻）。' },
    w_ruth:   { n: '無情雙刀',   k: 'eq', slot: 'weapon', icon: '✂️', d: '武器。你的攻擊對對手造成傷害時，對手要丟掉一張手牌。' },
    w_judge:  { n: '判定之劍',   k: 'eq', slot: 'weapon', icon: '⚖️', d: '武器。你每次攻擊（包含裝備和技能帶來的額外攻擊）都翻開牌庫頂一張牌判定：翻到「攻」可以再攻擊一次；翻到「回」抽 1 張牌；翻到「防」這件裝備被破壞。翻出的牌丟棄。連續翻到「攻」就能打出連招。' },
    a_thorn:  { n: '棘盾',       k: 'eq', slot: 'armor',  icon: '🌵', d: '防具。你受傷時，對手也受到 1 點傷害。' },
    a_ritual: { n: '邪惡儀式',   k: 'eq', slot: 'armor',  icon: '🌑', d: '防具。雙方都不能回血（任何方式都不行），而且雙方所有「攻」的傷害 +1。' },
    a_samurai:{ n: '武士鎧甲',   k: 'eq', slot: 'armor',  icon: '🥋', d: '防具。對手無法使用「回」。' },
    a_spike:  { n: '尖刺盾',     k: 'eq', slot: 'armor',  icon: '🦔', d: '防具。你用「防」擋下攻擊時，自動對對手使用一次「攻」（對手可以防）。' },
    a_giant:  { n: '巨人血甲',   k: 'eq', slot: 'armor',  icon: '🩸', d: '防具。血量上限 +1。另外有一次機會，可以在自己回合任何時候回 1 滴血（只能用一次）。' }
  };

  const CHARS = {
    mantis: { n: '巨鎌螳螂', icon: '🦗', hp: 4, d: '每回合可以攻擊 2 次（可以再疊加其他增加攻擊次數的裝備或技能）。如果這回合不攻擊，可以回 1 滴血（視為使用一張「回」）。',
      ult: { n: '巨鎌魔螳', d: '大招：每回合可以額外發動 2 次不用出牌的「攻」。' } },
    snake:  { n: '蛇王', icon: '🐍', hp: 4, d: '每回合多抽 1 張牌。每回合一次，可以把一張「防」當作「攻」使用。',
      ult: { n: '吞天魔蛇', d: '大招：獲得時血量回滿。之後你的每個回合開始時對手扣 1 滴血、你多抽 1 張牌。另外有 2 次額外抽牌機會（各抽 1 張，用掉就沒了）。' } }
  };

  const SKILLS = {
    m_scythe: { c: 'mantis', n: '螳螂鐮', d: '一回合內使用的攻擊超過 1 次時，抽 2 張牌（每回合只抽一次）。' },
    m_slash:  { c: 'mantis', n: '鐮刀斬', d: '獲得一張【鐮刀斬】放在手牌（不佔手牌數）：這回合只要攻擊過就可以打出，當成一張「攻」（不算攻擊次數），打出時抽 1 張牌。對手要用 1 張「防」加任意 1 張牌才能擋。回合結束回到手牌。' },
    m_combo:  { c: 'mantis', n: '大鐮連斬', d: '手牌數沒有上限。你每次攻擊（包含鐮刀斬）都翻開牌庫頂一張牌判定：翻到「攻」「防」「回」就可以額外攻擊一次（不算次數、不用出攻）。翻出的牌丟棄。' },
    m_dance:  { c: 'mantis', n: '飛舞', d: '被攻擊時可以發動：抽 1 張牌，抽到「攻」「防」「回」就免疫這次攻擊（不算出防，所以防無效、要 2 張防的攻擊也躲得掉），否則這次傷害 +1。抽到的牌加入手牌。' },
    s_fang:   { c: 'snake', n: '蛇牙', d: '對手要出 2 張「防」才能擋下你的攻擊。' },
    s_tail:   { c: 'snake', n: '響尾', d: '可以把「回」當作「攻」使用。手牌上限 +1。' },
    s_skin:   { c: 'snake', n: '堅硬蛇皮', d: '血量上限 +2，並回 2 滴血。' },
    s_nest:   { c: 'snake', n: '蛇窟', d: '可以無限使用「攻」。' }
  };

  // 牌庫張數（由模擬調整）
  const DECK = {
    atk: 12, atkJ: 3, def: 15, defJ: 3, parry: 2, heal: 10,
    breakdef: 1, breakJ: 1, arrow: 1, counter: 2, duel: 3, draw2: 4, job: 3,
    magnet: 2, seal: 3, destroy: 4, unlimited: 1,
    dragon: 1, vortex: 1, iron: 2, balance: 1, bigheal: 1, holy: 1, bless: 1, equal: 1,
    w_wood: 1, w_spear: 1, w_staff: 1, w_dual: 1, w_hero: 1, w_axe: 1,
    w_sixth: 1, w_gold: 1, w_ruth: 1, w_judge: 1, a_thorn: 1,
    a_ritual: 1, a_samurai: 1, a_spike: 1, a_giant: 1
  };

  function rnd(s) {
    s.seed = (s.seed + 0x6D2B79F5) | 0;
    let t = s.seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function shuffle(s, a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd(s) * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  const err = (m) => ({ err: m });
  const P = (p) => '«' + p + '»';
  const isDef = (c) => c === 'def' || c === 'defJ' || c === 'iron';
  const isAtk = (c) => c === 'atk' || c === 'atkJ';

  function newGame(seed, opt) {
    opt = opt || {};
    const s = { noAtkNext: null, played: [], playSeq: 0, ev: [], evSeq: 0, giantUsed: false, seed: seed | 0, log: [], stack: [], discard: [], winner: null, turnNo: 0, gid: (seed >>> 0) };
    const spec = opt.deck || DECK;
    s.deck = [];
    for (const id in spec) for (let i = 0; i < spec[id]; i++) s.deck.push(id);
    shuffle(s, s.deck);
    let chars = opt.chars;
    if (!chars) chars = rnd(s) < 0.5 ? ['mantis', 'snake'] : ['snake', 'mantis'];
    s.players = chars.map((c) => ({ char: c, hp: CHARS[c].hp, maxHp: CHARS[c].hp, hand: [], skills: [], ult: false, weapon: null, armor: null, slashOut: false, ultDraws: 0 }));
    s.first = rnd(s) < 0.5 ? 0 : 1;
    s.log.push('🪙 擲硬幣：' + P(s.first) + ' 先攻！');
    draw(s, 0, 5, true); draw(s, 1, 5, true);
    s.turn = 1 - s.first;
    startTurn(s, s.first);
    return s;
  }

  function draw(s, p, n, quiet) {
    let got = 0;
    for (let i = 0; i < n; i++) {
      if (!s.deck.length) {
        if (!s.discard.length) break;
        s.deck = shuffle(s, s.discard); s.discard = [];
        s.log.push('♻️ 牌庫用完，棄牌堆洗回牌庫');
      }
      // 保底：連續抽到同一種攻／防／回時，下一張抽到另外兩種的機率提高
      const pl = s.players[p], st = pl.streak || (pl.streak = { k: null, n: 0 });
      const basic = (c) => { const k = CARDS[c].k; return k === 'atk' || k === 'def' || k === 'heal' ? k : null; };
      const top = s.deck.length - 1;
      if (st.n >= 2 && basic(s.deck[top]) === st.k && rnd(s) < (st.n >= 3 ? 0.85 : 0.65)) {
        for (let j = top - 1; j >= 0; j--) {
          const k = basic(s.deck[j]);
          if (k && k !== st.k) { const t = s.deck[top]; s.deck[top] = s.deck[j]; s.deck[j] = t; break; }
        }
      }
      const c = s.deck.pop(), ck = basic(c);
      if (ck && ck === st.k) st.n++; else { st.k = ck; st.n = ck ? 1 : 0; }
      pl.hand.push(c); got++;
    }
    if (!quiet && got) s.log.push(P(p) + ' 抽了 ' + got + ' 張牌');
    return got;
  }

  // 能力是否有效（被封印時失效）
  const active = () => true;
  const hasSk = (s, p, id) => active(s, p) && s.players[p].skills.indexOf(id) >= 0;
  const hasEq = (s, p, id) => active(s, p) && (s.players[p].weapon === id || s.players[p].armor === id);
  const hasUlt = (s, p) => active(s, p) && s.players[p].ult;
  const isChar = (s, p, c) => active(s, p) && s.players[p].char === c;

  function atkLimit(s, p) {
    if (s.tf.noAtk) return 0;
    if (hasEq(s, p, 'w_axe')) return 1;
    const b = s.tf.bonus || 0;
    if (s.tf.unlimited || hasEq(s, p, 'w_staff') || hasSk(s, p, 's_nest')) return 99;
    if (isChar(s, p, 'mantis')) return 2 + b;
    return 1 + b;
  }
  const atkLeft = (s, p) => Math.max(0, atkLimit(s, p) - s.tf.used);
  const handLimit = (s, p) => (s.players[p].skills.indexOf('m_combo') >= 0 ? 99 : Math.max(0, s.players[p].hp) + (s.players[p].skills.indexOf('s_tail') >= 0 ? 1 : 0));
  const endOver = (s, p) => Math.max(0, s.players[p].hand.filter((c) => c !== 'm_slashc').length - handLimit(s, p));
  const ritual = (s) => hasEq(s, 0, 'a_ritual') || hasEq(s, 1, 'a_ritual');
  const canHeal = (s, p) => !(hasEq(s, 1 - p, 'a_samurai') || ritual(s));
  const unblock = (s, p) => !!(s.tf.breakdef || hasEq(s, p, 'w_spear'));
  const atkDmg = (s) => 1 + ((hasEq(s, 0, 'a_ritual') || hasEq(s, 1, 'a_ritual')) ? 1 : 0);

  function heal(s, p, n) {
    const pl = s.players[p], b = pl.hp;
    if (ritual(s)) { s.log.push('🌑 邪惡儀式：' + P(p) + ' 無法回血'); return; }
    pl.hp = Math.min(pl.maxHp, pl.hp + n);
    if (pl.hp > b) s.log.push('💚 ' + P(p) + ' 回了 ' + (pl.hp - b) + ' 滴血');
  }
  function hurt(s, p, n) {
    if (n <= 0) return;
    s.players[p].hp -= n;
    s.log.push('💔 ' + P(p) + ' 扣了 ' + n + ' 滴血');
    if (hasEq(s, 1 - p, 'w_hero') && s.players[1 - p].hp > 0) heal(s, 1 - p, 1);
    if (hasEq(s, p, 'w_gold') && s.players[p].hp > 0) { s.log.push('🔪 金刀：扣 ' + n + ' 血，抽 ' + n + ' 張'); draw(s, p, n, true); }
    if (hasEq(s, p, 'a_thorn') && !s.refl) { s.refl = true; s.log.push('🌵 棘盾反傷！'); hurt(s, 1 - p, 1); s.refl = false; }
  }
  // 攻擊命中
  function hit(s, p, pd, n) {
    hurt(s, p, n);
    const pl = s.players[p];
    if (pl.hp > 0 && s.players[pd.att].hp > 0 && hasEq(s, pd.att, 'w_ruth') && pl.hand.some((c) => c !== 'm_slashc')) {
      s.log.push('✂️ 無情雙刀：' + P(p) + ' 要丟掉一張手牌');
      s.stack.push({ type: 'toss', p: p, att: pd.att });
    }
  }
  function judge(s, p) {
    s.tf.judged = true;
    if (!s.deck.length) { if (!s.discard.length) return; s.deck = shuffle(s, s.discard); s.discard = []; }
    const c = s.deck.pop(), k = CARDS[c].k; s.discard.push(c);
    let t = '沒有效果';
    if (k === 'atk') { if (s.turn === p) { s.tf.bonus = (s.tf.bonus || 0) + 1; t = '可以再攻擊一次'; } }
    else if (k === 'heal') { draw(s, p, 1, true); t = '抽 1 張牌'; }
    else if (k === 'def') { unequip(s, p, 'weapon'); t = '判定之劍被破壞了'; }
    s.log.push('⚖️ 判定：翻到【' + CARDS[c].n + '】，' + t);
  }
  function checkWin(s) {
    if (s.winner != null) return;
    const a = s.players[0].hp <= 0, b = s.players[1].hp <= 0;
    if (a || b) {
      s.winner = a && b ? 2 : (a ? 1 : 0);
      s.stack = [];
      s.log.push(s.winner === 2 ? '🤝 雙方同時倒下，平手！' : '🏆 ' + P(s.winner) + ' 獲勝！');
    }
  }

  function drawJob(s, p) {
    const pl = s.players[p];
    const left = Object.keys(SKILLS).filter((k) => SKILLS[k].c === pl.char && pl.skills.indexOf(k) < 0);
    if (left.length) {
      const k = left[Math.floor(rnd(s) * left.length)];
      pl.skills.push(k);
      s.log.push('✨ ' + P(p) + ' 學會技能【' + SKILLS[k].n + '】');
      s.ev.push({ q: ++s.evSeq, t: 'skill', p: p, id: k }); if (s.ev.length > 12) s.ev.shift();
      if (k === 's_skin') { pl.maxHp += 2; heal(s, p, 2); }
      if (k === 'm_slash') pl.hand.push('m_slashc');
    } else if (!pl.ult) {
      pl.ult = true;
      s.log.push('🌟 ' + P(p) + ' 獲得大招【' + CHARS[pl.char].ult.n + '】！');
      s.ev.push({ q: ++s.evSeq, t: 'ult', p: p, id: pl.char }); if (s.ev.length > 12) s.ev.shift();
      if (pl.char === 'mantis' && s.turn === p) s.tf.free = 2;
      if (pl.char === 'snake') { heal(s, p, pl.maxHp); pl.ultDraws = 2; }
    } else {
      s.log.push(P(p) + ' 的技能已全部學會，改抽 1 張牌');
      draw(s, p, 1, true);
    }
  }

  function unequip(s, p, slot, keep) {
    const pl = s.players[p], id = pl[slot];
    if (!id) return null;
    pl[slot] = null;
    if (id === 'a_giant') { pl.maxHp -= 1; pl.hp = Math.min(pl.hp, pl.maxHp); }
    if (!keep) { s.discard.push(id); if (id === 'a_giant') s.giantUsed = false; }
    return id;
  }
  function equip(s, p, c) {
    const pl = s.players[p], slot = CARDS[c].slot;
    if (pl[slot]) { s.log.push(P(p) + ' 丟掉【' + CARDS[pl[slot]].n + '】'); unequip(s, p, slot); }
    pl[slot] = c;
    s.log.push('🎽 ' + P(p) + ' 裝備【' + CARDS[c].n + '】');
    if (c === 'a_giant') pl.maxHp += 1;
  }

  function startTurn(s, p) {
    s.turn = p; s.turnNo++;
    s.tf = { used: 0, count: 0, unlimited: false, breakdef: false, healUsed: false, convUsed: false, noAtk: s.noAtkNext === p, forceEnd: false, defHeal: -1, free: 0, six: false, goldD: false, goldA: false, judged: false, bonus: 0 };
    s.log.push('—— 第 ' + s.turnNo + ' 回合：' + P(p) + ' ——');
    if (s.noAtkNext === p) { s.noAtkNext = null; s.log.push('🌪️ 無限吸力：' + P(p) + ' 這回合不能使用「攻」'); }
    if (hasEq(s, p, 'w_dual')) {
      s.log.push('☠️ 死亡雙刀發動');
      s.players[0].hp -= 1; s.players[1].hp -= 1;
      s.log.push('💔 雙方各扣 1 滴血');
      if (hasEq(s, 1 - p, 'w_gold') && s.players[1 - p].hp > 0) { s.log.push('🔪 金刀：抽 1 張'); draw(s, 1 - p, 1, true); }
    }
    if (s.players[0].hp > 0 && s.players[1].hp > 0 && hasUlt(s, p) && s.players[p].char === 'snake') {
      s.log.push('🐍 吞天魔蛇發動');
      hurt(s, 1 - p, 1);
    }
    checkWin(s);
    if (s.winner != null) return;
    if (hasUlt(s, p) && s.players[p].char === 'mantis') s.tf.free = 2;
    let n = 2;
    if (s.players[p].char === 'snake') n += 1 + (s.players[p].ult ? 1 : 0);
    draw(s, p, n);
  }

  function declareAttack(s, p, o) {
    o = o || {};
    s.tf.count++;
    if (hasSk(s, p, 'm_scythe') && s.tf.count === 2) { s.log.push('螳螂鐮：抽 2 張'); draw(s, p, 2, true); }
    const axe = hasEq(s, p, 'w_axe');
    s.stack.push({ type: 'defend', p: 1 - p, att: p, dmg: atkDmg(s), unblock: !!(o.arrow || unblock(s, p)), chain: true, need: axe || hasSk(s, p, 's_fang') ? 2 : 1, axe: axe, extra: o.slash ? 1 : 0 });
    if (hasEq(s, p, 'w_judge')) judge(s, p);
    if (hasSk(s, p, 'm_combo') && s.turn === p) {
      if (!s.deck.length && s.discard.length) { s.deck = shuffle(s, s.discard); s.discard = []; }
      if (s.deck.length) {
        const c = s.deck.pop(), k = CARDS[c].k; s.discard.push(c);
        const hitJ = k === 'atk' || k === 'def' || k === 'heal';
        if (hitJ) s.tf.free++;
        s.log.push('🌙 大鐮連斬判定：翻到【' + CARDS[c].n + '】' + (hitJ ? '，可以額外攻擊一次！' : '，沒有效果'));
      }
    }
  }

  function useCard(s, p, i) {
    const pl = s.players[p], c = pl.hand.splice(i, 1)[0];
    s.played.push({ q: ++s.playSeq, p: p, c: c, t: s.turnNo }); if (s.played.length > 16) s.played.shift();
    if (c === 'm_slashc') pl.slashOut = true;
    else if (CARDS[c].k !== 'eq') s.discard.push(c);
    return c;
  }

  // 出牌後，如果對手手上有「無效」，先給對手一次回應的機會
  function propose(s, p, eff, label) {
    if (s.players[1 - p].hand.indexOf('seal') >= 0) s.stack.push({ type: 'nullify', p: 1 - p, actor: p, eff: eff, label: label, neg: false });
    else run(s, p, eff);
  }
  function nullAct(s, p, a, pd) {
    if (a.t !== 'nullify') return err('請先決定要不要用「無效」');
    if (a.use) {
      const i = s.players[p].hand.indexOf('seal');
      if (i < 0) return err('你沒有「無效」');
      useCard(s, p, i);
      pd.neg = !pd.neg;
      s.log.push('🚫 ' + P(p) + ' 使用【無效】' + (pd.neg ? '' : '反制'));
      if (s.players[1 - p].hand.indexOf('seal') >= 0) { pd.p = 1 - p; return; }
    }
    s.stack.pop();
    if (pd.neg) {
      s.log.push('🚫 ' + P(pd.actor) + ' 的【' + pd.label + '】被無效了');
      if (pd.eff.c && CARDS[pd.eff.c].k === 'eq') s.discard.push(pd.eff.c);
    } else run(s, pd.actor, pd.eff);
  }

  function run(s, p, e) {
    const pl = s.players[p], o = 1 - p, op = s.players[o];
    const top = s.stack[s.stack.length - 1];
    if (e.k === 'atk') { declareAttack(s, p, { arrow: e.arrow, slash: e.c === 'm_slashc' }); if (e.job) drawJob(s, p); if (e.c === 'm_slashc') { s.log.push('🌙 鐮刀斬：抽 1 張'); draw(s, p, 1, true); } return; }
    if (e.k === 'heal') { heal(s, p, 1 + (hasEq(s, p, 'w_dual') ? 1 : 0)); return; }
    if (e.k === 'sk') return runSkill(s, p, e);
    if (e.k === 'dance') {
      if (!draw(s, p, 1, true)) { s.log.push('沒有牌可抽，飛舞失敗'); return; }
      const c = pl.hand[pl.hand.length - 1], k = CARDS[c].k;
      if (k === 'atk' || k === 'def' || k === 'heal') { s.stack.pop(); s.log.push('🦋 飛舞：抽到【' + CARDS[c].n + '】，免疫這次攻擊！'); }
      else { s.stack.pop(); s.log.push('🦋 飛舞：抽到【' + CARDS[c].n + '】，失敗，傷害 +1'); hit(s, p, top, top.dmg + 1); }
      return;
    }
    if (e.k === 'block') {
      s.stack.pop();
      s.log.push('🛡️ ' + P(p) + ' 擋下了攻擊');
      if (top.axe) { s.log.push('🪓 巨人斧：攻擊被擋下，抽 1 張'); draw(s, top.att, 1, true); }
      if (top.chain && hasEq(s, p, 'a_spike')) {
        s.log.push('🦔 尖刺盾反刺！');
        s.stack.push({ type: 'defend', p: top.att, att: p, dmg: 1, unblock: false, chain: false, need: 1 });
        if (hasEq(s, p, 'w_judge')) judge(s, p);
      }
      e.ids.forEach((c) => { if (CARDS[c].job) drawJob(s, p); if (c === 'iron') { s.log.push('🔰 鐵盾：抽 1 張'); draw(s, p, 1, true); } });
      if (e.ids.indexOf('parry') >= 0 && s.turn === top.att) { s.tf.forceEnd = true; s.log.push('🤺 格擋！' + P(top.att) + ' 的回合直接結束'); }
      return;
    }
    if (e.k === 'parry') {
      s.stack.pop();
      s.log.push('🤺 ' + P(p) + ' 格擋成功，攻擊被化解');
      if (top.axe) { s.log.push('🪓 巨人斧：攻擊被擋下，抽 1 張'); draw(s, top.att, 1, true); }
      drawJob(s, p);
      if (s.turn === top.att) { s.tf.forceEnd = true; s.log.push('🤺 ' + P(top.att) + ' 的回合直接結束'); }
      return;
    }
    if (e.k === 'counter') {
      s.stack.pop();
      s.log.push('↩️ 反擊成功，攻擊被化解');
      s.stack.push({ type: 'defend', p: top.att, att: p, dmg: 2, unblock: false, chain: false, need: 1 });
      return;
    }
    if (e.k === 'duelAtk') { top.p = 1 - p; top.n = (top.n || 0) + 1; s.log.push('⚔️ 決鬥繼續，換 ' + P(1 - p) + ' 出攻'); if (e.job) drawJob(s, p); return; }
    const c = e.c;
    if (c === 'magnet') {
      const t = e.target;
      if (t === 'hand') {
        const cand = []; op.hand.forEach((x, k) => { if (x !== 'm_slashc') cand.push(k); });
        if (cand.length) { pl.hand.push(op.hand.splice(cand[Math.floor(rnd(s) * cand.length)], 1)[0]); s.log.push('🧲 ' + P(p) + ' 吸走 ' + P(o) + ' 一張手牌'); }
      } else if (op[t]) {
        s.log.push('🧲 ' + P(p) + ' 吸走 ' + P(o) + ' 的【' + CARDS[op[t]].n + '】');
        equip(s, p, unequip(s, o, t, true));
      }
    } else if (c === 'destroy') {
      if (op[e.target]) { s.log.push('🔨 ' + P(o) + ' 的【' + CARDS[op[e.target]].n + '】被破壞了'); unequip(s, o, e.target); }
    } else if (CARDS[c].k === 'eq') equip(s, p, c);
    else if (c === 'breakdef' || c === 'breakJ') s.tf.breakdef = true;
    else if (c === 'duel') s.stack.push({ type: 'duel', p: o, att: p });
    else if (c === 'draw2') draw(s, p, 2);
    else if (c === 'unlimited') s.tf.unlimited = true;
    else if (c === 'dragon') { s.log.push('🐲 龍之吐息！'); hurt(s, o, 1); }
    else if (c === 'vortex') { s.noAtkNext = o; s.log.push('🌪️ ' + P(o) + ' 下個回合不能使用「攻」'); }
    else if (c === 'balance') { op.hp = Math.min(op.maxHp, pl.hp); s.log.push('☯️ ' + P(o) + ' 的血量變成 ' + op.hp); }
    else if (c === 'bigheal') s.tf.defHeal = p;
    else if (c === 'holy') {
      if (!s.deck.length && s.discard.length) { s.deck = shuffle(s, s.discard); s.discard = []; }
      if (s.deck.length) {
        const t = s.deck.pop();
        if (CARDS[t].k === 'eq') { s.discard.push(t); s.log.push('🕊️ 判定：抽到裝備【' + CARDS[t].n + '】，丟掉，雙方各抽一張職業卡'); drawJob(s, p); drawJob(s, o); }
        else { pl.hand.push(t); s.log.push('🕊️ 判定：' + P(p) + ' 抽到的不是裝備，留在手上'); }
      }
    } else if (c === 'bless') { drawJob(s, p); drawJob(s, o); }
    else if (c === 'equal') {
      [p, o].forEach((q) => {
        const ql = s.players[q];
        let cand = []; ql.hand.forEach((x, k) => { if (x !== 'm_slashc') cand.push(k); });
        while (cand.length > 3) { const k = cand.splice(Math.floor(rnd(s) * cand.length), 1)[0]; s.discard.push(ql.hand.splice(k, 1)[0]); cand = []; ql.hand.forEach((x, j) => { if (x !== 'm_slashc') cand.push(j); }); }
        if (cand.length < 3) draw(s, q, 3 - cand.length, true);
        unequip(s, q, 'weapon'); unequip(s, q, 'armor');
        ql.hp = Math.min(ql.maxHp, 2);
      });
      s.log.push('👺 平等武士：雙方手牌 3 張、血量 2、裝備全毀');
    }
    if (CARDS[c].job) drawJob(s, p);
  }

  function play(s, p, a) {
    const pl = s.players[p], c = pl.hand[a.i], op = s.players[1 - p];
    if (!c) return err('沒有這張牌');
    if (s.tf.forceEnd) return err('被格擋了，這回合只能結束');
    const C = CARDS[c];
    const asAtk = (label) => {
      if (atkLeft(s, p) <= 0) return err('這回合不能再攻擊了');
      useCard(s, p, a.i); s.tf.used++;
      s.log.push('🗡️ ' + P(p) + ' ' + label);
      propose(s, p, { k: 'atk', c: c, arrow: c === 'arrow', job: C.job }, c === 'arrow' ? '穿透箭' : c === 'm_slashc' ? '鐮刀斬' : '攻');
    };
    if (isAtk(c)) return asAtk('使用【攻】');
    if (c === 'arrow') return asAtk('射出【穿透箭】（防無效）');
    if (c === 'm_slashc') {
      if (s.tf.used < 1 && s.tf.count < 1) return err('要先用過「攻」才能打出鐮刀斬');
      if (s.tf.noAtk) return err('這回合選擇了不攻擊');
      useCard(s, p, a.i);
      s.log.push('🌙 ' + P(p) + ' 打出【鐮刀斬】');
      propose(s, p, { k: 'atk', c: c }, '鐮刀斬');
      return;
    }
    if (isDef(c) && a.asHeal) {
      if (s.tf.defHeal !== p) return err('要先使用「大補補」');
      if (!canHeal(s, p)) return err('現在無法使用「回」');
      if (pl.hp >= pl.maxHp) return err('血量已滿');
      useCard(s, p, a.i);
      s.log.push('💗 ' + P(p) + ' 把【' + C.n + '】當作回使用');
      propose(s, p, { k: 'heal', c: c }, '回');
      return;
    }
    if (isDef(c)) {
      if (!a.asAtk) return err('「防」要在對手攻擊時才能用');
      if (pl.char !== 'snake') return err('只有蛇王能把防當作攻');
      if (s.tf.convUsed) return err('這回合已經用過了');
      const r = asAtk('把【' + C.n + '】當作攻使用');
      if (!r) s.tf.convUsed = true;
      return r;
    }
    if (c === 'counter') return err('「反擊」要在對手攻擊時才能用');
    if (c === 'parry') return err('「格擋」要在對手攻擊時才能用');
    if (c === 'seal') return err('「無效」要在對手出牌的當下使用');
    if (c === 'heal') {
      if (a.asAtk) {
        if (!hasSk(s, p, 's_tail')) return err('需要技能【響尾】');
        return asAtk('把【回】當作攻使用');
      }
      if (!canHeal(s, p)) return err('對手的裝備讓你無法使用「回」');
      if (pl.hp >= pl.maxHp) return err('血量已滿');
      useCard(s, p, a.i);
      s.log.push(P(p) + ' 使用【回】');
      propose(s, p, { k: 'heal', c: c }, '回');
      return;
    }
    const e = { k: 'card', c: c };
    if (c === 'dragon') {
      const x = a.extra;
      if (!(x >= 0 && x < pl.hand.length) || x === a.i || pl.hand[x] === 'm_slashc') return err('要再選一張手牌丟掉');
      const xc = pl.hand[x];
      if (x > a.i) { pl.hand.splice(x, 1); } else { pl.hand.splice(x, 1); a = Object.assign({}, a, { i: a.i - 1 }); }
      s.discard.push(xc);
      s.log.push(P(p) + ' 丟掉【' + CARDS[xc].n + '】');
    }
    if (c === 'magnet') {
      const t = a.target;
      if (t === 'hand') { if (!op.hand.some((x) => x !== 'm_slashc')) return err('對手沒有可以吸的手牌'); }
      else if (t === 'weapon' || t === 'armor') { if (!op[t]) return err('對手沒有這件裝備'); }
      else return err('請選擇目標');
      e.target = t;
    }
    if (c === 'destroy') {
      if ((a.target !== 'weapon' && a.target !== 'armor') || !op[a.target]) return err('請選擇對手的一件裝備');
      e.target = a.target;
    }
    useCard(s, p, a.i);
    s.log.push(P(p) + ' 使用【' + C.n + '】');
    propose(s, p, e, C.n);
  }

  function skill(s, p, a) {
    const pl = s.players[p];
    if (s.tf.forceEnd) return err('被格擋了，這回合只能結束');
    const go = (label, as) => propose(s, p, { k: 'sk', id: a.id, as: as }, label);
    if (a.id === 'heal') {
      if (pl.char !== 'mantis') return err('只有螳螂能用');
      if (s.tf.healUsed) return err('這回合已經用過了');
      if (s.tf.used > 0 || s.tf.count > 0) return err('這回合已經攻擊過，不能回血');
      if (!canHeal(s, p)) return err('對手的裝備讓你無法回血');
      if (pl.hp >= pl.maxHp) return err('血量已滿');
      s.tf.healUsed = true; s.tf.noAtk = true; s.log.push(P(p) + ' 這回合不攻擊，發動螳螂回血'); return go('螳螂回血');
    }
    if (a.id === 'free') {
      if (s.tf.free <= 0) return err('沒有免費攻擊了');
      if (s.tf.noAtk) return err('這回合選擇了不攻擊');
      s.tf.free--; s.log.push('🗡️ ' + P(p) + ' 發動額外攻擊'); return go('額外攻擊');
    }
    if (a.id === 'six' || a.id === 'golda') {
      const six = a.id === 'six';
      if (pl.weapon !== (six ? 'w_sixth' : 'w_gold')) return err('沒有這件武器');
      if (!six && pl.hp !== 2) return err('要剛好 2 滴血才能用');
      if (s.tf[six ? 'six' : 'goldA']) return err('這回合已經用過了');
      if (s.tf.noAtk) return err('這回合選擇了不攻擊');
      s.tf[six ? 'six' : 'goldA'] = true;
      s.log.push('🗡️ ' + P(p) + ' 用【' + CARDS[pl.weapon].n + '】額外攻擊'); return go(CARDS[pl.weapon].n);
    }
    if (a.id === 'giant') {
      if (pl.armor !== 'a_giant') return err('沒有巨人血甲');
      if (s.giantUsed) return err('巨人血甲的回血已經用掉了');
      if (!canHeal(s, p)) return err('對手的裝備讓你無法回血');
      if (pl.hp >= pl.maxHp) return err('血量已滿');
      s.giantUsed = true; s.log.push('🩸 ' + P(p) + ' 發動巨人血甲回血'); return go('巨人血甲');
    }
    if (a.id === 'sdraw') {
      if (pl.ultDraws <= 0) return err('沒有額外抽牌機會了');
      pl.ultDraws--; s.log.push('🐍 ' + P(p) + ' 使用額外抽牌'); return go('吞天魔蛇的抽牌');
    }
    if (a.id === 'wood') {
      if (pl.weapon !== 'w_wood') return err('沒有世界樹木劍');
      if (a.as === 'atk') {
        if (atkLeft(s, p) <= 0) return err('這回合不能再攻擊了');
        unequip(s, p, 'weapon'); s.tf.used++; s.log.push('🌳 ' + P(p) + ' 破壞世界樹木劍，當作【攻】'); return go('世界樹木劍', 'atk');
      }
      if (a.as === 'heal') {
        if (!canHeal(s, p)) return err('對手的裝備讓你無法使用「回」');
        if (pl.hp >= pl.maxHp) return err('血量已滿');
        unequip(s, p, 'weapon'); s.log.push('🌳 ' + P(p) + ' 破壞世界樹木劍，當作【回】'); return go('世界樹木劍', 'heal');
      }
      if (a.as === 'draw') { unequip(s, p, 'weapon'); s.log.push('🌳 ' + P(p) + ' 破壞世界樹木劍，抽 2 張'); return go('世界樹木劍', 'draw'); }
      return err('請選擇用途');
    }
    return err('未知的技能');
  }
  function runSkill(s, p, e) {
    const id = e.id;
    if (id === 'heal') heal(s, p, 1 + (hasEq(s, p, 'w_dual') ? 1 : 0));
    else if (id === 'giant' || (id === 'wood' && e.as === 'heal')) heal(s, p, 1);
    else if (id === 'free' || id === 'six' || id === 'golda' || (id === 'wood' && e.as === 'atk')) declareAttack(s, p);
    else if (id === 'sdraw') draw(s, p, 1, true);
    else if (id === 'wood') draw(s, p, 2, true);
  }

  function respond(s, p, a, pd) {
    const pl = s.players[p];
    if (a.t !== 'respond') return err('請先回應這次攻擊');
    if (a.kind === 'take') { s.stack.pop(); s.log.push(P(p) + ' 沒有擋'); hit(s, p, pd, pd.dmg); return; }
    if (a.kind === 'block') {
      const cs = (a.cards || []).slice(), wood = !!a.wood;
      if (pd.unblock) return err('這次攻擊「防」無效');
      if (new Set(cs).size !== cs.length || cs.some((i) => !isDef(pl.hand[i]))) return err('要用「防」來擋');
      if (wood && !hasEq(s, p, 'w_wood')) return err('沒有世界樹木劍');
      if (cs.length + (wood ? 1 : 0) !== pd.need) return err('這次攻擊需要 ' + pd.need + ' 張「防」才能擋下');
      let xc = null;
      if (pd.extra) {
        const x = a.extra;
        if (!(x >= 0 && x < pl.hand.length) || cs.indexOf(x) >= 0 || pl.hand[x] === 'm_slashc') return err('擋鐮刀斬要再加任意一張手牌');
        xc = pl.hand[x]; cs.push(x);
      }
      const used = cs.sort((x, y) => y - x).map((i) => [pl.hand[i], useCard(s, p, i)][0]);
      const ids = used.slice();
      if (xc) { ids.splice(ids.indexOf(xc), 1); if (CARDS[xc].k === 'eq') s.discard.push(xc); s.log.push(P(p) + ' 另外丟出【' + CARDS[xc].n + '】'); }
      if (wood) unequip(s, p, 'weapon');
      s.log.push('🛡️ ' + P(p) + ' 打出' + ids.map((c) => '【' + CARDS[c].n + '】').join('') + (wood ? '【世界樹木劍】' : ''));
      propose(s, p, { k: 'block', ids: ids }, ids.length ? CARDS[ids[0]].n : '防');
      return;
    }
    if (a.kind === 'parry') {
      if (pl.hand[a.i] !== 'parry') return err('這張不是格擋');
      useCard(s, p, a.i);
      s.log.push('🤺 ' + P(p) + ' 打出【格擋】');
      propose(s, p, { k: 'parry' }, '格擋');
      return;
    }
    if (a.kind === 'counter') {
      if (pl.hand[a.i] !== 'counter') return err('這張不是反擊');
      if (!pd.chain) return err('這次不能反擊');
      useCard(s, p, a.i);
      s.log.push('↩️ ' + P(p) + ' 打出【反擊】');
      propose(s, p, { k: 'counter' }, '反擊');
      return;
    }
    if (a.kind === 'dance') {
      if (!hasSk(s, p, 'm_dance')) return err('沒有技能【飛舞】');
      if (pd.danced) return err('這次攻擊已經用過飛舞了');
      if (!s.deck.length && !s.discard.length) return err('沒有牌可抽');
      pd.danced = true; s.log.push('🦋 ' + P(p) + ' 發動【飛舞】');
      propose(s, p, { k: 'dance' }, '飛舞');
      return;
    }
    return err('未知的回應');
  }

  function tossAct(s, p, a) {
    const pl = s.players[p];
    if (a.t !== 'toss' || !(a.i >= 0 && a.i < pl.hand.length)) return err('請選一張手牌丟掉');
    if (pl.hand[a.i] === 'm_slashc') return err('鐮刀斬不能丟棄');
    s.discard.push(pl.hand.splice(a.i, 1)[0]); s.stack.pop();
    s.log.push(P(p) + ' 丟掉一張手牌');
  }

  function duelAct(s, p, a) {
    if (a.t !== 'duel') return err('請先回應決鬥');
    if (a.i == null) { s.stack.pop(); s.log.push(P(p) + ' 丟不出攻，決鬥落敗'); hurt(s, p, 1); return; }
    const c = s.players[p].hand[a.i];
    if (!isAtk(c)) return err('要丟出一張「攻」');
    useCard(s, p, a.i);
    s.log.push('⚔️ ' + P(p) + ' 丟出【攻】應戰');
    propose(s, p, { k: 'duelAtk', job: CARDS[c].job }, '攻');
  }

  function endTurn(s, p, a) {
    const pl = s.players[p], over = endOver(s, p);
    const d = (a.discard || []).slice();
    if (d.length !== over || new Set(d).size !== d.length || d.some((i) => !(i >= 0 && i < pl.hand.length))) return err('需要丟掉 ' + over + ' 張手牌');
    if (d.some((i) => pl.hand[i] === 'm_slashc')) return err('鐮刀斬不能丟棄');
    d.sort((x, y) => y - x).forEach((i) => s.discard.push(pl.hand.splice(i, 1)[0]));
    if (over) s.log.push(P(p) + ' 丟掉 ' + over + ' 張手牌');
    if (pl.slashOut) { pl.slashOut = false; pl.hand.push('m_slashc'); }
    startTurn(s, 1 - p);
  }

  function act(s, p, a) {
    if (s.winner != null) return err('遊戲已結束');
    const pd = s.stack[s.stack.length - 1];
    let r;
    if (a && a.t === 'play' && s.players[p].hand[a.i] === 'heal' && !a.asAtk) {
      const pl = s.players[p];
      if (!canHeal(s, p)) return err('現在無法使用「回」');
      if (pl.hp >= pl.maxHp) return err('血量已滿');
      useCard(s, p, a.i);
      s.log.push(P(p) + ' 使用【回】');
      propose(s, p, { k: 'heal', c: 'heal' }, '回');
      checkWin(s);
      return { ok: 1 };
    }
    if (pd) {
      if (pd.p !== p) return err('等待對手回應');
      r = pd.type === 'defend' ? respond(s, p, a, pd) : pd.type === 'nullify' ? nullAct(s, p, a, pd) : pd.type === 'toss' ? tossAct(s, p, a) : duelAct(s, p, a);
    } else {
      if (s.turn !== p) return err('還沒輪到你');
      if (a.t === 'play') r = play(s, p, a);
      else if (a.t === 'skill') r = skill(s, p, a);
      else if (a.t === 'end') r = endTurn(s, p, a);
      else r = err('未知的動作');
    }
    if (r && r.err) return r;
    checkWin(s);
    if (s.log.length > 200) s.log.splice(0, s.log.length - 200);
    return { ok: 1 };
  }

  const actor = (s) => (s.winner != null ? -1 : s.stack.length ? s.stack[s.stack.length - 1].p : s.turn);

  function view(s, me) {
    return {
      me: me, gid: s.gid, first: s.first, turn: s.turn, turnNo: s.turnNo, winner: s.winner,
      deckN: s.deck.length, discardN: s.discard.length, top: s.discard[s.discard.length - 1] || null,
      players: s.players.map((pl, i) => ({
        char: pl.char, hp: pl.hp, maxHp: pl.maxHp, handN: pl.hand.length, handC: pl.hand.filter((c) => c !== 'm_slashc').length, hand: i === me ? pl.hand.slice() : null,
        skills: pl.skills.slice(), ult: pl.ult, weapon: pl.weapon, armor: pl.armor,
        handLimit: handLimit(s, i), canHeal: canHeal(s, i), sealed: false, endOver: endOver(s, i), ultDraws: pl.ultDraws, slashOut: pl.slashOut,
        giantReady: pl.armor === 'a_giant' && !s.giantUsed
      })),
      tf: s.tf, pending: s.stack[s.stack.length - 1] || null, actor: actor(s),
      atkLeft: atkLeft(s, s.turn), unblock: unblock(s, s.turn), dmg: atkDmg(s),
      log: s.log.slice(-60), ev: s.ev.slice(), played: s.played.slice()
    };
  }

  /* ---------- 電腦玩家 ---------- */
  const KEEP = { iron: 10, dragon: 7, vortex: 6, balance: 5, bigheal: 4, holy: 8, bless: 7, equal: 4, def: 9, defJ: 10, parry: 11, counter: 8, heal: 8, atkJ: 7, atk: 6, arrow: 7, job: 9, draw2: 9, magnet: 8, duel: 6, seal: 9, destroy: 5, breakdef: 5, breakJ: 6, unlimited: 3, m_slashc: 99 };
  function bot(s, p) {
    const pl = s.players[p], op = s.players[1 - p], h = pl.hand;
    const find = (f) => h.findIndex(f);
    const pd = s.stack[s.stack.length - 1];
    if (pd) {
      if (pd.type === 'nullify') {
        const e = pd.eff, c = e.c;
        let use = false;
        if (pd.neg) use = e.k === 'atk' || e.k === 'block' || e.k === 'counter' || e.k === 'parry';
        else if (e.k === 'atk') use = pl.hp <= 2 && (!h.some(isDef) || e.arrow || unblock(s, pd.actor));
        else if (e.k === 'block' || e.k === 'counter' || e.k === 'parry') use = op.hp <= 2 || e.k !== 'block';
        else if (e.k === 'heal') use = op.hp <= 1;
        else if (e.k === 'dance') use = op.hp <= 2;
        else if (e.k === 'sk') use = (e.id === 'free' || e.id === 'six' || e.id === 'golda' || e.as === 'atk') && pl.hp <= 2 && !h.some(isDef);
        else if (c === 'destroy' || (c === 'magnet' && e.target !== 'hand')) use = true;
        else if (c && CARDS[c].k === 'eq') use = c === 'w_spear' || c === 'a_ritual' || c === 'w_staff';
        return { t: 'nullify', use: use };
      }
      if (pd.type === 'toss') {
        let b = -1, bv = 1e9; h.forEach((c, k) => { const v = KEEP[c] || (CARDS[c].k === 'eq' ? 2 : 5); if (c !== 'm_slashc' && v < bv) { bv = v; b = k; } });
        return { t: 'toss', i: b };
      }
      if (pd.type === 'duel') {
        let i = find((c) => c === 'atk'); if (i < 0) i = find((c) => c === 'atkJ');
        return { t: 'duel', i: i < 0 ? null : i };
      }
      if (!pd.unblock) {
        const ds = []; h.forEach((c, k) => { if (isDef(c)) ds.push(k); });
        ds.sort((x, y) => (KEEP[h[y]] || 0) - (KEEP[h[x]] || 0));
        const ext = (cs) => { if (!pd.extra) return -2; let b = -1, bv = 1e9; h.forEach((c, k) => { const v = KEEP[c] || (CARDS[c].k === 'eq' ? 2 : 5); if (c !== 'm_slashc' && cs.indexOf(k) < 0 && v < bv) { bv = v; b = k; } }); return b; };
        if (ds.length >= pd.need) { const cs = ds.slice(0, pd.need), x = ext(cs); if (x !== -1) return { t: 'respond', kind: 'block', cards: cs, extra: x < 0 ? undefined : x }; }
        else if (hasEq(s, p, 'w_wood') && ds.length === pd.need - 1 && pl.hp <= pd.dmg + 1) { const x = ext(ds); if (x !== -1) return { t: 'respond', kind: 'block', cards: ds, wood: true, extra: x < 0 ? undefined : x }; }
      }
      const pi = find((c) => c === 'parry');
      if (pi >= 0 && s.turn === pd.att) return { t: 'respond', kind: 'parry', i: pi };
      const ci = find((c) => c === 'counter');
      if (pd.chain && ci >= 0) return { t: 'respond', kind: 'counter', i: ci };
      if (pi >= 0) return { t: 'respond', kind: 'parry', i: pi };
      const hi = find((c) => c === 'heal');
      if (hi >= 0 && pl.hp <= pd.dmg && pl.hp < pl.maxHp && canHeal(s, p)) return { t: 'play', i: hi };
      if (hasSk(s, p, 'm_dance') && !pd.danced && (s.deck.length || s.discard.length)) return { t: 'respond', kind: 'dance' };
      return { t: 'respond', kind: 'take' };
    }
    const end = () => {
      const over = endOver(s, p), d = [];
      if (over > 0) {
        const order = h.map((c, k) => [KEEP[c] || (CARDS[c].k === 'eq' ? 2 : 5), k]).sort((x, y) => x[0] - y[0]);
        for (let k = 0; k < over; k++) d.push(order[k][1]);
      }
      return { t: 'end', discard: d };
    };
    if (s.tf.forceEnd) return end();
    let i;
    if (pl.ultDraws > 0) return { t: 'skill', id: 'sdraw' };
    for (i = 0; i < h.length; i++) {
      const C = CARDS[h[i]];
      if (C.k === 'eq' && !pl[C.slot]) {
        if (h[i] === 'w_dual' && !(pl.hp > op.hp && pl.hp > 1)) continue;
        if (h[i] === 'a_ritual' && pl.hp < op.hp) continue;
        return { t: 'play', i: i };
      }
    }
    if ((i = find((c) => c === 'job' || c === 'draw2' || c === 'holy' || c === 'vortex')) >= 0) return { t: 'play', i: i };
    if ((i = find((c) => c === 'bless')) >= 0 && pl.skills.length <= op.skills.length) return { t: 'play', i: i };
    if ((i = find((c) => c === 'balance')) >= 0 && op.hp > pl.hp) return { t: 'play', i: i };
    if ((i = find((c) => c === 'equal')) >= 0 && (pl.hp < 2 || (op.hp > 2 && pl.hp <= 2))) return { t: 'play', i: i };
    if ((i = find((c) => c === 'dragon')) >= 0) {
      let b = -1, bv = 1e9; h.forEach((c, k) => { const v = KEEP[c] || (CARDS[c].k === 'eq' ? 2 : 5); if (k !== i && c !== 'm_slashc' && v < bv) { bv = v; b = k; } });
      if (b >= 0 && (bv <= 6 || op.hp <= 1)) return { t: 'play', i: i, extra: b };
    }
    if (pl.hp < pl.maxHp && canHeal(s, p) && h.filter(isDef).length >= 2) {
      if (s.tf.defHeal === p) return { t: 'play', i: find(isDef), asHeal: true };
      if (pl.hp <= 2 && (i = find((c) => c === 'bigheal')) >= 0) return { t: 'play', i: i };
    }
    const nAtk = h.filter((c) => isAtk(c) || c === 'arrow').length;
    if (pl.hp < pl.maxHp && canHeal(s, p)) {
      if (pl.armor === 'a_giant' && !s.giantUsed) return { t: 'skill', id: 'giant' };
      if ((i = find((c) => c === 'heal')) >= 0) return { t: 'play', i: i };
      if (pl.weapon === 'w_wood' && pl.hp <= 1) return { t: 'skill', id: 'wood', as: 'heal' };
    }
    if ((i = find((c) => c === 'destroy')) >= 0 && (op.weapon || op.armor)) return { t: 'play', i: i, target: op.weapon ? 'weapon' : 'armor' };
    if ((i = find((c) => c === 'magnet')) >= 0) {
      const t = op.weapon && op.weapon !== 'w_dual' ? 'weapon' : op.armor ? 'armor' : op.hand.some((x) => x !== 'm_slashc') ? 'hand' : null;
      if (t) return { t: 'play', i: i, target: t };
    }
    if ((i = find((c) => c === 'duel')) >= 0) return { t: 'play', i: i };
    if (pl.char === 'mantis' && !s.tf.healUsed && !s.tf.used && !s.tf.count && pl.hp < pl.maxHp && canHeal(s, p) && (nAtk === 0 || pl.hp <= 1) && !s.tf.free)
      return { t: 'skill', id: 'heal' };
    if (s.tf.free > 0 && !s.tf.noAtk) return { t: 'skill', id: 'free' };
    if (pl.weapon === 'w_sixth' && !s.tf.six && !s.tf.noAtk) return { t: 'skill', id: 'six' };
    if (pl.weapon === 'w_gold' && pl.hp === 2 && !s.tf.goldA && !s.tf.noAtk) return { t: 'skill', id: 'golda' };
    if (atkLeft(s, p) > 0) {
      if (nAtk > 0) {
        if (!unblock(s, p) && (i = find((c) => c === 'breakdef' || c === 'breakJ')) >= 0) return { t: 'play', i: i };
        if (nAtk >= 2 && atkLimit(s, p) === 1 && (i = find((c) => c === 'unlimited')) >= 0) return { t: 'play', i: i };
      }
      if ((i = find((c) => c === 'atkJ')) >= 0) return { t: 'play', i: i };
      if ((i = find((c) => c === 'arrow')) >= 0) return { t: 'play', i: i };
      if ((i = find((c) => c === 'atk')) >= 0) return { t: 'play', i: i };
      if (hasSk(s, p, 's_tail') && h.filter((c) => c === 'heal').length > 1) return { t: 'play', i: find((c) => c === 'heal'), asAtk: true };
      if (pl.char === 'snake' && !s.tf.convUsed && h.filter(isDef).length >= 2) return { t: 'play', i: find(isDef), asAtk: true };
    }
    if (!s.tf.noAtk && (s.tf.used > 0 || s.tf.count > 0) && (i = find((c) => c === 'm_slashc')) >= 0) return { t: 'play', i: i };
    return end();
  }

  const E = { CARDS, CHARS, SKILLS, DECK, newGame, act, view, actor, bot, isDef, isAtk };
  if (typeof module !== 'undefined' && module.exports) module.exports = E; else root.E = E;
})(typeof window !== 'undefined' ? window : globalThis);
